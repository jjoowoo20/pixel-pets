import { Router } from "express";
import pool from "../config/db.js";
import { getCurrentStatus, getPlayCooldown } from "../config/pet-status.js";

// snack: 먹이면 배고픔이 줄고 친밀도가 오름
// toy: 놀아주기 쉬는 시간을 없앰
// theme: 펫 카드 꾸미기 (한 번 사면 계속 사용, 색은 style.css의 data-theme)
const ITEMS = [
    { id: "cookie", type: "snack", icon: "🍪", name: "바삭 쿠키", price: 15, hunger: 30, affection: 3 },
    { id: "cake", type: "snack", icon: "🍰", name: "딸기 케이크", price: 30, hunger: 50, affection: 10 },
    { id: "pudding", type: "snack", icon: "🍮", name: "스페셜 푸딩", price: 50, hunger: 100, affection: 20 },
    { id: "ball", type: "toy", icon: "🧶", name: "털실 공", price: 25 },
    { id: "strawberry-milk", type: "theme", name: "딸기우유 카드", price: 80 },
    { id: "mint", type: "theme", name: "민트 카드", price: 80 },
    { id: "night", type: "theme", name: "밤하늘 카드", price: 150 },
    { id: "rainbow", type: "theme", name: "무지개 카드", price: 200 },
    { id: "gold", type: "theme", name: "황금 카드", price: 300 }
];

const router = Router();

function findItem(id) {
    return ITEMS.find(item => item.id === id);
}

// 요청을 거절할 때 사용 (트랜잭션은 자동으로 취소됨)
class ShopError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// 트랜잭션 안에서 작업을 실행하고 결과를 응답
function withTransaction(label, work) {
    return async (req, res) => {
        let connection;

        try {
            connection = await pool.getConnection();
            await connection.beginTransaction();

            const result = await work(connection, req);

            await connection.commit();
            res.json({ success: true, ...result });

        } catch (error) {
            if (connection) await connection.rollback();

            if (error instanceof ShopError) {
                return res.status(error.status).json({
                    success: false,
                    message: error.message
                });
            }

            console.error(`${label} 오류:`, error.message);

            res.status(500).json({
                success: false,
                message: `${label}에 실패했습니다.`
            });

        } finally {
            if (connection) connection.release();
        }
    };
}


// =========================================
// 1. 상점 목록과 가진 개수 조회
// =========================================

router.get("/shop", async (req, res) => {
    try {
        const [owned] = await pool.query(
            "SELECT item_id, quantity FROM UserItems WHERE user_id = ?",
            [req.userId]
        );

        const quantities = new Map(
            owned.map(item => [item.item_id, item.quantity])
        );

        res.json({
            success: true,
            data: ITEMS.map(item => ({
                ...item,
                quantity: quantities.get(item.id) || 0
            }))
        });

    } catch (error) {
        console.error("상점 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "상점을 불러오지 못했습니다."
        });
    }
});


// =========================================
// 2. 아이템 구매
// =========================================

router.post("/shop/:itemId/buy", withTransaction("구매", async (connection, req) => {
    const item = findItem(req.params.itemId);

    if (!item) throw new ShopError(404, "아이템을 찾을 수 없어요.");

    // 사용자 정보를 잠가 코인이 모자란 채로 여러 번 사는 것 방지
    const [users] = await connection.query(
        `SELECT coins
         FROM Users
         WHERE user_id = ?
         FOR UPDATE`,
        [req.userId]
    );

    if (item.type === "theme") {
        const [owned] = await connection.query(
            `SELECT 1
             FROM UserItems
             WHERE user_id = ?
               AND item_id = ?`,
            [req.userId, item.id]
        );

        if (owned.length > 0) {
            throw new ShopError(409, "이미 가지고 있는 꾸미기예요!");
        }
    }

    const coins = Number(users[0].coins);

    if (coins < item.price) {
        throw new ShopError(400, "젤리코인이 부족해요! 🪙");
    }

    await connection.query(
        "UPDATE Users SET coins = coins - ? WHERE user_id = ?",
        [item.price, req.userId]
    );

    await connection.query(
        `INSERT INTO UserItems (user_id, item_id, quantity)
         VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE quantity = quantity + 1`,
        [req.userId, item.id]
    );

    return {
        message: `${item.name} 구매 완료!`,
        coins: coins - item.price
    };
}));


// =========================================
// 3. 펫에게 간식이나 장난감 사용
// =========================================

router.post("/pets/:petId/items", withTransaction("아이템 사용", async (connection, req) => {
    const item = findItem(req.body?.item_id);

    if (!item || item.type === "theme") {
        throw new ShopError(400, "사용할 수 없는 아이템이에요.");
    }

    const [pets] = await connection.query(
        `SELECT
            pet_id,
            hunger,
            affection,
            TIMESTAMPDIFF(HOUR, status_updated_at, NOW()) AS elapsed_hours,
            TIMESTAMPDIFF(SECOND, last_played_at, NOW()) AS seconds_since_play
         FROM UserPets
         WHERE pet_id = ?
           AND user_id = ?
         FOR UPDATE`,
        [Number(req.params.petId) || 0, req.userId]
    );

    if (pets.length === 0) throw new ShopError(404, "펫을 찾을 수 없어요.");

    const pet = pets[0];
    const { hours, hunger, affection } = getCurrentStatus(pet);

    // 효과가 없을 때는 아이템을 쓰지 않음
    if (item.type === "toy" && getPlayCooldown(pet) === 0) {
        throw new ShopError(409, "지금은 쉬는 중이 아니에요. 바로 놀아 주세요!");
    }

    if (item.type === "snack" && hunger === 0 && affection === 100) {
        throw new ShopError(409, "배부르고 행복해서 더 먹을 수 없어요!");
    }

    const [used] = await connection.query(
        `UPDATE UserItems
         SET quantity = quantity - 1
         WHERE user_id = ?
           AND item_id = ?
           AND quantity > 0`,
        [req.userId, item.id]
    );

    if (used.affectedRows === 0) {
        throw new ShopError(409, "가지고 있는 아이템이 없어요.");
    }

    if (item.type === "toy") {
        await connection.query(
            "UPDATE UserPets SET last_played_at = NULL WHERE pet_id = ?",
            [pet.pet_id]
        );
    } else {
        await connection.query(
            `UPDATE UserPets
             SET hunger = ?,
                 affection = ?,
                 status_updated_at = DATE_ADD(status_updated_at, INTERVAL ? HOUR)
             WHERE pet_id = ?`,
            [
                Math.max(0, hunger - item.hunger),
                Math.min(100, affection + item.affection),
                hours,
                pet.pet_id
            ]
        );
    }

    await connection.query(
        `INSERT INTO PetActions (pet_id, action_type, exp_gained)
         VALUES (?, ?, 0)`,
        [pet.pet_id, item.type]
    );

    return {
        message: item.type === "toy"
            ? "다시 놀 준비가 됐어요! 🧶"
            : `${item.name}, 맛있게 먹었어요! ${item.icon}`
    };
}));


// =========================================
// 4. 펫 카드 꾸미기 (theme이 null이면 기본 카드)
// =========================================

router.patch("/pets/:petId/theme", withTransaction("카드 꾸미기", async (connection, req) => {
    const theme = req.body?.theme;

    if (theme !== null) {
        if (findItem(theme)?.type !== "theme") {
            throw new ShopError(400, "올바른 꾸미기를 선택해 주세요.");
        }

        const [owned] = await connection.query(
            `SELECT 1
             FROM UserItems
             WHERE user_id = ?
               AND item_id = ?`,
            [req.userId, theme]
        );

        if (owned.length === 0) {
            throw new ShopError(409, "먼저 상점에서 구매해 주세요.");
        }
    }

    const [result] = await connection.query(
        `UPDATE UserPets
         SET card_theme = ?
         WHERE pet_id = ?
           AND user_id = ?`,
        [theme, Number(req.params.petId) || 0, req.userId]
    );

    if (result.affectedRows === 0) {
        throw new ShopError(404, "펫을 찾을 수 없어요.");
    }

    return { message: "카드를 꾸몄어요! ✨" };
}));

export default router;
