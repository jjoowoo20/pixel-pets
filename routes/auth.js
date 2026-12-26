import crypto from "crypto";
import { promisify } from "util";
import { Router } from "express";
import pool from "../config/db.js";

const scrypt = promisify(crypto.scrypt);

const COOKIE_NAME = "pixel_pets_session";
const SESSION_DAYS = 30;

// 비밀번호를 계속 찍어 보는 것 방지
const MAX_LOGIN_FAILS = 5;
const LOGIN_LOCK_MINUTES = 5;

const router = Router();


// =========================================
// 1. 비밀번호와 세션 도구
// =========================================

// 비밀번호는 원문 대신 솔트를 섞은 해시로 저장
async function hashPassword(password) {
    const salt = crypto.randomBytes(16);
    const hash = await scrypt(password, salt, 64);

    return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

// 로그인 기능 이전에 만든 계정은 해시 형식이 아님
function hasPassword(passwordHash) {
    return passwordHash.startsWith("scrypt:");
}

async function checkPassword(password, passwordHash) {
    const [, salt, saved] = passwordHash.split(":");
    const savedHash = Buffer.from(saved, "hex");
    const hash = await scrypt(password, Buffer.from(salt, "hex"), 64);

    return crypto.timingSafeEqual(hash, savedHash);
}

// DB에는 토큰의 해시만 저장
function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

function readToken(req) {
    const cookies = (req.headers.cookie || "").split(";");

    for (const cookie of cookies) {
        const [name, value] = cookie.trim().split("=");

        if (name === COOKIE_NAME && value) return value;
    }

    return null;
}

const cookieOptions = { httpOnly: true, sameSite: "lax", path: "/" };

async function startSession(req, res, userId) {
    const token = crypto.randomBytes(32).toString("hex");

    await pool.query("DELETE FROM Sessions WHERE expires_at <= NOW()");

    await pool.query(
        `INSERT INTO Sessions (token_hash, user_id, expires_at)
         VALUES (?, ?, NOW() + INTERVAL ? DAY)`,
        [hashToken(token), userId, SESSION_DAYS]
    );

    res.cookie(COOKIE_NAME, token, {
        ...cookieOptions,
        // HTTPS로 접속했을 때는 암호화된 연결로만 쿠키 전송
        secure: req.secure,
        maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000
    });
}

// 계정별 로그인 시도 횟수 { count, resetAt }
const loginAttempts = new Map();

// 시도 횟수를 하나 늘리고, 기다려야 하면 남은 시간(분)을 돌려줌
// 동시에 여러 번 보내도 막히도록 비밀번호를 확인하기 전에 셈
function countLoginAttempt(userId) {
    const now = Date.now();
    let attempt = loginAttempts.get(userId);

    if (!attempt || attempt.resetAt <= now) {
        attempt = {
            count: 0,
            resetAt: now + LOGIN_LOCK_MINUTES * 60 * 1000
        };
        loginAttempts.set(userId, attempt);
    }

    if (attempt.count >= MAX_LOGIN_FAILS) {
        return Math.ceil((attempt.resetAt - now) / 60000);
    }

    attempt.count += 1;
    return 0;
}

function readForm(body) {
    return {
        nickname: typeof body?.nickname === "string"
            ? body.nickname.trim()
            : "",
        password: typeof body?.password === "string"
            ? body.password
            : ""
    };
}


// =========================================
// 2. 로그인 확인 (이후 API에서 req.userId 사용)
// =========================================

export async function requireLogin(req, res, next) {
    try {
        const token = readToken(req);

        if (token) {
            const [rows] = await pool.query(
                `SELECT u.user_id, u.nickname
                 FROM Sessions s
                 JOIN Users u
                    ON s.user_id = u.user_id
                 WHERE s.token_hash = ?
                   AND s.expires_at > NOW()`,
                [hashToken(token)]
            );

            if (rows.length > 0) {
                req.userId = rows[0].user_id;
                req.nickname = rows[0].nickname;
                return next();
            }
        }

        res.status(401).json({
            success: false,
            message: "로그인이 필요해요."
        });

    } catch (error) {
        console.error("로그인 확인 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "로그인 상태를 확인하지 못했습니다."
        });
    }
}


// =========================================
// 3. 회원가입
// =========================================

router.post("/signup", async (req, res) => {
    try {
        const { nickname, password } = readForm(req.body);

        if (nickname.length < 2 || nickname.length > 20) {
            return res.status(400).json({
                success: false,
                message: "닉네임은 2~20자로 입력해 주세요."
            });
        }

        if (password.length < 8 || password.length > 100) {
            return res.status(400).json({
                success: false,
                message: "비밀번호는 8자 이상으로 입력해 주세요."
            });
        }

        const passwordHash = await hashPassword(password);

        const [users] = await pool.query(
            `SELECT user_id, password_hash
             FROM Users
             WHERE nickname = ?`,
            [nickname]
        );

        let userId;

        if (users.length > 0) {
            const user = users[0];
            let claimed = false;

            // 비밀번호가 없던 예전 계정은 여기서 비밀번호를 정하고 이어서 사용
            if (!hasPassword(user.password_hash)) {
                const [result] = await pool.query(
                    `UPDATE Users
                     SET password_hash = ?
                     WHERE user_id = ?
                       AND password_hash = ?`,
                    [passwordHash, user.user_id, user.password_hash]
                );

                claimed = result.affectedRows === 1;
            }

            if (!claimed) {
                return res.status(409).json({
                    success: false,
                    message: "이미 사용 중인 닉네임이에요."
                });
            }

            userId = user.user_id;

        } else {
            const [result] = await pool.query(
                `INSERT INTO Users (nickname, password_hash)
                 VALUES (?, ?)`,
                [nickname, passwordHash]
            );

            userId = result.insertId;
        }

        await startSession(req, res, userId);

        res.status(201).json({ success: true, nickname });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "이미 사용 중인 닉네임이에요."
            });
        }

        console.error("회원가입 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "회원가입에 실패했습니다."
        });
    }
});


// =========================================
// 4. 로그인 / 로그아웃 / 내 정보
// =========================================

router.post("/login", async (req, res) => {
    try {
        const { nickname, password } = readForm(req.body);

        const [users] = await pool.query(
            `SELECT user_id, nickname, password_hash
             FROM Users
             WHERE nickname = ?`,
            [nickname]
        );

        const user = users[0];

        if (user && !hasPassword(user.password_hash)) {
            return res.status(409).json({
                success: false,
                message: "비밀번호가 없는 예전 계정이에요. 회원가입에서 같은 닉네임으로 비밀번호를 정해 주세요."
            });
        }

        const waitMinutes = user ? countLoginAttempt(user.user_id) : 0;

        if (waitMinutes > 0) {
            return res.status(429).json({
                success: false,
                message: `로그인을 너무 많이 시도했어요. ${waitMinutes}분 뒤에 다시 해 주세요.`
            });
        }

        if (
            !user ||
            password.length > 100 ||
            !(await checkPassword(password, user.password_hash))
        ) {
            return res.status(401).json({
                success: false,
                message: "닉네임이나 비밀번호가 맞지 않아요."
            });
        }

        loginAttempts.delete(user.user_id);
        await startSession(req, res, user.user_id);

        res.json({ success: true, nickname: user.nickname });

    } catch (error) {
        console.error("로그인 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "로그인에 실패했습니다."
        });
    }
});

router.post("/logout", async (req, res) => {
    try {
        const token = readToken(req);

        if (token) {
            await pool.query(
                "DELETE FROM Sessions WHERE token_hash = ?",
                [hashToken(token)]
            );
        }

        res.clearCookie(COOKIE_NAME, cookieOptions);
        res.json({ success: true });

    } catch (error) {
        console.error("로그아웃 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "로그아웃에 실패했습니다."
        });
    }
});

router.get("/me", requireLogin, (req, res) => {
    res.json({ success: true, nickname: req.nickname });
});

export default router;
