    import express from "express";
    import path from "path";
    import { fileURLToPath } from "url";
    import pool from "./config/db.js";

    // 현재 파일의 경로를 가져옴
    const filename = fileURLToPath(import.meta.url);
    const dirname = path.dirname(filename);

    // Express 서버 생성
    const app = express();
    const PORT = 3000;

    // JSON 요청 데이터를 읽기 위한 미들웨어
    app.use(express.json());

    // public 폴더의 파일 제공
    app.use(express.static(path.join(dirname, "public")));

    // 현재 사용자 ID (테스트 사용자 1번)
    const USER_ID = 1;

    // 레벨업에 필요한 경험치
    const EXP_PER_LEVEL = 30;

    // 먹이 주기 비용
    const FEED_COST = 10;

    // 알 이름과 부화할 펫 이름 연결
    const hatchTargets = {
        "딸기알": "딸기젤리",
        "푸딩알": "푸딩이",
        "말차알": "말차떡"
    };


    // =========================================
    // 1. 서버 상태 확인 API
    // =========================================

    app.get("/api/health", (req, res) => {
        res.json({
            success: true,
            message: "PIXEL PETS 서버가 정상적으로 실행 중입니다!"
        });
    });


    // =========================================
    // 2. 데이터베이스 연결 확인 API
    // =========================================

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
    // 3. 사용자 코인 조회 API
    // =========================================

    app.get("/api/users/coins", async (req, res) => {
        try {
            const [rows] = await pool.query(
                `SELECT coins
                FROM Users
                WHERE user_id = ?`,
                [USER_ID]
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
    // 4. 펫 종류 조회 API
    // =========================================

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


    // =========================================
    // 5. 내 펫 조회 API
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
                    ps.species_id,
                    ps.species_name,
                    ps.image_path,
                    ps.growth_stage
                FROM UserPets up
                JOIN PetSpecies ps
                    ON up.species_id = ps.species_id
                WHERE up.user_id = ?
                ORDER BY up.pet_id DESC`,
                [USER_ID]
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


    // =========================================
    // 6. 펫 입양 API
    // =========================================

    app.post("/api/pets/adopt", async (req, res) => {
        try {
            // 입양할 펫 종류 ID
            const speciesId = Number(req.body.species_id);

            // 펫 이름 확인 및 공백 제거
            const petName = typeof req.body.pet_name === "string"
                ? req.body.pet_name.trim()
                : "";

            // 종류 ID 검증
            if (!Number.isInteger(speciesId) || speciesId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "올바른 펫 종류를 선택해 주세요."
                });
            }

            // 이름 길이 검증
            if (petName.length < 1 || petName.length > 30) {
                return res.status(400).json({
                    success: false,
                    message: "펫 이름은 1~30자로 입력해 주세요."
                });
            }

            // 펫 종류가 실제로 존재하는지 확인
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

            // 입양 정보 저장
            const [result] = await pool.query(
                `INSERT INTO UserPets (user_id, species_id, pet_name)
                VALUES (?, ?, ?)`,
                [USER_ID, speciesId, petName]
            );

            res.status(201).json({
                success: true,
                message: `${petName}(이)와 가족이 되었어요!`,
                data: {
                    pet_id: result.insertId,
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


    // =========================================
    // 7. 펫 돌보기 API
    // 먹이 주기 / 놀아주기
    // =========================================

    app.post("/api/pets/:petId/action", async (req, res) => {
        let connection;
        let transactionStarted = false;

        try {
            // URL에 들어온 펫 ID
            const petId = Number(req.params.petId);

            // 행동 종류
            const actionType = req.body.action_type;

            // 펫 ID 검증
            if (!Number.isInteger(petId) || petId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "올바른 펫을 선택해 주세요."
                });
            }

            // 허용된 행동인지 확인
            if (!["feed", "play"].includes(actionType)) {
                return res.status(400).json({
                    success: false,
                    message: "올바른 행동을 선택해 주세요."
                });
            }

            // DB 연결
            connection = await pool.getConnection();

            // 트랜잭션 시작
            await connection.beginTransaction();
            transactionStarted = true;


            // -------------------------------------
            // 7-1. 펫 정보 조회
            // -------------------------------------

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
                WHERE up.pet_id = ?
                AND up.user_id = ?
                FOR UPDATE`,
                [petId, USER_ID]
            );

            // 펫이 존재하지 않거나 소유자가 아닌 경우
            if (pets.length === 0) {
                await connection.rollback();
                transactionStarted = false;

                return res.status(404).json({
                    success: false,
                    message: "펫을 찾을 수 없습니다."
                });
            }

            const pet = pets[0];


            // -------------------------------------
            // 7-2. 사용자 코인 조회
            // -------------------------------------

            const [users] = await connection.query(
                `SELECT coins
                FROM Users
                WHERE user_id = ?
                FOR UPDATE`,
                [USER_ID]
            );

            // 사용자가 존재하지 않는 경우
            if (users.length === 0) {
                await connection.rollback();
                transactionStarted = false;

                return res.status(404).json({
                    success: false,
                    message: "사용자를 찾을 수 없습니다."
                });
            }

            // 현재 코인
            let coins = Number(users[0].coins);


            // -------------------------------------
            // 7-3. 먹이 주기 코인 차감
            // -------------------------------------

            if (actionType === "feed") {

                // 코인이 부족한 경우
                if (coins < FEED_COST) {
                    await connection.rollback();
                    transactionStarted = false;

                    return res.status(400).json({
                        success: false,
                        message: "젤리코인이 부족해요! 🪙",
                        coins
                    });
                }

                // 코인 10개 차감
                await connection.query(
                    `UPDATE Users
                    SET coins = coins - ?
                    WHERE user_id = ?`,
                    [FEED_COST, USER_ID]
                );

                // 차감된 코인 반영
                coins -= FEED_COST;
            }


            // -------------------------------------
            // 7-4. 펫 상태 변경
            // -------------------------------------

            let hunger = Number(pet.hunger);
            let affection = Number(pet.affection);

            if (actionType === "feed") {

                // 먹이를 주면 배고픔 감소
                hunger = Math.max(0, hunger - 20);

            } else {

                // 놀아주면 친밀도 증가
                affection = Math.min(100, affection + 10);
            }


            // -------------------------------------
            // 7-5. 경험치 및 레벨 계산
            // -------------------------------------

            // 행동할 때마다 경험치 10 증가
            const exp = Number(pet.exp) + 10;

            // 30 EXP마다 레벨 증가
            const level = Math.floor(exp / EXP_PER_LEVEL) + 1;


            // -------------------------------------
            // 7-6. 펫 상태 DB 저장
            // -------------------------------------

            await connection.query(
                `UPDATE UserPets
                SET hunger = ?,
                    affection = ?,
                    exp = ?,
                    level = ?
                WHERE pet_id = ?`,
                [hunger, affection, exp, level, petId]
            );


            // -------------------------------------
            // 7-7. 행동 기록 저장
            // -------------------------------------

            await connection.query(
                `INSERT INTO PetActions
                (pet_id, action_type, exp_gained)
                VALUES (?, ?, ?)`,
                [petId, actionType, 10]
            );


            // 행동 메시지
            let message = actionType === "feed"
                ? "맛있게 먹었어요!"
                : "즐겁게 놀았어요!";

            // 현재 펫 종류 ID
            let currentSpeciesId = Number(pet.species_id);


            // -------------------------------------
            // 7-8. 알 부화 처리
            // -------------------------------------

            if (Number(pet.growth_stage) === 0) {

                // 먹이 주기와 놀아주기 횟수 확인
                const [actions] = await connection.query(
                    `SELECT COUNT(*) AS action_count
                    FROM PetActions
                    WHERE pet_id = ?
                    AND action_type IN ('feed', 'play')`,
                    [petId]
                );

                const actionCount = Number(actions[0].action_count);

                // 행동 횟수가 3회 이상이면 부화
                if (actionCount >= 3) {

                    // 알 종류에 맞는 부화 대상 이름
                    const nextSpeciesName = hatchTargets[pet.species_name];

                    if (nextSpeciesName) {

                        // 부화할 펫의 종류 ID 조회
                        const [nextSpecies] = await connection.query(
                            `SELECT species_id
                            FROM PetSpecies
                            WHERE species_name = ?`,
                            [nextSpeciesName]
                        );

                        if (nextSpecies.length > 0) {

                            currentSpeciesId = Number(
                                nextSpecies[0].species_id
                            );

                            // 펫 종류 변경
                            await connection.query(
                                `UPDATE UserPets
                                SET species_id = ?
                                WHERE pet_id = ?`,
                                [currentSpeciesId, petId]
                            );

                            message = "축하해요! 알이 부화했어요! 🎉";

                            // 부화 기록 저장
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


                // -------------------------------------
                // 7-9. 일반 펫 진화 처리
                // -------------------------------------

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

                // 진화 조건을 만족하는 경우
                if (evolutionRules.length > 0) {

                    currentSpeciesId = Number(
                        evolutionRules[0].to_species_id
                    );

                    // 펫 종류 변경
                    await connection.query(
                        `UPDATE UserPets
                        SET species_id = ?
                        WHERE pet_id = ?`,
                        [currentSpeciesId, petId]
                    );

                    message = `${evolutionRules[0].species_name}(으)로 진화했어요! ✨`;

                    // 진화 기록 저장
                    await connection.query(
                        `INSERT INTO PetActions
                        (pet_id, action_type, exp_gained)
                        VALUES (?, ?, ?)`,
                        [petId, "evolve", 0]
                    );
                }
            }


            // -------------------------------------
            // 7-10. 변경된 펫 정보 다시 조회
            // -------------------------------------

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


            // -------------------------------------
            // 7-11. 행동 기록 개수 조회
            // -------------------------------------

            const [actionCountRows] = await connection.query(
                `SELECT COUNT(*) AS action_count
                FROM PetActions
                WHERE pet_id = ?`,
                [petId]
            );


            // -------------------------------------
            // 7-12. 트랜잭션 확정
            // -------------------------------------

            await connection.commit();
            transactionStarted = false;


            // -------------------------------------
            // 7-13. 최종 결과 전달
            // -------------------------------------

            res.json({
                success: true,
                message,
                coins,
                data: {
                    ...updatedPets[0],
                    action_count: Number(
                        actionCountRows[0].action_count
                    )
                }
            });

        } catch (error) {

            // 오류가 발생하면 작업 취소
            if (connection && transactionStarted) {
                await connection.rollback();
            }

            console.error("펫 행동 오류:", error.message);

            res.status(500).json({
                success: false,
                message: "펫 행동 처리 중 오류가 발생했습니다."
            });

        } finally {

            // DB 연결 반환
            if (connection) {
                connection.release();
            }
        }
    });


    // =========================================
    // 8. 펫 활동 기록 조회 API
    // =========================================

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

            // 해당 사용자의 행동 기록 조회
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


    // =========================================
    // 9. 펫 삭제 API
    // =========================================

    app.delete("/api/pets/:petId", async (req, res) => {
        let connection;
        let transactionStarted = false;

        try {
            const petId = Number(req.params.petId);

            // 펫 ID 검증
            if (!Number.isInteger(petId) || petId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "올바른 펫을 선택해 주세요."
                });
            }

            connection = await pool.getConnection();

            // 트랜잭션 시작
            await connection.beginTransaction();
            transactionStarted = true;


            // 삭제 대상 펫 확인
            const [pets] = await connection.query(
                `SELECT pet_id, pet_name
                FROM UserPets
                WHERE pet_id = ?
                AND user_id = ?`,
                [petId, USER_ID]
            );

            // 펫이 존재하지 않는 경우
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
                [petId, USER_ID]
            );


            // 삭제 확정
            await connection.commit();
            transactionStarted = false;

            res.json({
                success: true,
                message: `${pets[0].pet_name}의 정보가 삭제되었습니다.`
            });

        } catch (error) {

            // 오류가 발생하면 삭제 취소
            if (connection && transactionStarted) {
                await connection.rollback();
            }

            console.error("펫 제거 오류:", error.message);

            res.status(500).json({
                success: false,
                message: "펫 제거 중 오류가 발생했습니다."
            });

        } finally {

            // DB 연결 반환
            if (connection) {
                connection.release();
            }
        }
    });


    // =========================================
    // 10. 서버 실행
    // =========================================

    app.listen(PORT, () => {
        console.log(`PIXEL PETS 서버 실행: http://localhost:${PORT}`);
    });