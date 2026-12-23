import { Router } from "express";
import pool from "../config/db.js";

const GAME_SECONDS = 30;
const MAX_COINS_PER_GAME = 40;
const DAILY_COIN_LIMIT = 100;
const MAX_SCORE = 200;

const router = Router();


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
        const [best] = await pool.query(
            `SELECT COALESCE(MAX(score), 0) AS best
             FROM MiniGames
             WHERE user_id = ?`,
            [req.userId]
        );

        res.json({
            success: true,
            seconds: GAME_SECONDS,
            maxCoins: MAX_COINS_PER_GAME,
            dailyLimit: DAILY_COIN_LIMIT,
            earnedToday: await getEarnedToday(pool, req.userId),
            bestScore: Number(best[0].best)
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
// 2. 게임 시작
// =========================================

router.post("/start", async (req, res) => {
    try {
        const [result] = await pool.query(
            "INSERT INTO MiniGames (user_id) VALUES (?)",
            [req.userId]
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
        !Number.isInteger(score) || score < 0 || score > MAX_SCORE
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
                finished_at,
                TIMESTAMPDIFF(SECOND, started_at, NOW()) AS elapsed
             FROM MiniGames
             WHERE game_id = ?
               AND user_id = ?
             FOR UPDATE`,
            [gameId, req.userId]
        );

        // 없는 게임, 이미 끝난 게임, 제한 시간보다 빨리 끝난 게임은 거절
        if (
            games.length === 0 ||
            games[0].finished_at !== null ||
            Number(games[0].elapsed) < GAME_SECONDS - 2
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: "보상을 받을 수 없는 게임이에요."
            });
        }

        const earnedToday = await getEarnedToday(connection, req.userId);

        const coins = Math.max(0, Math.min(
            score,
            MAX_COINS_PER_GAME,
            DAILY_COIN_LIMIT - earnedToday
        ));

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
