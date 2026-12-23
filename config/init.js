import mysql from "mysql2/promise";
import pool from "./db.js";

// 서버가 켜질 때 필요한 DB, 테이블, 기본 데이터를 준비합니다.
// 없는 것만 만들고, 이미 있는 데이터는 지우거나 바꾸지 않습니다.

const tables = [
    `CREATE TABLE IF NOT EXISTS Users (
        user_id           INT PRIMARY KEY AUTO_INCREMENT,
        nickname          VARCHAR(30) NOT NULL UNIQUE,
        password_hash     VARCHAR(255) NOT NULL,
        coins             INT NOT NULL DEFAULT 100 CHECK (coins >= 0),
        created_at        TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        last_daily_reward DATE NULL
    ) DEFAULT CHARSET = utf8mb4`,

    `CREATE TABLE IF NOT EXISTS PetSpecies (
        species_id   INT PRIMARY KEY AUTO_INCREMENT,
        species_name VARCHAR(50) NOT NULL,
        image_path   VARCHAR(255),
        growth_stage INT NOT NULL DEFAULT 1   -- 0 = 알
    ) DEFAULT CHARSET = utf8mb4`,

    `CREATE TABLE IF NOT EXISTS UserPets (
        pet_id            INT PRIMARY KEY AUTO_INCREMENT,
        user_id           INT NOT NULL,
        species_id        INT NOT NULL,
        pet_name          VARCHAR(30) NOT NULL,
        level             INT NOT NULL DEFAULT 1 CHECK (level >= 1),
        exp               INT NOT NULL DEFAULT 0 CHECK (exp >= 0),
        hunger            INT NOT NULL DEFAULT 50 CHECK (hunger BETWEEN 0 AND 100),
        affection         INT NOT NULL DEFAULT 50 CHECK (affection BETWEEN 0 AND 100),
        created_at        TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        status_updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_played_at    TIMESTAMP NULL,
        FOREIGN KEY (user_id)    REFERENCES Users(user_id),
        FOREIGN KEY (species_id) REFERENCES PetSpecies(species_id)
    ) DEFAULT CHARSET = utf8mb4`,

    `CREATE TABLE IF NOT EXISTS PetActions (
        action_id   INT PRIMARY KEY AUTO_INCREMENT,
        pet_id      INT NOT NULL,
        action_type VARCHAR(30) NOT NULL,     -- feed / play / hatch / evolve
        exp_gained  INT NOT NULL DEFAULT 0 CHECK (exp_gained >= 0),
        created_at  TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (pet_id) REFERENCES UserPets(pet_id)
    ) DEFAULT CHARSET = utf8mb4`,

    `CREATE TABLE IF NOT EXISTS EvolutionRules (
        rule_id            INT PRIMARY KEY AUTO_INCREMENT,
        from_species_id    INT NOT NULL,
        to_species_id      INT NOT NULL,
        required_level     INT NOT NULL CHECK (required_level >= 1),
        required_affection INT NOT NULL DEFAULT 0
            CHECK (required_affection BETWEEN 0 AND 100),
        FOREIGN KEY (from_species_id) REFERENCES PetSpecies(species_id),
        FOREIGN KEY (to_species_id)   REFERENCES PetSpecies(species_id)
    ) DEFAULT CHARSET = utf8mb4`,

    // 도감: 한 번이라도 만난 펫 (펫을 삭제해도 유지)
    `CREATE TABLE IF NOT EXISTS PetDex (
        user_id       INT NOT NULL,
        species_id    INT NOT NULL,
        discovered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, species_id),
        FOREIGN KEY (user_id)    REFERENCES Users(user_id),
        FOREIGN KEY (species_id) REFERENCES PetSpecies(species_id)
    ) DEFAULT CHARSET = utf8mb4`,

    // 일일 퀘스트 보상을 받은 기록
    `CREATE TABLE IF NOT EXISTS QuestClaims (
        user_id    INT NOT NULL,
        quest_id   VARCHAR(30) NOT NULL,
        claim_date DATE NOT NULL,
        PRIMARY KEY (user_id, quest_id, claim_date),
        FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ) DEFAULT CHARSET = utf8mb4`,

    // 로그인 상태
    `CREATE TABLE IF NOT EXISTS Sessions (
        token_hash CHAR(64) PRIMARY KEY,
        user_id    INT NOT NULL,
        expires_at DATETIME NOT NULL,
        FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ) DEFAULT CHARSET = utf8mb4`,

    // 미니게임 기록
    `CREATE TABLE IF NOT EXISTS MiniGames (
        game_id     INT PRIMARY KEY AUTO_INCREMENT,
        user_id     INT NOT NULL,
        started_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        finished_at TIMESTAMP NULL,
        score       INT NOT NULL DEFAULT 0,
        coins       INT NOT NULL DEFAULT 0,
        FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ) DEFAULT CHARSET = utf8mb4`
];

// 나중에 추가된 컬럼 (예전에 만든 DB에 없으면 추가)
const addedColumns = [
    ["status_updated_at", "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP"],
    ["last_played_at", "TIMESTAMP NULL"]
];

// [species_id, 이름, 이미지, 성장 단계]
const species = [
    [1, "딸기알", "/images/strawberry_egg.png", 0],
    [2, "푸딩알", "/images/pudding_egg.png", 0],
    [3, "말차알", "/images/matcha_egg.png", 0],
    [4, "딸기젤리", "/images/strawberry_jelly.png", 1],
    [5, "푸딩이", "/images/pudding.png", 1],
    [6, "말차떡", "/images/matcha_ricecake.png", 1],
    [7, "딸기크림", "/images/strawberry_cream.png", 2],
    [8, "카라멜푸딩", "/images/caramel_pudding.png", 2],
    [9, "말차크림떡", "/images/matcha_cream_ricecake.png", 2],
    [10, "딸기케이크고양이", "/images/strawberry_cake_cat.png", 3],
    [11, "푸딩킹", "/images/pudding_king.png", 3],
    [12, "말차요정", "/images/matcha_fairy.png", 3]
];

// [진화 전, 진화 후, 필요 레벨, 필요 친밀도]
const evolutionRules = [
    [4, 7, 3, 0],
    [5, 8, 3, 0],
    [6, 9, 3, 0],
    [7, 10, 5, 60],
    [8, 11, 5, 60],
    [9, 12, 5, 60]
];


// DB가 없으면 생성
async function createDatabase() {
    const name = process.env.DB_NAME;

    if (!name) {
        throw new Error(".env 파일에 DB_NAME을 적어 주세요.");
    }

    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT || 3306)
    });

    try {
        const [existing] = await connection.query(
            `SELECT SCHEMA_NAME
             FROM information_schema.SCHEMATA
             WHERE SCHEMA_NAME = ?`,
            [name]
        );

        if (existing.length === 0) {
            await connection.query(
                "CREATE DATABASE ?? CHARACTER SET utf8mb4",
                [name]
            );

            console.log(`데이터베이스 생성: ${name}`);
        }

    } finally {
        await connection.end();
    }
}


async function isEmpty(table) {
    const [rows] = await pool.query("SELECT 1 FROM ?? LIMIT 1", [table]);
    return rows.length === 0;
}


// 도감 기능 이전부터 키우던 펫과 그 이전 단계를 도감에 등록
async function fillPetDex(hatchTargets) {
    const [ownedPets] = await pool.query(
        "SELECT DISTINCT user_id, species_id FROM UserPets"
    );

    if (ownedPets.length === 0) return;

    const [allSpecies] = await pool.query(
        "SELECT species_id, species_name FROM PetSpecies"
    );
    const [rules] = await pool.query(
        "SELECT from_species_id, to_species_id FROM EvolutionRules"
    );

    const idByName = new Map(
        allSpecies.map(pet => [pet.species_name, pet.species_id])
    );

    // [이전 단계, 다음 단계]
    const links = [
        ...rules.map(rule => [rule.from_species_id, rule.to_species_id]),
        ...Object.entries(hatchTargets).map(([egg, pet]) =>
            [idByName.get(egg), idByName.get(pet)])
    ].filter(([from, to]) => from && to);

    const entries = [];

    for (const { user_id, species_id } of ownedPets) {
        const met = new Set([species_id]);

        // Set은 순회 중 추가된 값도 이어서 순회함
        for (const current of met) {
            for (const [from, to] of links) {
                if (to === current) met.add(from);
            }
        }

        for (const id of met) entries.push([user_id, id]);
    }

    await pool.query(
        "INSERT IGNORE INTO PetDex (user_id, species_id) VALUES ?",
        [entries]
    );
}


export default async function initDatabase(hatchTargets) {
    await createDatabase();

    for (const sql of tables) {
        await pool.query(sql);
    }

    for (const [column, definition] of addedColumns) {
        const [found] = await pool.query(
            "SHOW COLUMNS FROM UserPets WHERE Field = ?",
            [column]
        );

        if (found.length === 0) {
            await pool.query(
                `ALTER TABLE UserPets ADD COLUMN ${column} ${definition}`
            );
        }
    }

    // 펫 종류와 진화 조건은 펫 종류가 하나도 없는 새 DB에만 넣음
    if (await isEmpty("PetSpecies")) {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            await connection.query(
                `INSERT INTO PetSpecies
                 (species_id, species_name, image_path, growth_stage)
                 VALUES ?`,
                [species]
            );

            await connection.query(
                `INSERT INTO EvolutionRules
                 (from_species_id, to_species_id, required_level, required_affection)
                 VALUES ?`,
                [evolutionRules]
            );

            await connection.commit();

        } catch (error) {
            await connection.rollback();
            throw error;

        } finally {
            connection.release();
        }
    }

    await fillPetDex(hatchTargets);
}
