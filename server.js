
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./config/db.js";
import initDatabase from "./config/init.js";
import authRouter, { requireLogin } from "./routes/auth.js";
import minigameRouter from "./routes/minigame.js";

// =========================================
// 1. 서버 기본 설정
// =========================================

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const app = express();
// .env에 PORT가 없으면 3000번 사용
const PORT = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(express.static(path.join(dirname, "public")));

const EXP_PER_LEVEL = 30;
const FEED_COST = 10;
const DAILY_REWARD = 100;

// 키우는 펫이 없으면 무료, 있으면 코인 사용
const ADOPTION_COST = 50;

// 시간에 따른 상태 변화 (1시간마다)
const HUNGER_PER_HOUR = 5;
const AFFECTION_LOSS_PER_HOUR = 2;

// 놀아주기 제한
const PLAY_COOLDOWN_SECONDS = 10 * 60;
const PLAY_HUNGER_LIMIT = 80;

// 부화에 필요한 돌보기 횟수
const HATCH_CARE_COUNT = 3;

// 일일 퀘스트 (actions에 해당하는 행동을 오늘 goal번 하면 완료)
const DAILY_QUESTS = [
    { id: "feed", title: "밥 3번 주기", actions: ["feed"], goal: 3, reward: 40 },
    { id: "play", title: "3번 놀아주기", actions: ["play"], goal: 3, reward: 30 },
    { id: "care", title: "친구들 8번 돌보기", actions: ["feed", "play"], goal: 8, reward: 50 }
];

// 알 이름과 부화할 펫 이름 연결
const hatchTargets = {
    "딸기알": "딸기젤리",
    "푸딩알": "푸딩이",
    "말차알": "말차떡",
    "블루베리알": "블루베리젤리",
    "민트초코알": "민트초코냥",
    "레몬알": "레몬모찌",
    "귤알": "귤젤리",
    "쿠키앤크림알": "쿠키냥",
    "벚꽃알": "벚꽃모찌"
};

// 지난 시간만큼 배고픔은 올리고 친밀도는 내린 현재 상태 계산
function getCurrentStatus(pet) {
    const hours = Math.max(0, Number(pet.elapsed_hours));

    return {
        hours,
        hunger: Math.min(
            100,
            Number(pet.hunger) + hours * HUNGER_PER_HOUR
        ),
        affection: Math.max(
            0,
            Number(pet.affection) - hours * AFFECTION_LOSS_PER_HOUR
        )
    };
}

// 다시 놀 수 있을 때까지 남은 시간(초)
function getPlayCooldown(pet) {
    if (pet.seconds_since_play === null) {
        return 0;
    }

    return Math.max(
        0,
        PLAY_COOLDOWN_SECONDS - Number(pet.seconds_since_play)
    );
}

// 만난 펫을 도감에 등록 (이미 있으면 그대로 유지)
async function addToDex(connection, userId, speciesId) {
    await connection.query(
        `INSERT IGNORE INTO PetDex (user_id, species_id)
         VALUES (?, ?)`,
        [userId, speciesId]
    );
}

// 다음 알을 입양하는 데 필요한 코인
async function getAdoptionCost(connection, userId) {
    const [rows] = await connection.query(
        "SELECT COUNT(*) AS pet_count FROM UserPets WHERE user_id = ?",
        [userId]
    );

    return Number(rows[0].pet_count) === 0 ? 0 : ADOPTION_COST;
}

// 펫 이름 앞뒤 공백 제거 후 길이 확인 (올바르지 않으면 null)
function readPetName(value) {
    const petName = typeof value === "string" ? value.trim() : "";

    return petName.length >= 1 && petName.length <= 30 ? petName : null;
}

// 일일 퀘스트 진행 상황 조회
async function getDailyQuests(connection, userId) {
    const [actions] = await connection.query(
        `SELECT pa.action_type, COUNT(*) AS action_count
         FROM PetActions pa
         JOIN UserPets up
            ON pa.pet_id = up.pet_id
         WHERE up.user_id = ?
           AND pa.created_at >= CURDATE()
         GROUP BY pa.action_type`,
        [userId]
    );

    const [claims] = await connection.query(
        `SELECT quest_id
         FROM QuestClaims
         WHERE user_id = ?
           AND claim_date = CURDATE()`,
        [userId]
    );

    const claimedIds = new Set(claims.map(claim => claim.quest_id));

    return DAILY_QUESTS.map(quest => {
        const count = actions
            .filter(action => quest.actions.includes(action.action_type))
            .reduce((sum, action) => sum + Number(action.action_count), 0);

        return {
            id: quest.id,
            title: quest.title,
            goal: quest.goal,
            reward: quest.reward,
            progress: Math.min(count, quest.goal),
            completed: count >= quest.goal,
            claimed: claimedIds.has(quest.id)
        };
    });
}


// =========================================
// 2. 서버 및 DB 상태 확인
// =========================================

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "PIXEL PETS 서버가 정상적으로 실행 중입니다!"
    });
});

app.get("/api/db-check", async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT 1 AS connected"
        );

        res.json({
            success: true,
            message: "MySQL 연결 성공!",
            data: rows[0]
        });

    } catch (error) {
        console.error("MySQL 연결 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "MySQL 연결에 실패했습니다."
        });
    }
});


// =========================================
// 2-1. 로그인 (아래의 모든 API는 로그인 필요)
// =========================================

app.use("/api/auth", authRouter);
app.use("/api", requireLogin);
app.use("/api/minigame", minigameRouter);


// =========================================
// 3. 사용자 코인 조회
// =========================================

app.get("/api/users/coins", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT COALESCE(coins, 0) AS coins
             FROM Users
             WHERE user_id = ?`,
            [req.userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "사용자를 찾을 수 없습니다."
            });
        }

        res.json({
            success: true,
            coins: Number(rows[0].coins)
        });

    } catch (error) {
        console.error("코인 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "코인을 불러오지 못했습니다."
        });
    }
});


// =========================================
// 4. 일일 출석 보상 상태 조회
// =========================================

app.get("/api/users/daily-reward", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT
                COALESCE(coins, 0) AS coins,
                IF(last_daily_reward = CURDATE(), 1, 0) AS claimed_today
             FROM Users
             WHERE user_id = ?`,
            [req.userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "사용자를 찾을 수 없습니다."
            });
        }

        res.json({
            success: true,
            coins: Number(rows[0].coins),
            claimedToday: Number(rows[0].claimed_today) === 1,
            reward: DAILY_REWARD
        });

    } catch (error) {
        console.error("출석 보상 상태 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "출석 상자 상태를 확인하지 못했습니다."
        });
    }
});


// =========================================
// 5. 일일 출석 보상 지급
// 하루 한 번 코인 100개 지급
// =========================================

app.post("/api/users/daily-reward", async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // 사용자 정보를 잠가 중복 지급 방지
        const [users] = await connection.query(
            `SELECT
                COALESCE(coins, 0) AS coins,
                IF(last_daily_reward = CURDATE(), 1, 0) AS claimed_today
             FROM Users
             WHERE user_id = ?
             FOR UPDATE`,
            [req.userId]
        );

        if (users.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "사용자를 찾을 수 없습니다."
            });
        }

        const currentCoins = Number(users[0].coins);
        const claimedToday = Number(users[0].claimed_today) === 1;

        // 오늘 이미 보상을 받았다면 지급하지 않음
        if (claimedToday) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: "오늘 출석 상자는 이미 열었어요! 내일 다시 와 주세요.",
                coins: currentCoins,
                claimedToday: true
            });
        }

        // 코인 지급과 수령 날짜 저장
        await connection.query(
            `UPDATE Users
             SET coins = COALESCE(coins, 0) + ?,
                 last_daily_reward = CURDATE()
             WHERE user_id = ?`,
            [DAILY_REWARD, req.userId]
        );

        const [updatedUsers] = await connection.query(
            `SELECT coins
             FROM Users
             WHERE user_id = ?`,
            [req.userId]
        );

        await connection.commit();
        transactionStarted = false;

        res.json({
            success: true,
            message: "출석 보상으로 코인 100개를 받았어요!",
            reward: DAILY_REWARD,
            coins: Number(updatedUsers[0].coins),
            claimedToday: true
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("출석 보상 지급 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "출석 보상을 받지 못했습니다."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// =========================================
// 5-1. 일일 퀘스트 조회 및 보상 지급
// =========================================

app.get("/api/quests", async (req, res) => {
    try {
        res.json({
            success: true,
            data: await getDailyQuests(pool, req.userId)
        });

    } catch (error) {
        console.error("퀘스트 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "퀘스트를 불러오지 못했습니다."
        });
    }
});

app.post("/api/quests/:questId/claim", async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // 사용자 정보를 잠가 중복 지급 방지
        const [users] = await connection.query(
            `SELECT COALESCE(coins, 0) AS coins
             FROM Users
             WHERE user_id = ?
             FOR UPDATE`,
            [req.userId]
        );

        const quest = (await getDailyQuests(connection, req.userId))
            .find(item => item.id === req.params.questId);

        let status = 0;
        let message = "";

        if (users.length === 0) {
            status = 404;
            message = "사용자를 찾을 수 없습니다.";
        } else if (!quest) {
            status = 404;
            message = "퀘스트를 찾을 수 없습니다.";
        } else if (quest.claimed) {
            status = 409;
            message = "오늘 이미 받은 보상이에요!";
        } else if (!quest.completed) {
            status = 409;
            message = "아직 퀘스트를 완료하지 못했어요!";
        }

        if (status) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(status).json({ success: false, message });
        }

        await connection.query(
            `INSERT INTO QuestClaims (user_id, quest_id, claim_date)
             VALUES (?, ?, CURDATE())`,
            [req.userId, quest.id]
        );

        await connection.query(
            `UPDATE Users
             SET coins = COALESCE(coins, 0) + ?
             WHERE user_id = ?`,
            [quest.reward, req.userId]
        );

        await connection.commit();
        transactionStarted = false;

        res.json({
            success: true,
            message: `퀘스트 보상으로 코인 ${quest.reward}개를 받았어요!`,
            coins: Number(users[0].coins) + quest.reward
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("퀘스트 보상 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "퀘스트 보상을 받지 못했습니다."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// =========================================
// 6. 펫 종류 조회
// =========================================

app.get("/api/pets/species", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT
                species_id,
                species_name,
                image_path,
                growth_stage
             FROM PetSpecies
             ORDER BY species_id`
        );

        res.json({
            success: true,
            adoption_cost: await getAdoptionCost(pool, req.userId),
            data: rows
        });

    } catch (error) {
        console.error("펫 종류 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "펫 종류를 불러오지 못했습니다."
        });
    }
});


// =========================================
// 6-1. 펫 도감 조회
// =========================================

app.get("/api/pets/dex", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT
                ps.species_id,
                ps.species_name,
                ps.image_path,
                ps.growth_stage,
                pd.discovered_at
             FROM PetSpecies ps
             LEFT JOIN PetDex pd
                ON pd.species_id = ps.species_id
               AND pd.user_id = ?
             ORDER BY ps.growth_stage, ps.species_id`,
            [req.userId]
        );

        // 아직 만나지 못한 펫은 이름을 숨김
        const data = rows.map(row => ({
            ...row,
            species_name: row.discovered_at ? row.species_name : null,
            discovered: row.discovered_at !== null
        }));

        res.json({
            success: true,
            total: data.length,
            discovered: data.filter(pet => pet.discovered).length,
            data
        });

    } catch (error) {
        console.error("도감 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "도감을 불러오지 못했습니다."
        });
    }
});


// =========================================
// 7. 내 펫 조회
// =========================================

app.get("/api/pets/my", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT
                up.pet_id,
                up.pet_name,
                up.level,
                up.exp,
                up.hunger,
                up.affection,
                up.created_at,
                TIMESTAMPDIFF(HOUR, up.status_updated_at, NOW()) AS elapsed_hours,
                TIMESTAMPDIFF(SECOND, up.last_played_at, NOW()) AS seconds_since_play,
                ps.species_id,
                ps.species_name,
                ps.image_path,
                ps.growth_stage,
                (SELECT COUNT(*)
                 FROM PetActions pa
                 WHERE pa.pet_id = up.pet_id
                   AND pa.action_type IN ('feed', 'play')) AS care_count
             FROM UserPets up
             JOIN PetSpecies ps
                ON up.species_id = ps.species_id
             WHERE up.user_id = ?
             ORDER BY up.pet_id DESC`,
            [req.userId]
        );

        const [rules] = await pool.query(
            `SELECT from_species_id, required_level, required_affection
             FROM EvolutionRules
             ORDER BY required_level`
        );

        // 저장된 값에 지난 시간을 반영해서 응답
        const pets = rows.map(row => {
            const {
                elapsed_hours, seconds_since_play, care_count, ...pet
            } = row;
            const { hunger, affection } = getCurrentStatus(row);

            // 다음 성장 조건 (최종 단계면 null)
            let nextGrowth = null;

            if (Number(row.growth_stage) === 0) {
                nextGrowth = {
                    type: "hatch",
                    care_count: Math.min(Number(care_count), HATCH_CARE_COUNT),
                    required_care_count: HATCH_CARE_COUNT
                };
            } else {
                const rule = rules.find(
                    item => item.from_species_id === row.species_id
                );

                if (rule) {
                    nextGrowth = {
                        type: "evolve",
                        required_level: rule.required_level,
                        required_affection: rule.required_affection
                    };
                }
            }

            return {
                ...pet,
                hunger,
                affection,
                play_cooldown: getPlayCooldown(row),
                too_hungry_to_play: hunger >= PLAY_HUNGER_LIMIT,
                exp_per_level: EXP_PER_LEVEL,
                next_growth: nextGrowth
            };
        });

        res.json({
            success: true,
            count: pets.length,
            data: pets
        });

    } catch (error) {
        console.error("내 펫 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "내 펫 정보를 불러오지 못했습니다."
        });
    }
});


// =========================================
// 8. 펫 입양
// =========================================

app.post("/api/pets/adopt", async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const speciesId = Number(req.body?.species_id);

        const petName = readPetName(req.body?.pet_name);

        // 펫 종류 ID 확인
        if (!Number.isInteger(speciesId) || speciesId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫 종류를 선택해 주세요."
            });
        }

        // 펫 이름 확인
        if (petName === null) {
            return res.status(400).json({
                success: false,
                message: "펫 이름은 1~30자로 입력해 주세요."
            });
        }

        const [species] = await pool.query(
            `SELECT species_id, species_name, growth_stage
             FROM PetSpecies
             WHERE species_id = ?`,
            [speciesId]
        );

        if (species.length === 0) {
            return res.status(404).json({
                success: false,
                message: "선택한 펫 종류를 찾을 수 없습니다."
            });
        }

        // 진화한 펫을 바로 입양하는 것 방지
        if (Number(species[0].growth_stage) !== 0) {
            return res.status(400).json({
                success: false,
                message: "알만 입양할 수 있어요."
            });
        }

        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // 사용자 정보를 잠가 동시에 여러 번 무료 입양하는 것 방지
        const [users] = await connection.query(
            `SELECT COALESCE(coins, 0) AS coins
             FROM Users
             WHERE user_id = ?
             FOR UPDATE`,
            [req.userId]
        );

        const cost = await getAdoptionCost(connection, req.userId);
        const coins = Number(users[0].coins);

        if (coins < cost) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: `입양하려면 코인 ${cost}개가 필요해요! 🪙`
            });
        }

        await connection.query(
            `UPDATE Users
             SET coins = COALESCE(coins, 0) - ?
             WHERE user_id = ?`,
            [cost, req.userId]
        );

        const [result] = await connection.query(
            `INSERT INTO UserPets (user_id, species_id, pet_name)
             VALUES (?, ?, ?)`,
            [req.userId, speciesId, petName]
        );

        await addToDex(connection, req.userId, speciesId);

        await connection.commit();
        transactionStarted = false;

        res.status(201).json({
            success: true,
            message: `${petName}(이)와 가족이 되었어요!`,
            coins: coins - cost,
            data: {
                pet_id: result.insertId,
                user_id: req.userId,
                species_id: speciesId,
                species_name: species[0].species_name,
                pet_name: petName,
                level: 1,
                exp: 0,
                hunger: 50,
                affection: 50
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("펫 입양 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "펫 입양 중 오류가 발생했습니다."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// =========================================
// 8-1. 펫 이름 변경
// =========================================

app.patch("/api/pets/:petId", async (req, res) => {
    try {
        const petId = Number(req.params.petId);
        const petName = readPetName(req.body?.pet_name);

        if (!Number.isInteger(petId) || petId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫을 선택해 주세요."
            });
        }

        if (petName === null) {
            return res.status(400).json({
                success: false,
                message: "펫 이름은 1~30자로 입력해 주세요."
            });
        }

        const [result] = await pool.query(
            `UPDATE UserPets
             SET pet_name = ?
             WHERE pet_id = ?
               AND user_id = ?`,
            [petName, petId, req.userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "펫을 찾을 수 없습니다."
            });
        }

        res.json({
            success: true,
            message: "이름을 바꿨어요!",
            pet_name: petName
        });

    } catch (error) {
        console.error("펫 이름 변경 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "이름을 바꾸지 못했습니다."
        });
    }
});


// =========================================
// 9. 펫 돌보기
// 밥 주기 / 놀아주기
// =========================================

app.post("/api/pets/:petId/action", async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const petId = Number(req.params.petId);
        const actionType = req.body?.action_type;

        // 펫 ID 확인
        if (!Number.isInteger(petId) || petId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫을 선택해 주세요."
            });
        }

        // 행동 종류 확인
        if (!["feed", "play"].includes(actionType)) {
            return res.status(400).json({
                success: false,
                message: "올바른 행동을 선택해 주세요."
            });
        }

        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // 펫 정보 조회 및 잠금
        const [pets] = await connection.query(
            `SELECT
                up.pet_id,
                up.species_id,
                up.level,
                up.exp,
                up.hunger,
                up.affection,
                TIMESTAMPDIFF(HOUR, up.status_updated_at, NOW()) AS elapsed_hours,
                TIMESTAMPDIFF(SECOND, up.last_played_at, NOW()) AS seconds_since_play,
                ps.species_name,
                ps.growth_stage
             FROM UserPets up
             JOIN PetSpecies ps
                ON up.species_id = ps.species_id
             WHERE up.pet_id = ?
               AND up.user_id = ?
             FOR UPDATE`,
            [petId, req.userId]
        );

        if (pets.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "펫을 찾을 수 없습니다."
            });
        }

        const pet = pets[0];

        // 지난 시간을 반영한 현재 상태
        const status = getCurrentStatus(pet);

        // 놀아주기 제한 확인
        if (actionType === "play") {
            const cooldown = getPlayCooldown(pet);
            let blockedMessage = null;

            if (status.hunger >= PLAY_HUNGER_LIMIT) {
                blockedMessage = "배고파서 놀 수 없어요! 먼저 밥을 주세요. 🍓";
            } else if (cooldown > 0) {
                blockedMessage =
                    `지금은 쉬고 있어요! ${Math.ceil(cooldown / 60)}분 뒤에 놀아 주세요.`;
            }

            if (blockedMessage) {
                await connection.rollback();
                transactionStarted = false;

                return res.status(409).json({
                    success: false,
                    message: blockedMessage
                });
            }
        }

        // 사용자 코인 조회 및 잠금
        const [users] = await connection.query(
            `SELECT COALESCE(coins, 0) AS coins
             FROM Users
             WHERE user_id = ?
             FOR UPDATE`,
            [req.userId]
        );

        if (users.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "사용자를 찾을 수 없습니다."
            });
        }

        let coins = Number(users[0].coins);

        // 밥 주기는 코인 10개 사용
        if (actionType === "feed") {
            if (coins < FEED_COST) {
                await connection.rollback();
                transactionStarted = false;

                return res.status(400).json({
                    success: false,
                    message: "젤리코인이 부족해요! 🪙",
                    coins
                });
            }

            await connection.query(
                `UPDATE Users
                 SET coins = coins - ?
                 WHERE user_id = ?`,
                [FEED_COST, req.userId]
            );

            coins -= FEED_COST;
        }

        // 펫 상태 변경
        let { hunger, affection } = status;

        if (actionType === "feed") {
            hunger = Math.max(0, hunger - 20);
        } else {
            affection = Math.min(100, affection + 10);
        }

        // 경험치와 레벨 계산
        const exp = Number(pet.exp) + 10;
        const level = Math.floor(exp / EXP_PER_LEVEL) + 1;

        // 펫 상태 저장
        // 기준 시각은 반영한 시간만큼만 옮겨 1시간 미만의 나머지를 유지
        await connection.query(
            `UPDATE UserPets
             SET hunger = ?,
                 affection = ?,
                 exp = ?,
                 level = ?,
                 status_updated_at = DATE_ADD(status_updated_at, INTERVAL ? HOUR),
                 last_played_at = IF(?, NOW(), last_played_at)
             WHERE pet_id = ?`,
            [
                hunger,
                affection,
                exp,
                level,
                status.hours,
                actionType === "play",
                petId
            ]
        );

        // 행동 기록 저장
        await connection.query(
            `INSERT INTO PetActions
             (pet_id, action_type, exp_gained)
             VALUES (?, ?, ?)`,
            [petId, actionType, 10]
        );

        // 부화("hatch")나 진화("evolve")가 일어났는지 화면에 알려 줌
        let growthEvent = null;

        let message = actionType === "feed"
            ? "맛있게 먹었어요!"
            : "즐겁게 놀았어요!";

        let currentSpeciesId = Number(pet.species_id);

        // 알 부화 처리
        if (Number(pet.growth_stage) === 0) {
            const [actions] = await connection.query(
                `SELECT COUNT(*) AS action_count
                 FROM PetActions
                 WHERE pet_id = ?
                   AND action_type IN ('feed', 'play')`,
                [petId]
            );

            const actionCount = Number(actions[0].action_count);

            // 정해진 횟수만큼 돌보면 부화
            if (actionCount >= HATCH_CARE_COUNT) {
                const nextSpeciesName = hatchTargets[pet.species_name];

                if (nextSpeciesName) {
                    const [nextSpecies] = await connection.query(
                        `SELECT species_id
                         FROM PetSpecies
                         WHERE species_name = ?`,
                        [nextSpeciesName]
                    );

                    if (nextSpecies.length > 0) {
                        currentSpeciesId = Number(nextSpecies[0].species_id);

                        await connection.query(
                            `UPDATE UserPets
                             SET species_id = ?
                             WHERE pet_id = ?`,
                            [currentSpeciesId, petId]
                        );

                        await addToDex(connection, req.userId, currentSpeciesId);

                        growthEvent = "hatch";
                        message = "축하해요! 알이 부화했어요! 🎉";

                        await connection.query(
                            `INSERT INTO PetActions
                             (pet_id, action_type, exp_gained)
                             VALUES (?, ?, ?)`,
                            [petId, "hatch", 0]
                        );
                    }
                }
            }

        } else {
            // 일반 펫 진화 처리
            const [evolutionRules] = await connection.query(
                `SELECT
                    er.to_species_id,
                    ps.species_name
                 FROM EvolutionRules er
                 JOIN PetSpecies ps
                    ON er.to_species_id = ps.species_id
                 WHERE er.from_species_id = ?
                   AND er.required_level <= ?
                   AND er.required_affection <= ?
                 ORDER BY er.required_level DESC
                 LIMIT 1`,
                [currentSpeciesId, level, affection]
            );

            if (evolutionRules.length > 0) {
                currentSpeciesId = Number(
                    evolutionRules[0].to_species_id
                );

                await connection.query(
                    `UPDATE UserPets
                     SET species_id = ?
                     WHERE pet_id = ?`,
                    [currentSpeciesId, petId]
                );

                await addToDex(connection, req.userId, currentSpeciesId);

                growthEvent = "evolve";
                message = `${evolutionRules[0].species_name}(으)로 진화했어요! ✨`;

                await connection.query(
                    `INSERT INTO PetActions
                     (pet_id, action_type, exp_gained)
                     VALUES (?, ?, ?)`,
                    [petId, "evolve", 0]
                );
            }
        }

        // 변경된 펫 정보 다시 조회
        const [updatedPets] = await connection.query(
            `SELECT
                up.pet_id,
                up.pet_name,
                up.species_id,
                ps.species_name,
                ps.image_path,
                ps.growth_stage,
                up.level,
                up.exp,
                up.hunger,
                up.affection
             FROM UserPets up
             JOIN PetSpecies ps
                ON up.species_id = ps.species_id
             WHERE up.pet_id = ?`,
            [petId]
        );

        // 행동 기록 개수 조회
        const [actionCountRows] = await connection.query(
            `SELECT COUNT(*) AS action_count
             FROM PetActions
             WHERE pet_id = ?`,
            [petId]
        );

        await connection.commit();
        transactionStarted = false;

        res.json({
            success: true,
            message,
            growth_event: growthEvent,
            coins,
            data: {
                ...updatedPets[0],
                action_count: Number(actionCountRows[0].action_count)
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("펫 행동 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "펫 행동 처리 중 오류가 발생했습니다."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// =========================================
// 10. 펫 활동 기록 조회
// =========================================

app.get("/api/pets/:petId/history", async (req, res) => {
    try {
        const petId = Number(req.params.petId);

        if (!Number.isInteger(petId) || petId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫을 선택해 주세요."
            });
        }

        const [rows] = await pool.query(
            `SELECT
                pa.action_id,
                pa.action_type,
                pa.exp_gained,
                pa.created_at
             FROM PetActions pa
             JOIN UserPets up
                ON pa.pet_id = up.pet_id
             WHERE up.pet_id = ?
               AND up.user_id = ?
             ORDER BY pa.created_at DESC, pa.action_id DESC
             LIMIT 50`,
            [petId, req.userId]
        );

        res.json({
            success: true,
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error("활동 기록 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "활동 기록을 불러오지 못했습니다."
        });
    }
});


// =========================================
// 11. 펫 삭제
// =========================================

app.delete("/api/pets/:petId", async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const petId = Number(req.params.petId);

        if (!Number.isInteger(petId) || petId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫을 선택해 주세요."
            });
        }

        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // 삭제할 펫이 현재 사용자 소유인지 확인
        const [pets] = await connection.query(
            `SELECT pet_id, pet_name
             FROM UserPets
             WHERE pet_id = ?
               AND user_id = ?`,
            [petId, req.userId]
        );

        if (pets.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "삭제할 펫을 찾을 수 없습니다."
            });
        }

        // 행동 기록부터 삭제
        await connection.query(
            `DELETE FROM PetActions
             WHERE pet_id = ?`,
            [petId]
        );

        // 펫 정보 삭제
        await connection.query(
            `DELETE FROM UserPets
             WHERE pet_id = ?
               AND user_id = ?`,
            [petId, req.userId]
        );

        await connection.commit();
        transactionStarted = false;

        res.json({
            success: true,
            message: `${pets[0].pet_name}의 정보가 삭제되었습니다.`
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("펫 제거 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "펫 제거에 실패했습니다."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// =========================================
// 12. 서버 실행
// =========================================

// DB와 테이블이 없으면 먼저 생성
try {
    await initDatabase(hatchTargets);
} catch (error) {
    console.error("DB 준비 실패:", error.message || error.code);
    console.error("MySQL이 켜져 있는지, .env의 접속 정보가 맞는지 확인해 주세요.");
    process.exit(1);
}

app.listen(PORT, () => {
    console.log(`PIXEL PETS 서버 실행: http://localhost:${PORT}`);
});
