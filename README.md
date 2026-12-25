# 🐣 PIXEL PETS

딸기, 푸딩, 말차, 블루베리, 민트초코, 레몬, 귤, 쿠키앤크림, 벚꽃 디저트 친구들을 알에서부터 키우는 **픽셀 펫 육성 웹 게임**입니다.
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

- **회원가입과 로그인:** 닉네임과 비밀번호로 가입하고, 계정마다 펫과 코인을 따로 관리합니다.
- **펫 입양:** 9종류의 알 중 하나를 골라 이름(1~30자)을 지어 주고 데려옵니다. 키우는 펫이 없으면 무료, 있으면 50코인이 필요해요. 이름은 나중에 바꿀 수 있습니다.
- **돌보기**
  - 🍓 **밥 주기:** 젤리코인 10개를 쓰고 배고픔이 20 줄어듭니다.
  - 🎾 **놀아 주기:** 무료이고 애정도가 10 올라갑니다 (최대 100). 한 번 놀면 10분을 쉬어야 하고, 배고픔이 80 이상이면 놀 수 없습니다.
  - ⏰ **시간 변화:** 1시간마다 배고픔이 5 오르고 애정도가 2 내려갑니다.
  - 어떤 행동이든 경험치 +10을 얻고, 경험치 30마다 레벨이 1 오릅니다.
- **부화:** 알을 3번 돌보면 부화합니다 (딸기알 → 딸기젤리, 푸딩알 → 푸딩이, 말차알 → 말차떡, 블루베리알 → 블루베리젤리, 민트초코알 → 민트초코냥, 레몬알 → 레몬모찌, 귤알 → 귤젤리, 쿠키앤크림알 → 쿠키냥, 벚꽃알 → 벚꽃모찌).
- **진화:** 필요한 레벨과 애정도를 채우면 다음 단계로 진화합니다. 진화 조건은 DB의 `EvolutionRules` 테이블에서 정해요.
- **펫 도감:** 지금까지 만난 펫을 모아 봅니다. 못 만난 펫은 실루엣으로 나오고, 펫을 삭제해도 도감 기록은 남아요.
- **성장 조건 표시:** 펫마다 부화까지 남은 돌보기 횟수나 다음 진화에 필요한 레벨과 애정도를 보여 줍니다.
- **일일 퀘스트:** 밥 3번(40코인), 놀기 3번(30코인), 돌보기 8번(50코인)을 채우면 보상을 받습니다. 매일 자정에 초기화돼요.
- **효과음:** 밥 주기, 진화, 미니게임 등에 8비트 소리가 납니다. 위쪽 🔊 버튼으로 끌 수 있어요.
- **디저트 상점:** 코인으로 간식(배고픔과 애정도 회복), 장난감(놀아주기 쉬는 시간 없애기), 펫 카드 꾸미기 5종을 삽니다. 산 아이템은 펫 카드의 가방에서 써요.
- **미니게임 2종:** 쉬움, 보통, 어려움 중에 고르고, 어려울수록 코인을 많이 받습니다 (두 게임을 합쳐 하루 최대 150코인).
  - 🍓 **딸기 받기:** 20초 동안 딸기를 받습니다. 어려울수록 빨리 떨어지고 고추가 커져요.
  - 🃏 **카드 짝 맞추기:** 같은 펫 그림을 찾아 뒤집습니다. 어려울수록 카드가 많아져요.
  - 🏆 **랭킹:** 게임과 난이도마다 10위까지 보여 줍니다. 카드를 다 맞힌 사람끼리는 빨리 끝낸 순서예요 (카드를 미리 보여 주는 시간 포함).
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
│   ├── db.js          # MySQL 커넥션 풀 설정
│   ├── pet-status.js  # 시간에 따른 배고픔, 애정도 계산
│   └── init.js        # DB, 테이블, 기본 데이터 자동 생성
├── routes/
│   ├── auth.js        # 회원가입, 로그인, 로그인 확인
│   ├── minigame.js    # 미니게임 시작과 보상
│   └── shop.js        # 상점 구매, 아이템 사용, 카드 꾸미기
├── public/            # 정적 프론트엔드
│   ├── index.html
│   ├── css/style.css
│   ├── js/
│   │   ├── sound.js   # 효과음과 소리 끄기
│   │   ├── ui.js      # 팝업, 알림, 진화 연출
│   │   ├── main.js    # 펫, 도감, 퀘스트 화면
│   │   ├── shop.js    # 상점과 가방
│   │   ├── game.js    # 미니게임 공통 (선택, 시작, 보상)
│   │   ├── game-berry.js   # 딸기 받기
│   │   ├── game-memory.js  # 카드 짝 맞추기
│   │   └── auth.js    # 로그인 화면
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

# 3000번 포트를 다른 프로그램이 쓰고 있을 때만 추가
# PORT=3001
```

### 3. 데이터베이스 준비

MySQL만 켜 두면 됩니다. 서버를 처음 실행할 때 `DB_NAME`의 데이터베이스와 테이블, 펫 종류, 진화 조건을 **자동으로 만들어요**. 이미 있는 데이터는 그대로 두고, 없는 테이블과 컬럼만 추가합니다.

테이블 구조와 기본 데이터는 `config/init.js`에서 볼 수 있습니다. 새 펫을 추가하려면 이 파일의 `species`, `evolutionRules`와 `server.js`의 `hatchTargets`에 이름을 적으면 됩니다.

### 4. 서버 실행

```bash
npm start
# 또는 개발 중에는
npx nodemon server.js
```

브라우저에서 **http://localhost:3000** 으로 접속하면 됩니다. `.env`에서 `PORT`를 바꿨다면 그 번호로 접속하세요.

## 📡 API

| Method | Endpoint | 설명 |
| --- | --- | --- |
| GET | `/api/health` | 서버 상태 확인 |
| GET | `/api/db-check` | DB 연결 확인 |
| POST | `/api/auth/signup` | 회원가입 `{ nickname, password }` |
| POST | `/api/auth/login` | 로그인 `{ nickname, password }` |
| POST | `/api/auth/logout` | 로그아웃 |
| GET | `/api/auth/me` | 로그인한 사용자 조회 |
| GET | `/api/minigame` | 미니게임 정보와 오늘 받은 코인 |
| GET | `/api/minigame/ranking` | 랭킹 `?game_type=&difficulty=` |
| POST | `/api/minigame/start` | 미니게임 시작 `{ game_type, difficulty }` |
| POST | `/api/minigame/:gameId/finish` | 미니게임 결과 저장과 보상 `{ score }` |
| GET | `/api/users/coins` | 보유 코인 조회 |
| GET | `/api/users/daily-reward` | 오늘 출석 보상을 받았는지 조회 |
| POST | `/api/users/daily-reward` | 출석 보상 받기 (+100 코인) |
| GET | `/api/quests` | 오늘의 퀘스트 진행 상황 |
| POST | `/api/quests/:questId/claim` | 퀘스트 보상 받기 |
| GET | `/api/pets/species` | 펫 종류 목록 |
| GET | `/api/pets/dex` | 펫 도감 |
| GET | `/api/pets/my` | 내 펫 목록 |
| POST | `/api/pets/adopt` | 펫 입양 (알만 가능) `{ species_id, pet_name }` |
| PATCH | `/api/pets/:petId` | 펫 이름 바꾸기 `{ pet_name }` |
| GET | `/api/shop` | 상점 목록과 가진 개수 |
| POST | `/api/shop/:itemId/buy` | 아이템 구매 |
| POST | `/api/pets/:petId/items` | 펫에게 아이템 사용 `{ item_id }` |
| PATCH | `/api/pets/:petId/theme` | 카드 꾸미기 `{ theme }` (`null`이면 기본) |
| POST | `/api/pets/:petId/action` | 돌보기 `{ action_type: "feed" \| "play" }` |
| GET | `/api/pets/:petId/history` | 활동 기록 (최근 50개) |
| DELETE | `/api/pets/:petId` | 펫 삭제 |

## 📝 참고

- `health`, `db-check`, `auth` 외의 API는 로그인해야 쓸 수 있습니다.
- 로그인 기능 이전에 만든 계정은 비밀번호가 없습니다. **같은 닉네임으로 회원가입**하면 비밀번호가 정해지고 기존 펫과 코인을 이어서 쓸 수 있어요.
- 게임 밸런스 값(`FEED_COST`, `ADOPTION_COST`, `DAILY_REWARD`, `EXP_PER_LEVEL`, `DAILY_QUESTS`)은 `server.js` 위쪽에서, 배고픔과 쿨타임 값은 `config/pet-status.js`에서, 상점 가격은 `routes/shop.js`에서, 미니게임 값은 `routes/minigame.js` 위쪽에서 바꿀 수 있습니다.
