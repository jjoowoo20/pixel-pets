import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./config/db.js";

// 현재 파일의 경로를 가져옴
const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// ★ Express 서버 생성
const app = express();
const PORT = 3000;

// ★ JSON 형태로 전달된 요청 데이터를 읽기 위한 미들웨어
app.use(express.json());

// ★ public 폴더의 HTML, CSS, JS, 이미지 등을 브라우저에 제공
app.use(express.static(path.join(dirname, "public")));

// 현재 사용자 ID (프로젝트에서는 테스트 사용자 1번 사용)
const USER_ID = 1;

// 레벨이 오르는 데 필요한 경험치
const EXP_PER_LEVEL = 30;

// ★ 알 이름과 부화 후 펫 이름 연결
// 객체를 사용하여 알 종류에 따라 부화할 펫을 결정
const hatchTargets = {
    "딸기알": "딸기젤리",
    "푸딩알": "푸딩이",
    "말차알": "말차떡"
};


// ==========================================
// 1. 서버 상태 확인 API
// ==========================================

// ★ GET: 서버가 정상적으로 실행되는지 확인
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "PIXEL PETS 서버가 정상적으로 실행 중입니다!"
    });
});


// ==========================================
// 2. 데이터베이스 연결 확인 API
// ==========================================

app.get("/api/db-check", async (req, res) => {
    try {
        // ★ MySQL에 간단한 쿼리를 보내 연결 여부 확인
        const [rows] = await pool.query(
            "SELECT 1 AS connected"
        );

        res.json({
            success: true,
            message: "MySQL 연결 성공!",
            data: rows[0]
        });

    } catch (error) {
        // 서버 콘솔에 실제 오류 기록
        console.error("MySQL 연결 오류:", error.message);

        // ★ HTTP 500: 서버 내부 오류 응답
        res.status(500).json({
            success: false,
            message: "MySQL 연결에 실패했습니다."
        });
    }
});


// ==========================================
// 3. 펫 종류 조회 API
// ==========================================

// ★ GET: PetSpecies 테이블의 펫 종류들을 조회
app.get("/api/pets/species", async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT species_id, species_name, image_path, growth_stage
             FROM PetSpecies
             ORDER BY species_id`
        );

        // 조회한 데이터를 프론트엔드로 반환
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


// ==========================================
// 4. 내 펫 조회 API
// ==========================================

app.get("/api/pets/my", async (req, res) => {
    try {
        // ★ JOIN을 사용하여 펫 정보와 펫 종류 정보를 함께 조회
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
            [USER_ID] // ★ ?에 USER_ID 값 전달
        );

        res.json({
            success: true,
            count: rows.length, // 조회된 펫 수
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


// ==========================================
// 5. 펫 입양 API
// ==========================================

// ★ POST: 새로운 펫 정보를 데이터베이스에 저장
app.post("/api/pets/adopt", async (req, res) => {
    try {
        // ★ 프론트엔드에서 전달한 입양할 펫 종류 ID
        const speciesId = Number(req.body.species_id);

        // ★ 펫 이름을 문자열인지 확인하고 앞뒤 공백 제거
        const petName = typeof req.body.pet_name === "string"
            ? req.body.pet_name.trim()
            : "";

        // ★ 입력값 검증: 올바른 양의 정수인지 확인
        if (!Number.isInteger(speciesId) || speciesId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫 종류를 선택해 주세요."
            });
        }

        // ★ 이름 길이 검증
        if (petName.length < 1 || petName.length > 30) {
            return res.status(400).json({
                success: false,
                message: "펫 이름은 1~30자로 입력해 주세요."
            });
        }

        // ★ 실제로 존재하는 펫 종류인지 DB에서 확인
        const [species] = await pool.query(
            `SELECT species_id, species_name, growth_stage
             FROM PetSpecies
             WHERE species_id = ?`,
            [speciesId]
        );

        // 해당 종류가 존재하지 않을 경우
        if (species.length === 0) {
            return res.status(404).json({
                success: false,
                message: "선택한 펫 종류를 찾을 수 없습니다."
            });
        }

        // ★ INSERT: UserPets 테이블에 새로운 펫 등록
        const [result] = await pool.query(
            `INSERT INTO UserPets (user_id, species_id, pet_name)
             VALUES (?, ?, ?)`,
            [USER_ID, speciesId, petName]
        );

        // ★ HTTP 201: 새로운 데이터 생성 성공
        res.status(201).json({
            success: true,
            message: `${petName}(이)와 가족이 되었어요!`,
            data: {
                pet_id: result.insertId, // 새로 생성된 펫의 ID
                user_id: USER_ID,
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


// ==========================================
// 6. 펫 돌보기 API (먹이 주기 / 놀아주기)
// ==========================================

app.post("/api/pets/:petId/action", async (req, res) => {
    let connection;

    // ★ 트랜잭션이 시작되었는지 기록
    // 오류 발생 시 시작된 트랜잭션만 rollback 하기 위함
    let transactionStarted = false;

    try {
        // ★ URL에 들어온 펫 ID
        // 예: /api/pets/5/action 이면 petId는 5
        const petId = Number(req.params.petId);

        // ★ 요청 본문에 들어온 행동 종류
        // feed = 밥 주기, play = 놀아주기
        const actionType = req.body.action_type;

        // 펫 ID 검증
        if (!Number.isInteger(petId) || petId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫을 선택해 주세요."
            });
        }

        // ★ 허용된 행동인지 검사
        if (!["feed", "play"].includes(actionType)) {
            return res.status(400).json({
                success: false,
                message: "올바른 행동을 선택해 주세요."
            });
        }

        // ★ DB 연결 하나를 직접 가져옴
        connection = await pool.getConnection();

        // ★ 트랜잭션 시작
        // 여러 DB 작업을 하나의 작업 단위로 처리
        await connection.beginTransaction();
        transactionStarted = true;

        // 현재 펫의 상태를 DB에서 조회
        const [pets] = await connection.query(
            `SELECT
                up.pet_id,
                up.species_id,
                up.level,
                up.exp,
                up.hunger,
                up.affection,
                ps.species_name,
                ps.growth_stage
             FROM UserPets up
             JOIN PetSpecies ps
                ON up.species_id = ps.species_id
             WHERE up.pet_id = ? AND up.user_id = ?
             FOR UPDATE`,
            [petId, USER_ID]
        );

        // ★ 펫이 없거나 사용자 소유가 아닐 경우
        if (pets.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "펫을 찾을 수 없습니다."
            });
        }

        // 조회된 펫 정보
        const pet = pets[0];

        // DB에서 가져온 상태값을 숫자로 변환
        let hunger = Number(pet.hunger);
        let affection = Number(pet.affection);

        // ★ 행동에 따라 펫 상태 변경
        if (actionType === "feed") {
            // 먹이를 주면 배고픔 수치 감소
            // Math.max: 0보다 작아지지 않도록 제한
            hunger = Math.max(0, hunger - 20);
        } else {
            // 놀아주면 친밀도 증가
            // Math.min: 100보다 커지지 않도록 제한
            affection = Math.min(100, affection + 10);
        }

        // ★ 행동할 때마다 경험치 10 증가
        const exp = Number(pet.exp) + 10;

        // ★ 경험치에 따라 레벨 계산
        // 30 EXP마다 레벨 증가
        const level = Math.floor(exp / EXP_PER_LEVEL) + 1;

        // ★ UPDATE: 변경된 펫 상태를 DB에 저장
        await connection.query(
            `UPDATE UserPets
             SET hunger = ?,
                 affection = ?,
                 exp = ?,
                 level = ?
             WHERE pet_id = ?`,
            [hunger, affection, exp, level, petId]
        );

        // ★ 행동 기록을 PetActions 테이블에 저장
        await connection.query(
            `INSERT INTO PetActions
             (pet_id, action_type, exp_gained)
             VALUES (?, ?, ?)`,
            [petId, actionType, 10]
        );

        // 행동에 따라 화면에 표시할 기본 메시지 결정
        let message = actionType === "feed"
            ? "맛있게 먹었어요!"
            : "즐겁게 놀았어요!";

        // 현재 펫 종류 ID
        let currentSpeciesId = Number(pet.species_id);


        // ==========================================
        // 6-1. 알 부화 처리
        // ==========================================

        // ★ 성장 단계가 0이면 알 상태
        if (Number(pet.growth_stage) === 0) {

            // ★ 해당 펫의 먹이 주기와 놀아주기 횟수 계산
            const [actions] = await connection.query(
                `SELECT COUNT(*) AS action_count
                 FROM PetActions
                 WHERE pet_id = ?
                   AND action_type IN ('feed', 'play')`,
                [petId]
            );

            const actionCount = Number(actions[0].action_count);

            // ★ 행동 횟수가 3회 이상이면 부화
            if (actionCount >= 3) {

                // 알 이름에 맞는 부화 대상 펫 이름 찾기
                const nextSpeciesName = hatchTargets[pet.species_name];

                if (nextSpeciesName) {

                    // ★ 부화할 펫의 species_id 조회
                    const [nextSpecies] = await connection.query(
                        `SELECT species_id
                         FROM PetSpecies
                         WHERE species_name = ?`,
                        [nextSpeciesName]
                    );

                    if (nextSpecies.length > 0) {

                        // 부화 후 펫의 종류 ID로 변경
                        currentSpeciesId = Number(
                            nextSpecies[0].species_id
                        );

                        // ★ 기존 펫의 species_id를 부화한 펫 종류로 변경
                        await connection.query(
                            `UPDATE UserPets
                             SET species_id = ?
                             WHERE pet_id = ?`,
                            [currentSpeciesId, petId]
                        );

                        // 화면에 표시할 부화 메시지
                        message = "축하해요! 알이 부화했어요! 🎉";

                        // ★ 부화 기록을 PetActions에 추가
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

            // ==========================================
            // 6-2. 일반 펫 진화 처리
            // ==========================================

            // ★ EvolutionRules 테이블에서 진화 조건 조회
            // 현재 종, 요구 레벨, 요구 친밀도를 만족하는 진화 규칙 검색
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

            // ★ 조건을 만족하는 진화 규칙이 있다면 진화
            if (evolutionRules.length > 0) {

                // 진화할 펫 종류 ID
                currentSpeciesId = Number(
                    evolutionRules[0].to_species_id
                );

                // ★ 펫 종류 변경
                await connection.query(
                    `UPDATE UserPets
                     SET species_id = ?
                     WHERE pet_id = ?`,
                    [currentSpeciesId, petId]
                );

                // 진화 메시지
                message = `${evolutionRules[0].species_name}(으)로 진화했어요! ✨`;

                // ★ 진화 기록을 PetActions에 저장
                await connection.query(
                    `INSERT INTO PetActions
                     (pet_id, action_type, exp_gained)
                     VALUES (?, ?, ?)`,
                    [petId, "evolve", 0]
                );
            }
        }


        // ==========================================
        // 6-3. 변경된 펫 정보 다시 조회
        // ==========================================

        // ★ 진화 여부까지 반영된 최신 정보 조회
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

        // ★ 펫의 전체 행동 기록 개수 조회
        const [actionCountRows] = await connection.query(
            `SELECT COUNT(*) AS action_count
             FROM PetActions
             WHERE pet_id = ?`,
            [petId]
        );

        // ★ 모든 DB 작업이 성공하면 트랜잭션 확정
        await connection.commit();
        transactionStarted = false;

        // 최종 결과를 프론트엔드에 전달
        res.json({
            success: true,
            message,
            data: {
                ...updatedPets[0],
                action_count: Number(
                    actionCountRows[0].action_count
                )
            }
        });

    } catch (error) {

        // ★ 작업 중 오류가 발생하면 DB 변경사항 취소
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("펫 행동 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "펫 행동 처리 중 오류가 발생했습니다."
        });

    } finally {

        // ★ 사용한 DB 연결을 반드시 반환
        // 연결을 반환하지 않으면 DB 연결이 부족해질 수 있음
        if (connection) {
            connection.release();
        }
    }
});


// ==========================================
// 7. 펫 활동 기록 조회 API
// ==========================================

app.get("/api/pets/:petId/history", async (req, res) => {
    try {
        const petId = Number(req.params.petId);

        // 펫 ID 검증
        if (!Number.isInteger(petId) || petId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫을 선택해 주세요."
            });
        }

        // ★ 해당 사용자의 펫 활동 기록 조회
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
            [petId, USER_ID]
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


// ==========================================
// 8. 펫 삭제 API
// ==========================================

app.delete("/api/pets/:petId", async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const petId = Number(req.params.petId);

        // ★ 펫 ID 검증
        if (!Number.isInteger(petId) || petId < 1) {
            return res.status(400).json({
                success: false,
                message: "올바른 펫을 선택해 주세요."
            });
        }

        connection = await pool.getConnection();

        // ★ 트랜잭션 시작
        await connection.beginTransaction();
        transactionStarted = true;

        // ★ 삭제 대상 펫이 실제 존재하고 사용자 소유인지 확인
        const [pets] = await connection.query(
            `SELECT pet_id, pet_name
             FROM UserPets
             WHERE pet_id = ? AND user_id = ?`,
            [petId, USER_ID]
        );

        // 삭제할 펫이 없는 경우 취소
        if (pets.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "삭제할 펫을 찾을 수 없습니다."
            });
        }

        // ★ 외래키 관계 때문에 행동 기록부터 삭제
        await connection.query(
            `DELETE FROM PetActions
             WHERE pet_id = ?`,
            [petId]
        );

        // ★ 그다음 UserPets에서 펫 삭제
        await connection.query(
            `DELETE FROM UserPets
             WHERE pet_id = ? AND user_id = ?`,
            [petId, USER_ID]
        );

        // ★ 두 삭제 작업이 모두 성공하면 확정
        await connection.commit();
        transactionStarted = false;

        res.json({
            success: true,
            message: `${pets[0].pet_name}의 정보가 삭제되었습니다.`
        });

    } catch (error) {

        // ★ 삭제 도중 오류가 생기면 삭제 작업 전체 취소
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("펫 제거 오류:", error.message);

        res.status(500).json({
            success: false,
            message: "펫 제거 중 오류가 발생했습니다."
        });

    } finally {

        // ★ DB 연결 반환
        if (connection) {
            connection.release();
        }
    }
});


// ==========================================
// 9. 서버 실행
// ==========================================

// ★ 지정한 포트 3000번으로 서버 실행
app.listen(PORT, () => {
    console.log(`PIXEL PETS 서버 실행: http://localhost:${PORT}`);
});