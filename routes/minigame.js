import { Router } from "express";
import pool from "../config/db.js";

// 두 게임을 합쳐 하루에 받을 수 있는 코인
const DAILY_COIN_LIMIT = 150;

// 어려울수록 코인을 많이 줌
const GAMES = {
    // 딸기 받기: 점수 x coinsPerPoint
    berry: {
        easy: { seconds: 20, maxScore: 200, coinsPerPoint: 1, maxCoins: 20 },
        normal: { seconds: 20, maxScore: 200, coinsPerPoint: 1.5, maxCoins: 35 },
        hard: { seconds: 20, maxScore: 200, coinsPerPoint: 2, maxCoins: 50 }
    },

    // 카드 짝 맞추기: 다 맞히면 maxCoins, 못 맞히면 맞힌 만큼의 절반
    memory: {
        easy: { seconds: 60, maxScore: 6, maxCoins: 15 },
        normal: { seconds: 60, maxScore: 8, maxCoins: 30 },
        hard: { seconds: 75, maxScore: 12, maxCoins: 50 }
    }
};

const RANKING_SIZE = 10;

// 최고 기록과 랭킹에 넣을 기록
// 딸기 받기가 30초이던 때의 기록은 지금(20초)보다 유리해서 제외
const VALID_RECORD = `
    finished_at IS NOT NULL
    AND score > 0
    AND (
        game_type <> 'berry'
        OR TIMESTAMPDIFF(SECOND, started_at, finished_at) < 28
    )
`;

const router = Router();


function getLevel(gameType, difficulty) {
    if (
        !Object.hasOwn(GAMES, String(gameType)) ||
        !Object.hasOwn(GAMES[gameType], String(difficulty))
    ) {
        return null;
    }

    return GAMES[gameType][difficulty];
}

function getReward(gameType, level, score) {
    if (gameType === "memory") {
        return score === level.maxScore
            ? level.maxCoins
            : Math.floor(level.maxCoins * score / level.maxScore / 2);
    }

    return Math.min(
        level.maxCoins,
        Math.floor(score * level.coinsPerPoint)
    );
}

// 이 점수를 내는 데 필요한 최소 시간(초)
function getMinSeconds(gameType, level, score) {
    // 카드는 다 맞히면 일찍 끝나지만, 한 쌍에 1초는 걸림
    if (gameType === "memory" && score === level.maxScore) {
        return level.maxScore;
    }

    return level.seconds - 2;
}

// 오늘 미니게임으로 받은 코인
async function getEarnedToday(connection, userId) {
    const [rows] = await connection.query(
        `SELECT COALESCE(SUM(coins), 0) AS earned
         FROM MiniGames
         WHERE user_id = ?
           AND finished_at >= CURDATE()`,
        [userId]
    );

    return Number(rows[0].earned);
}


// =========================================
// 1. 미니게임 상태 조회
// =========================================

router.get("/", async (req, res) => {
    try {
        const [bestScores] = await pool.query(
            `SELECT game_type, difficulty, MAX(score) AS best
             FROM MiniGames
             WHERE user_id = ?
               AND ${VALID_RECORD}
             GROUP BY game_type, difficulty`,
            [req.userId]
        );

        res.json({
            success: true,
            games: GAMES,
            dailyLimit: DAILY_COIN_LIMIT,
            earnedToday: await getEarnedToday(pool, req.userId),
            bestScores
        });

    } catch (error) {
        console.error("미니게임 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "미니게임 정보를 불러오지 못했습니다."
        });
    }
});


// =========================================
// 1-1. 랭킹 조회 (사람마다 최고 기록 하나)
// =========================================

router.get("/ranking", async (req, res) => {
    try {
        const { game_type: gameType, difficulty } = req.query;
        const level = getLevel(gameType, difficulty);

        if (!level) {
            return res.status(400).json({
                success: false,
                message: "게임과 난이도를 선택해 주세요."
            });
        }

        // 카드를 다 맞힌 기록은 빨리 끝낸 순서로 비교
        const [rows] = await pool.query(
            `WITH records AS (
                SELECT
                    user_id,
                    score,
                    finished_at,
                    IF(
                        game_type = 'memory' AND score = ?,
                        TIMESTAMPDIFF(SECOND, started_at, finished_at),
                        NULL
                    ) AS seconds
                FROM MiniGames
                WHERE game_type = ?
                  AND difficulty = ?
                  AND ${VALID_RECORD}
             ),
             best AS (
                SELECT
                    records.*,
                    ROW_NUMBER() OVER (
                        PARTITION BY user_id
                        ORDER BY score DESC, seconds, finished_at
                    ) AS record_order
                FROM records
             ),
             ranked AS (
                SELECT
                    user_id,
                    score,
                    seconds,
                    finished_at,
                    RANK() OVER (ORDER BY score DESC, seconds) AS ranking,
                    ROW_NUMBER() OVER (
                        ORDER BY score DESC, seconds, finished_at, user_id
                    ) AS position
                FROM best
                WHERE record_order = 1
             )
             SELECT
                r.user_id, u.nickname, r.score, r.seconds,
                r.ranking, r.position
             FROM ranked r
             JOIN Users u
                ON r.user_id = u.user_id
             WHERE r.position <= ?
                OR r.user_id = ?
             ORDER BY r.position`,
            [level.maxScore, gameType, difficulty, RANKING_SIZE, req.userId]
        );

        // 10위 밖이어도 내 기록은 마지막에 함께 보냄
        res.json({
            success: true,
            data: rows.map(row => ({
                rank: Number(row.ranking),
                nickname: row.nickname,
                score: row.score,
                seconds: row.seconds,
                isMe: row.user_id === req.userId
            }))
        });

    } catch (error) {
        console.error("랭킹 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "랭킹을 불러오지 못했습니다."
        });
    }
});


// =========================================
// 2. 게임 시작
// =========================================

router.post("/start", async (req, res) => {
    try {
        const gameType = req.body?.game_type;
        const difficulty = req.body?.difficulty;

        if (!getLevel(gameType, difficulty)) {
            return res.status(400).json({
                success: false,
                message: "게임과 난이도를 선택해 주세요."
            });
        }

        const [result] = await pool.query(
            `INSERT INTO MiniGames (user_id, game_type, difficulty)
             VALUES (?, ?, ?)`,
            [req.userId, gameType, difficulty]
        );

        res.status(201).json({ success: true, gameId: result.insertId });

    } catch (error) {
        console.error("미니게임 시작 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "미니게임을 시작하지 못했습니다."
        });
    }
});


// =========================================
// 3. 게임 종료 및 보상 지급
// =========================================

router.post("/:gameId/finish", async (req, res) => {
    const gameId = Number(req.params.gameId);
    const score = req.body?.score;

    if (
        !Number.isInteger(gameId) || gameId < 1 ||
        !Number.isInteger(score) || score < 0
    ) {
        return res.status(400).json({
            success: false,
            message: "올바른 게임 결과가 아니에요."
        });
    }

    let connection;
    let transactionStarted = false;

    try {
        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // 사용자 정보를 잠가 중복 지급 방지
        const [users] = await connection.query(
            `SELECT coins
             FROM Users
             WHERE user_id = ?
             FOR UPDATE`,
            [req.userId]
        );

        const [games] = await connection.query(
            `SELECT
                game_type,
                difficulty,
                finished_at,
                TIMESTAMPDIFF(SECOND, started_at, NOW()) AS elapsed
             FROM MiniGames
             WHERE game_id = ?
               AND user_id = ?
             FOR UPDATE`,
            [gameId, req.userId]
        );

        const game = games[0];
        const level = game && getLevel(game.game_type, game.difficulty);

        // 없는 게임, 이미 끝난 게임, 나올 수 없는 점수나 시간은 거절
        if (
            !level ||
            game.finished_at !== null ||
            score > level.maxScore ||
            Number(game.elapsed) <
                getMinSeconds(game.game_type, level, score)
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: "보상을 받을 수 없는 게임이에요."
            });
        }

        const earnedToday = await getEarnedToday(connection, req.userId);
        const reward = getReward(game.game_type, level, score);

        const coins = Math.max(
            0,
            Math.min(reward, DAILY_COIN_LIMIT - earnedToday)
        );

        await connection.query(
            `UPDATE MiniGames
             SET finished_at = NOW(),
                 score = ?,
                 coins = ?
             WHERE game_id = ?`,
            [score, coins, gameId]
        );

        await connection.query(
            `UPDATE Users
             SET coins = coins + ?
             WHERE user_id = ?`,
            [coins, req.userId]
        );

        await connection.commit();
        transactionStarted = false;

        res.json({
            success: true,
            score,
            reward: coins,
            limitReached: coins < reward,
            coins: Number(users[0].coins) + coins
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("미니게임 종료 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "게임 보상을 받지 못했습니다."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

export default router;
