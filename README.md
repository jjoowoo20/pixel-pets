# 🐣 PIXEL PETS

딸기, 푸딩, 말차 디저트 친구들을 알에서부터 키우는 **픽셀 펫 육성 웹 게임**입니다.
알을 입양해 밥을 주고 놀아 주면 알이 부화하고, 레벨과 애정도가 쌓이면 다음 단계로 진화해요.

<p align="center">
  <img src="public/images/strawberry_egg.png" width="64" alt="딸기알">
  <img src="public/images/pudding_egg.png" width="64" alt="푸딩알">
  <img src="public/images/matcha_egg.png" width="64" alt="말차알">
  &nbsp;➜&nbsp;
  <img src="public/images/strawberry_jelly.png" width="64" alt="딸기젤리">
  <img src="public/images/pudding.png" width="64" alt="푸딩이">
  <img src="public/images/matcha_ricecake.png" width="64" alt="말차떡">
  &nbsp;➜ … ➜&nbsp;
  <img src="public/images/strawberry_cake_cat.png" width="64" alt="">
  <img src="public/images/pudding_king.png" width="64" alt="">
  <img src="public/images/matcha_fairy.png" width="64" alt="">
</p>

## ✨ 주요 기능

- **펫 입양:** 딸기알, 푸딩알, 말차알 중 하나를 골라 이름(1~30자)을 지어 주고 데려옵니다.
- **돌보기**
  - 🍓 **밥 주기:** 젤리코인 10개를 쓰고 배고픔이 20 줄어듭니다.
  - 🎾 **놀아 주기:** 무료이고 애정도가 10 올라갑니다 (최대 100).
  - 어떤 행동이든 경험치 +10을 얻고, 경험치 30마다 레벨이 1 오릅니다.
- **부화:** 알을 3번 돌보면 부화합니다 (딸기알 → 딸기젤리, 푸딩알 → 푸딩이, 말차알 → 말차떡).
- **진화:** 필요한 레벨과 애정도를 채우면 다음 단계로 진화합니다. 진화 조건은 DB의 `EvolutionRules` 테이블에서 정해요.
- **일일 출석 상자:** 하루에 한 번 젤리코인 100개를 받고, 다음 상자까지 남은 시간을 보여 줍니다.
- **활동 기록:** 펫마다 밥 주기, 놀기, 부화, 진화 기록을 최근 50개까지 볼 수 있습니다.
- **펫 정리:** 여러 마리를 골라 한 번에 삭제할 수 있습니다.

## 🛠 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| Frontend | HTML, CSS, Vanilla JavaScript |
| Backend | Node.js, Express 5 (ES Modules) |
| Database | MySQL (`mysql2/promise` 커넥션 풀) |
| 기타 | dotenv, nodemon |

코인 차감, 출석 보상, 진화처럼 여러 테이블을 함께 바꾸는 작업은 **트랜잭션과 `SELECT … FOR UPDATE`** 로 처리해서 중복 지급이나 데이터 꼬임을 막습니다.

## 📁 프로젝트 구조

```
pixel-pets/
├── server.js          # Express 서버 + REST API
├── config/
│   └── db.js          # MySQL 커넥션 풀 설정
├── public/            # 정적 프론트엔드
│   ├── index.html
│   ├── css/style.css
│   ├── js/main.js
│   └── images/        # 펫 픽셀 이미지
├── package.json
└── .env               # DB 접속 정보 (직접 작성)
```

## 🚀 실행 방법

### 1. 설치

```bash
git clone https://github.com/jjoowoo20/pixel-pets.git
cd pixel-pets
npm install
```

### 2. 환경 변수 설정

프로젝트 루트에 `.env` 파일을 만들고 MySQL 접속 정보를 적어 주세요.

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=pixel_pets
```

### 3. 데이터베이스 준비

서버에서 사용하는 테이블은 아래와 같습니다. 서버 코드의 쿼리에 맞춰 정리한 **예시 스키마**이니, 실제 스키마에 맞게 고쳐서 쓰세요.

<details>
<summary>예시 스키마 보기</summary>

```sql
CREATE TABLE Users (
    user_id           INT PRIMARY KEY AUTO_INCREMENT,
    coins             INT DEFAULT 0,
    last_daily_reward DATE NULL
);

CREATE TABLE PetSpecies (
    species_id   INT PRIMARY KEY AUTO_INCREMENT,
    species_name VARCHAR(50) NOT NULL UNIQUE,
    image_path   VARCHAR(255),
    growth_stage INT NOT NULL DEFAULT 0   -- 0 = 알
);

CREATE TABLE UserPets (
    pet_id     INT PRIMARY KEY AUTO_INCREMENT,
    user_id    INT NOT NULL,
    species_id INT NOT NULL,
    pet_name   VARCHAR(30) NOT NULL,
    level      INT DEFAULT 1,
    exp        INT DEFAULT 0,
    hunger     INT DEFAULT 50,
    affection  INT DEFAULT 50,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)    REFERENCES Users(user_id),
    FOREIGN KEY (species_id) REFERENCES PetSpecies(species_id)
);

CREATE TABLE PetActions (
    action_id   INT PRIMARY KEY AUTO_INCREMENT,
    pet_id      INT NOT NULL,
    action_type VARCHAR(20) NOT NULL,     -- feed / play / hatch / evolve
    exp_gained  INT DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pet_id) REFERENCES UserPets(pet_id)
);

CREATE TABLE EvolutionRules (
    from_species_id    INT NOT NULL,
    to_species_id      INT NOT NULL,
    required_level     INT NOT NULL,
    required_affection INT NOT NULL,
    FOREIGN KEY (from_species_id) REFERENCES PetSpecies(species_id),
    FOREIGN KEY (to_species_id)   REFERENCES PetSpecies(species_id)
);

-- 현재는 user_id = 1 인 사용자 한 명으로 동작합니다.
INSERT INTO Users (user_id, coins) VALUES (1, 100);
```

</details>

> 💡 알이 부화하려면 `PetSpecies`에 `딸기알`, `푸딩알`, `말차알`(growth_stage = 0)과 `딸기젤리`, `푸딩이`, `말차떡`이 같은 이름으로 들어 있어야 합니다.

### 4. 서버 실행

```bash
npm start
# 또는 개발 중에는
npx nodemon server.js
```

브라우저에서 **http://localhost:3000** 으로 접속하면 됩니다.

## 📡 API

| Method | Endpoint | 설명 |
| --- | --- | --- |
| GET | `/api/health` | 서버 상태 확인 |
| GET | `/api/db-check` | DB 연결 확인 |
| GET | `/api/users/coins` | 보유 코인 조회 |
| GET | `/api/users/daily-reward` | 오늘 출석 보상을 받았는지 조회 |
| POST | `/api/users/daily-reward` | 출석 보상 받기 (+100 코인) |
| GET | `/api/pets/species` | 펫 종류 목록 |
| GET | `/api/pets/my` | 내 펫 목록 |
| POST | `/api/pets/adopt` | 펫 입양 `{ species_id, pet_name }` |
| POST | `/api/pets/:petId/action` | 돌보기 `{ action_type: "feed" \| "play" }` |
| GET | `/api/pets/:petId/history` | 활동 기록 (최근 50개) |
| DELETE | `/api/pets/:petId` | 펫 삭제 |

## 📝 참고

- 아직 로그인 기능이 없어서 모든 요청은 `user_id = 1` 사용자 기준으로 처리됩니다.
- 게임 밸런스 값(`FEED_COST`, `DAILY_REWARD`, `EXP_PER_LEVEL`)은 `server.js` 위쪽에서 바꿀 수 있습니다.
