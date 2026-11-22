
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./config/db.js";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(dirname, "public")));

// 서버 상태 확인
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "PIXEL PETS 서버가 정상적으로 실행 중입니다!"
    });
});

// MySQL 연결 확인
app.get("/api/db-check", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT 1 AS connected");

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

// 펫 종류 조회
app.get("/api/pets/species", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT species_id, species_name, image_path, growth_stage
             FROM PetSpecies
             ORDER BY species_id`
        );

        res.json({
            success: true,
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

// 내 펫 조회
app.get("/api/pets/my", async (req, res) => {
    try {
        const userId = 1;

        const [rows] = await pool.query(
            `SELECT
                up.pet_id,
                up.pet_name,
                up.level,
                up.exp,
                up.hunger,
                up.affection,
                up.created_at,
                ps.species_id,
                ps.species_name,
                ps.image_path,
                ps.growth_stage
             FROM UserPets up
             JOIN PetSpecies ps
                ON up.species_id = ps.species_id
             WHERE up.user_id = ?
             ORDER BY up.pet_id DESC`,
            [userId]
        );

        res.json({
            success: true,
            count: rows.length,
            data: rows
        });
    } catch (error) {
        console.error("내 펫 조회 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "내 펫 정보를 불러오지 못했습니다."
        });
    }
});

// 펫 입양
app.post("/api/pets/adopt", async (req, res) => {
    try {
        const userId = 1;

        const speciesId = Number(req.body.species_id);
        const petName = typeof req.body.pet_name === "string"
            ? req.body.pet_name.trim()
            : "";

        if (!Number.isInteger(speciesId) || speciesId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫 종류를 선택해 주세요."
            });
        }

        if (petName.length < 1 || petName.length > 30) {
            return res.status(400).json({
                success: false,
                message: "펫 이름은 1~30자로 입력해 주세요."
            });
        }

        const [species] = await pool.query(
            `SELECT species_id, species_name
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

        const [result] = await pool.query(
            `INSERT INTO UserPets (user_id, species_id, pet_name)
             VALUES (?, ?, ?)`,
            [userId, speciesId, petName]
        );

        res.status(201).json({
            success: true,
            message: `${petName}(이)와 가족이 되었어요!`,
            data: {
                pet_id: result.insertId,
                user_id: userId,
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
        console.error("펫 입양 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "펫 입양 중 오류가 발생했습니다."
        });
    }
});

// 선택한 펫 제거
app.delete("/api/pets/:petId", async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const userId = 1;
        const petId = Number(req.params.petId);

        if (!Number.isInteger(petId) || petId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫을 선택해 주세요."
            });
        }

        await connection.beginTransaction();

        // 해당 사용자의 펫인지 확인
        const [pets] = await connection.query(
            `SELECT pet_id, pet_name
             FROM UserPets
             WHERE pet_id = ? AND user_id = ?`,
            [petId, userId]
        );

        if (pets.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "삭제할 펫을 찾을 수 없습니다."
            });
        }

        // 펫 행동 기록 먼저 삭제
        await connection.query(
            `DELETE FROM PetActions
             WHERE pet_id = ?`,
            [petId]
        );

        // 펫 정보 삭제
        await connection.query(
            `DELETE FROM UserPets
             WHERE pet_id = ? AND user_id = ?`,
            [petId, userId]
        );

        await connection.commit();

        res.json({
            success: true,
            message: `${pets[0].pet_name}의 정보가 삭제되었습니다.`
        });

    } catch (error) {
        await connection.rollback();

        console.error("펫 제거 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "펫 제거 중 오류가 발생했습니다."
        });
    } finally {
        connection.release();
    }
});

app.listen(PORT, () => {
    console.log(`PIXEL PETS 서버 실행: http://localhost:${PORT}`);
});
