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
        card_theme        VARCHAR(30) NULL,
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

    // 상점에서 산 아이템
    `CREATE TABLE IF NOT EXISTS UserItems (
        user_id  INT NOT NULL,
        item_id  VARCHAR(30) NOT NULL,
        quantity INT NOT NULL DEFAULT 0 CHECK (quantity >= 0),
        PRIMARY KEY (user_id, item_id),
        FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ) DEFAULT CHARSET = utf8mb4`,

    // 미니게임 기록
    `CREATE TABLE IF NOT EXISTS MiniGames (
        game_id     INT PRIMARY KEY AUTO_INCREMENT,
        user_id     INT NOT NULL,
        game_type   VARCHAR(20) NOT NULL DEFAULT 'berry',
        difficulty  VARCHAR(10) NOT NULL DEFAULT 'normal',
        started_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        finished_at TIMESTAMP NULL,
        score       INT NOT NULL DEFAULT 0,
        coins       INT NOT NULL DEFAULT 0,
        FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ) DEFAULT CHARSET = utf8mb4`
];

// 나중에 추가된 컬럼 (예전에 만든 DB에 없으면 추가)
const addedColumns = [
    ["UserPets", "status_updated_at", "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP"],
    ["UserPets", "last_played_at", "TIMESTAMP NULL"],
    ["UserPets", "card_theme", "VARCHAR(30) NULL"],
    ["MiniGames", "game_type", "VARCHAR(20) NOT NULL DEFAULT 'berry'"],
    ["MiniGames", "difficulty", "VARCHAR(10) NOT NULL DEFAULT 'normal'"]
];

// [이름, 이미지, 성장 단계]
const species = [
    ["딸기알", "/images/strawberry_egg.png", 0],
    ["푸딩알", "/images/pudding_egg.png", 0],
    ["말차알", "/images/matcha_egg.png", 0],
    ["딸기젤리", "/images/strawberry_jelly.png", 1],
    ["푸딩이", "/images/pudding.png", 1],
    ["말차떡", "/images/matcha_ricecake.png", 1],
    ["딸기크림", "/images/strawberry_cream.png", 2],
    ["카라멜푸딩", "/images/caramel_pudding.png", 2],
    ["말차크림떡", "/images/matcha_cream_ricecake.png", 2],
    ["딸기케이크고양이", "/images/strawberry_cake_cat.png", 3],
    ["푸딩킹", "/images/pudding_king.png", 3],
    ["말차요정", "/images/matcha_fairy.png", 3],
    ["블루베리알", "/images/blueberry_egg.png", 0],
    ["민트초코알", "/images/mint_choco_egg.png", 0],
    ["레몬알", "/images/lemon_egg.png", 0],
    ["블루베리젤리", "/images/blueberry_jelly.png", 1],
    ["민트초코냥", "/images/mint_choco.png", 1],
    ["레몬모찌", "/images/lemon_mochi.png", 1],
    ["블루베리크림", "/images/blueberry_cream.png", 2],
    ["민트초코크림", "/images/mint_choco_cream.png", 2],
    ["레몬크림모찌", "/images/lemon_cream_mochi.png", 2],
    ["블루베리케이크고양이", "/images/blueberry_cake_cat.png", 3],
    ["민트초코킹", "/images/mint_choco_king.png", 3],
    ["레몬요정", "/images/lemon_fairy.png", 3],
    ["귤알", "/images/tangerine_egg.png", 0],
    ["쿠키앤크림알", "/images/cookie_egg.png", 0],
    ["벚꽃알", "/images/sakura_egg.png", 0],
    ["귤젤리", "/images/tangerine_jelly.png", 1],
    ["쿠키냥", "/images/cookie_cat.png", 1],
    ["벚꽃모찌", "/images/sakura_mochi.png", 1],
    ["귤크림", "/images/tangerine_cream.png", 2],
    ["쿠키크림", "/images/cookie_cream.png", 2],
    ["벚꽃크림모찌", "/images/sakura_cream_mochi.png", 2],
    ["귤케이크고양이", "/images/tangerine_cake_cat.png", 3],
    ["쿠키킹", "/images/cookie_king.png", 3],
    ["벚꽃요정", "/images/sakura_fairy.png", 3]
];

// [진화 전, 진화 후, 필요 레벨, 필요 친밀도]
const evolutionRules = [
    ["딸기젤리", "딸기크림", 3, 0],
    ["푸딩이", "카라멜푸딩", 3, 0],
    ["말차떡", "말차크림떡", 3, 0],
    ["딸기크림", "딸기케이크고양이", 5, 60],
    ["카라멜푸딩", "푸딩킹", 5, 60],
    ["말차크림떡", "말차요정", 5, 60],
    ["블루베리젤리", "블루베리크림", 3, 0],
    ["민트초코냥", "민트초코크림", 3, 0],
    ["레몬모찌", "레몬크림모찌", 3, 0],
    ["블루베리크림", "블루베리케이크고양이", 5, 60],
    ["민트초코크림", "민트초코킹", 5, 60],
    ["레몬크림모찌", "레몬요정", 5, 60],
    ["귤젤리", "귤크림", 3, 0],
    ["쿠키냥", "쿠키크림", 3, 0],
    ["벚꽃모찌", "벚꽃크림모찌", 3, 0],
    ["귤크림", "귤케이크고양이", 5, 60],
    ["쿠키크림", "쿠키킹", 5, 60],
    ["벚꽃크림모찌", "벚꽃요정", 5, 60]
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


// 아직 없는 펫 종류와 그 펫의 진화 조건만 추가
async function addNewSpecies() {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [existing] = await connection.query(
            "SELECT species_id, species_name FROM PetSpecies"
        );

        const idByName = new Map(
            existing.map(pet => [pet.species_name, pet.species_id])
        );
        const added = new Set();

        for (const [name, image, stage] of species) {
            if (idByName.has(name)) continue;

            const [result] = await connection.query(
                `INSERT INTO PetSpecies
                 (species_name, image_path, growth_stage)
                 VALUES (?, ?, ?)`,
                [name, image, stage]
            );

            idByName.set(name, result.insertId);
            added.add(name);
        }

        for (const [from, to, level, affection] of evolutionRules) {
            if (!added.has(from)) continue;

            await connection.query(
                `INSERT INTO EvolutionRules
                 (from_species_id, to_species_id, required_level, required_affection)
                 VALUES (?, ?, ?, ?)`,
                [idByName.get(from), idByName.get(to), level, affection]
            );
        }

        await connection.commit();

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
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

    for (const [table, column, definition] of addedColumns) {
        const [found] = await pool.query(
            `SHOW COLUMNS FROM ${table} WHERE Field = ?`,
            [column]
        );

        if (found.length === 0) {
            await pool.query(
                `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`
            );
        }
    }

    await addNewSpecies();
    await fillPetDex(hatchTargets);
}
