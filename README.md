# 🐣 PIXEL PETS

### 🎮 [지금 바로 플레이하기 → pixel-pets.onrender.com](https://pixel-pets.onrender.com)

무료 서버라서 한동안 접속이 없으면 처음 열 때 1분 정도 걸릴 수 있어요.

> 디저트 알을 부화시켜 나만의 고양이로 키우는 **픽셀 펫 육성 웹 게임**

알을 입양해서 밥을 주고 놀아 주면 부화하고, 레벨과 친밀도를 쌓으면 다음 모습으로 진화합니다.
미니게임과 퀘스트로 코인을 모아 상점에서 간식을 사고 카드를 꾸밀 수도 있어요.

<p align="center">
  <img src="public/images/strawberry_egg.png" width="72" alt="딸기알">
  <img src="public/images/pudding_egg.png" width="72" alt="푸딩알">
  <img src="public/images/matcha_egg.png" width="72" alt="말차알">
  <img src="public/images/blueberry_egg.png" width="72" alt="블루베리알">
  <img src="public/images/mint_choco_egg.png" width="72" alt="민트초코알">
  <img src="public/images/lemon_egg.png" width="72" alt="레몬알">
  <img src="public/images/tangerine_egg.png" width="72" alt="귤알">
  <img src="public/images/cookie_egg.png" width="72" alt="쿠키앤크림알">
  <img src="public/images/sakura_egg.png" width="72" alt="벚꽃알">
</p>

## 📌 목차

1. [주요 기능](#-주요-기능)
2. [펫 진화표](#-펫-진화표)
3. [기술 스택](#-기술-스택)
4. [실행 방법](#-실행-방법)
5. [프로젝트 구조](#-프로젝트-구조)
6. [데이터베이스](#-데이터베이스)
7. [API](#-api)
8. [트러블슈팅](#-트러블슈팅)
9. [아쉬운 점](#-아쉬운-점)

## ✨ 주요 기능

### 🐾 펫 키우기

| 기능 | 설명 |
| --- | --- |
| 입양 | 알 9종 중 하나를 골라 이름을 지어 줍니다. 키우는 펫이 없으면 무료, 있으면 50코인이에요. |
| 밥 주기 | 10코인을 쓰고 배고픔이 20 줄어듭니다. |
| 놀아주기 | 무료이고 친밀도가 10 올라갑니다. 한 번 놀면 10분을 쉬어야 하고, 배고픔이 80 이상이면 놀 수 없어요. |
| 시간 변화 | 1시간마다 배고픔이 5 오르고 친밀도가 2 내려갑니다. 접속하지 않은 시간도 반영돼요. |
| 성장 | 돌볼 때마다 경험치 10을 얻고, 경험치 30마다 레벨이 오릅니다. |
| 부화와 진화 | 알은 3번 돌보면 부화하고, 조건을 채운 펫은 돌볼 때 진화합니다. 다음 조건은 카드에 표시돼요. |
| 도감 | 만난 펫 36종을 모읍니다. 못 만난 펫은 실루엣으로 보이고, 펫을 삭제해도 기록은 남아요. |
| 관리 | 이름 바꾸기, 최근 활동 기록 50개 보기, 여러 마리 한 번에 삭제하기 |

### 🪙 코인 모으기

| 방법 | 보상 |
| --- | --- |
| 출석 상자 | 하루에 한 번 100코인 |
| 일일 퀘스트 | 밥 3번 40코인, 놀기 3번 30코인, 돌보기 8번 50코인 |
| 미니게임 | 두 게임을 합쳐 하루 최대 150코인 |

### 🎮 미니게임

쉬움, 보통, 어려움 중에 고를 수 있고 어려울수록 코인을 많이 줍니다.

| 게임 | 방법 | 한 판 최대 코인 (쉬움 / 보통 / 어려움) |
| --- | --- | --- |
| 🍓 딸기 받기 | 20초 동안 딸기와 별을 받고 고추를 피합니다. 어려울수록 빨리 떨어지고 고추가 커져요. | 20 / 35 / 50 |
| 🃏 카드 짝 맞추기 | 같은 그림의 카드를 찾습니다. 어려울수록 카드가 많아져요 (12 / 16 / 24장). | 15 / 30 / 50 |

게임과 난이도마다 🏆 **랭킹**이 10위까지 나옵니다. 카드를 다 맞힌 사람끼리는 빨리 끝낸 순서예요.

### 🛍️ 디저트 상점

- **간식:** 쿠키, 케이크, 푸딩으로 배고픔과 친밀도를 회복합니다.
- **장난감:** 털실 공을 쓰면 쉬는 시간 없이 바로 놀 수 있어요.
- **카드 꾸미기:** 딸기우유, 민트, 밤하늘, 무지개, 황금 카드 5종

산 아이템은 펫 카드의 🎒 가방에서 사용합니다.

### 🔐 그 밖의 기능

- 회원가입과 로그인을 하고, 계정마다 펫과 코인을 따로 관리합니다. 비밀번호를 5번 틀리면 잠시 로그인이 막혀요.
- 8비트 효과음이 나오고 🔊 버튼으로 끌 수 있어요.
- PC와 모바일 화면을 모두 지원합니다.

## 🌱 펫 진화표

| 알 | 1단계 (3번 돌보기) | 2단계 (레벨 3) | 최종 단계 (레벨 5, 친밀도 60) |
| :---: | :---: | :---: | :---: |
| <img src="public/images/strawberry_egg.png" width="64" alt="딸기알"><br>딸기알 | <img src="public/images/strawberry_jelly.png" width="64" alt="딸기젤리"><br>딸기젤리 | <img src="public/images/strawberry_cream.png" width="64" alt="딸기크림"><br>딸기크림 | <img src="public/images/strawberry_cake_cat.png" width="64" alt="딸기케이크고양이"><br>딸기케이크고양이 |
| <img src="public/images/pudding_egg.png" width="64" alt="푸딩알"><br>푸딩알 | <img src="public/images/pudding.png" width="64" alt="푸딩이"><br>푸딩이 | <img src="public/images/caramel_pudding.png" width="64" alt="카라멜푸딩"><br>카라멜푸딩 | <img src="public/images/pudding_king.png" width="64" alt="푸딩킹"><br>푸딩킹 |
| <img src="public/images/matcha_egg.png" width="64" alt="말차알"><br>말차알 | <img src="public/images/matcha_ricecake.png" width="64" alt="말차떡"><br>말차떡 | <img src="public/images/matcha_cream_ricecake.png" width="64" alt="말차크림떡"><br>말차크림떡 | <img src="public/images/matcha_fairy.png" width="64" alt="말차요정"><br>말차요정 |
| <img src="public/images/blueberry_egg.png" width="64" alt="블루베리알"><br>블루베리알 | <img src="public/images/blueberry_jelly.png" width="64" alt="블루베리젤리"><br>블루베리젤리 | <img src="public/images/blueberry_cream.png" width="64" alt="블루베리크림"><br>블루베리크림 | <img src="public/images/blueberry_cake_cat.png" width="64" alt="블루베리케이크고양이"><br>블루베리케이크고양이 |
| <img src="public/images/mint_choco_egg.png" width="64" alt="민트초코알"><br>민트초코알 | <img src="public/images/mint_choco.png" width="64" alt="민트초코냥"><br>민트초코냥 | <img src="public/images/mint_choco_cream.png" width="64" alt="민트초코크림"><br>민트초코크림 | <img src="public/images/mint_choco_king.png" width="64" alt="민트초코킹"><br>민트초코킹 |
| <img src="public/images/lemon_egg.png" width="64" alt="레몬알"><br>레몬알 | <img src="public/images/lemon_mochi.png" width="64" alt="레몬모찌"><br>레몬모찌 | <img src="public/images/lemon_cream_mochi.png" width="64" alt="레몬크림모찌"><br>레몬크림모찌 | <img src="public/images/lemon_fairy.png" width="64" alt="레몬요정"><br>레몬요정 |
| <img src="public/images/tangerine_egg.png" width="64" alt="귤알"><br>귤알 | <img src="public/images/tangerine_jelly.png" width="64" alt="귤젤리"><br>귤젤리 | <img src="public/images/tangerine_cream.png" width="64" alt="귤크림"><br>귤크림 | <img src="public/images/tangerine_cake_cat.png" width="64" alt="귤케이크고양이"><br>귤케이크고양이 |
| <img src="public/images/cookie_egg.png" width="64" alt="쿠키앤크림알"><br>쿠키앤크림알 | <img src="public/images/cookie_cat.png" width="64" alt="쿠키냥"><br>쿠키냥 | <img src="public/images/cookie_cream.png" width="64" alt="쿠키크림"><br>쿠키크림 | <img src="public/images/cookie_king.png" width="64" alt="쿠키킹"><br>쿠키킹 |
| <img src="public/images/sakura_egg.png" width="64" alt="벚꽃알"><br>벚꽃알 | <img src="public/images/sakura_mochi.png" width="64" alt="벚꽃모찌"><br>벚꽃모찌 | <img src="public/images/sakura_cream_mochi.png" width="64" alt="벚꽃크림모찌"><br>벚꽃크림모찌 | <img src="public/images/sakura_fairy.png" width="64" alt="벚꽃요정"><br>벚꽃요정 |

## 🛠 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 프론트엔드 | HTML, CSS, JavaScript (프레임워크 없이 작성), Canvas, Web Audio API |
| 백엔드 | Node.js, Express 5 (ES Modules) |
| 데이터베이스 | MySQL 8 (`mysql2/promise` 커넥션 풀) |
| 기타 | dotenv, nodemon |

## 🚀 실행 방법

Node.js와 MySQL 8이 필요합니다.

**1. 내려받기와 설치**

```bash
git clone https://github.com/jjoowoo20/pixel-pets.git
cd pixel-pets
npm install
```

**2. `.env` 파일 만들기**

프로젝트 폴더에 `.env` 파일을 만들고 MySQL 접속 정보를 적습니다.

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=pixel_pets

# 3000번 포트를 다른 프로그램이 쓰고 있을 때만 추가
# PORT=3001
```

**3. 실행**

```bash
npm start
```

브라우저에서 **http://localhost:3000** 으로 접속합니다. (`PORT`를 바꿨다면 그 번호로 접속)

> 💡 데이터베이스와 테이블은 서버를 켤 때 **자동으로 만들어집니다.** MySQL만 켜 두면 돼요.

<details>
<summary><b>인터넷에 배포할 때</b></summary>

[Render](https://render.com)에 `render.yaml`로 배포하고, DB는 MySQL과 호환되는 온라인 DB(예: [TiDB Cloud](https://tidbcloud.com))를 연결하도록 설정해 두었습니다.

| 환경 변수 | 값 |
| --- | --- |
| `NODE_ENV` | `production` |
| `DB_SSL` | `true` (암호화 연결) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | 온라인 DB 접속 정보 |

서버가 외국에 있어도 출석과 퀘스트는 한국 시간 자정에 초기화됩니다.

</details>

## 📁 프로젝트 구조

```
pixel-pets/
├── server.js               # 서버 실행, 펫·출석·퀘스트 API
├── config/
│   ├── db.js               # MySQL 연결
│   ├── init.js             # DB, 테이블, 펫 데이터 자동 생성
│   └── pet-status.js       # 시간에 따른 배고픔, 친밀도 계산
├── routes/
│   ├── auth.js             # 회원가입, 로그인
│   ├── minigame.js         # 미니게임 보상, 랭킹
│   └── shop.js             # 상점, 아이템, 카드 꾸미기
├── public/
│   ├── index.html
│   ├── css/style.css
│   ├── images/             # 펫 그림 36장
│   └── js/
│       ├── main.js         # 펫, 도감, 퀘스트 화면
│       ├── auth.js         # 로그인 화면
│       ├── ui.js           # 팝업, 알림, 진화 연출
│       ├── shop.js         # 상점과 가방
│       ├── sound.js        # 효과음
│       ├── game.js         # 미니게임 공통, 랭킹
│       ├── game-berry.js   # 딸기 받기
│       └── game-memory.js  # 카드 짝 맞추기
├── render.yaml             # Render 배포 설정
└── .env                    # DB 접속 정보 (깃허브에 올리지 않음)
```

<details>
<summary><b>값을 바꾸고 싶을 때 보는 곳</b></summary>

| 바꿀 내용 | 파일 |
| --- | --- |
| 밥 가격, 입양 비용, 출석 보상, 퀘스트 | `server.js` 위쪽 |
| 배고픔·친밀도 변화, 놀아주기 쉬는 시간 | `config/pet-status.js` |
| 상점 아이템과 가격 | `routes/shop.js`의 `ITEMS` |
| 미니게임 시간과 코인 | `routes/minigame.js`의 `GAMES` |
| 딸기 받기 속도와 고추 크기 | `public/js/game-berry.js`의 `BERRY_LEVELS` |
| 펫 종류와 진화 조건 | `config/init.js`의 `species`, `evolutionRules`와 `server.js`의 `hatchTargets` |

이미 DB에 들어간 펫의 진화 조건은 `EvolutionRules` 테이블에서 바꿔야 합니다.

</details>

## 🗄 데이터베이스

```mermaid
erDiagram
    Users ||--o{ UserPets : "키움"
    Users ||--o{ PetDex : "도감"
    Users ||--o{ QuestClaims : "퀘스트 보상"
    Users ||--o{ UserItems : "가방"
    Users ||--o{ MiniGames : "게임 기록"
    Users ||--o{ Sessions : "로그인"
    PetSpecies ||--o{ UserPets : "종류"
    PetSpecies ||--o{ PetDex : "발견"
    PetSpecies ||--o{ EvolutionRules : "진화 조건"
    UserPets ||--o{ PetActions : "활동 기록"
```

| 테이블 | 저장하는 것 |
| --- | --- |
| `Users` | 닉네임, 비밀번호 해시, 코인, 마지막 출석 날짜 |
| `PetSpecies` | 펫 종류, 그림, 성장 단계 |
| `EvolutionRules` | 진화에 필요한 레벨과 친밀도 |
| `UserPets` | 키우는 펫의 이름, 레벨, 배고픔, 친밀도, 카드 꾸미기 |
| `PetActions` | 밥, 놀기, 부화, 진화, 아이템 사용 기록 |
| `PetDex` | 도감에 등록된 펫 |
| `QuestClaims` | 퀘스트 보상을 받은 날짜 |
| `UserItems` | 상점에서 산 아이템 개수 |
| `MiniGames` | 미니게임 점수, 난이도, 받은 코인 |
| `Sessions` | 로그인 상태 |

## 📡 API

`health`, `db-check`, `auth`를 뺀 모든 API는 로그인해야 쓸 수 있습니다.

<details>
<summary><b>전체 API 보기</b></summary>

| Method | 주소 | 설명 |
| --- | --- | --- |
| GET | `/api/health` | 서버 상태 확인 |
| GET | `/api/db-check` | DB 연결 확인 |
| POST | `/api/auth/signup` | 회원가입 `{ nickname, password }` |
| POST | `/api/auth/login` | 로그인 `{ nickname, password }` |
| POST | `/api/auth/logout` | 로그아웃 |
| GET | `/api/auth/me` | 로그인한 사용자 |
| GET | `/api/users/coins` | 가진 코인 |
| GET | `/api/users/daily-reward` | 오늘 출석했는지 확인 |
| POST | `/api/users/daily-reward` | 출석 보상 받기 |
| GET | `/api/quests` | 오늘의 퀘스트 |
| POST | `/api/quests/:questId/claim` | 퀘스트 보상 받기 |
| GET | `/api/pets/species` | 펫 종류와 입양 비용 |
| GET | `/api/pets/dex` | 도감 |
| GET | `/api/pets/my` | 내 펫 목록 |
| POST | `/api/pets/adopt` | 입양 `{ species_id, pet_name }` |
| PATCH | `/api/pets/:petId` | 이름 바꾸기 `{ pet_name }` |
| DELETE | `/api/pets/:petId` | 펫 삭제 |
| POST | `/api/pets/:petId/action` | 돌보기 `{ action_type: "feed" \| "play" }` |
| GET | `/api/pets/:petId/history` | 활동 기록 (최근 50개) |
| POST | `/api/pets/:petId/items` | 아이템 사용 `{ item_id }` |
| PATCH | `/api/pets/:petId/theme` | 카드 꾸미기 `{ theme }` (`null`이면 기본 카드) |
| GET | `/api/shop` | 상점 목록과 가진 개수 |
| POST | `/api/shop/:itemId/buy` | 아이템 구매 |
| GET | `/api/minigame` | 미니게임 정보와 오늘 받은 코인 |
| GET | `/api/minigame/ranking` | 랭킹 `?game_type=&difficulty=` |
| POST | `/api/minigame/start` | 게임 시작 `{ game_type, difficulty }` |
| POST | `/api/minigame/:gameId/finish` | 결과 저장과 보상 `{ score }` |

</details>

## 🔧 트러블슈팅

만들면서 실제로 겪었던 문제들을 정리했습니다.

### 1. 놀아주기만 연타하면 최종 진화까지 가 버리는 문제

**😱 문제**
처음에는 놀아주기가 공짜에 횟수 제한도 없었습니다. 그런데 경험치는 밥 주기랑 똑같이 10씩 줘서, 버튼만 계속 누르면 코인을 하나도 안 쓰고 최종 진화까지 갈 수 있었습니다. 게다가 배고픔은 줄어들기만 하고 다시 오르지 않아서 밥을 줄 이유도 없었습니다.

**🔍 원인**
시간이 지나면 상태가 변하는 기능이 아예 없었습니다. 그렇다고 서버가 1시간마다 모든 펫의 값을 바꾸게 하면, 서버가 꺼져 있던 시간은 계산이 안 됩니다.

**✅ 해결**
마지막으로 계산한 시각(`status_updated_at`)을 DB에 저장해 두고, **펫을 불러올 때 지난 시간만큼 한 번에 계산**하는 방법을 썼습니다. 이러면 서버를 껐다 켜도 시간이 제대로 흐릅니다.

```js
hunger: Math.min(100, Number(pet.hunger) + hours * HUNGER_PER_HOUR)
```

여기서 헷갈렸던 게 하나 있습니다. 돌볼 때마다 기준 시각을 "지금"으로 바꾸면, 50분마다 한 번씩 놀아 주는 사람의 펫은 1시간이 절대 안 채워져서 영원히 배가 안 고픕니다. 그래서 기준 시각을 지금으로 바꾸지 않고 **계산에 쓴 시간만큼만** 뒤로 옮겼습니다. 놀아주기에는 10분 쉬는 시간도 넣었습니다.

**💡 배운 점:** 계속 돌아가는 타이머가 없어도, 시각만 저장해 두면 시간이 흐르는 것처럼 만들 수 있다.

### 2. 버튼을 동시에 여러 번 누르면 보상을 두 번 받을 수도 있는 문제

**😱 문제**
코인이 50개 있을 때 50코인짜리 물건을 사는 요청이 동시에 두 개 오면 어떻게 될까요? 둘 다 "코인 50개 있네?" 하고 통과해 버리면, 50개로 두 개를 살 수 있게 됩니다.

**🔍 원인**
"코인 확인하기"와 "코인 빼기"가 따로 실행돼서, 그 사이에 다른 요청이 끼어들 수 있기 때문입니다. 화면에서 버튼을 비활성화해도 서버로 직접 요청을 보내면 소용이 없습니다.

**✅ 해결**
코인을 확인할 때 `SELECT ... FOR UPDATE`로 그 줄을 **잠그고**, 확인부터 저장까지를 트랜잭션 하나로 묶었습니다. 그러면 두 번째 요청은 첫 번째가 끝날 때까지 기다렸다가 줄어든 코인을 보게 됩니다.

실제로 코인 70개로 30코인짜리 케이크를 동시에 4번 사 봤더니, 딱 2번만 성공하고 나머지 2번은 "젤리코인이 부족해요!"가 나왔습니다. 출석, 퀘스트, 입양, 미니게임 보상도 전부 같은 방법으로 막았습니다.

**💡 배운 점:** 화면에서 막는 건 편하라고 하는 거고, 진짜로 막는 건 서버에서 해야 한다.

### 3. 알이 아니라 최종 진화 펫을 바로 입양할 수 있던 문제

**😱 문제**
입양 화면에는 알만 나오니까 괜찮은 줄 알았는데, 서버에 직접 푸딩킹 번호를 보내면 처음부터 푸딩킹을 입양할 수 있었습니다.

**🔍 원인**
서버가 "이 펫이 있는 종류인가?"만 확인하고 "알이 맞는가?"는 확인하지 않았습니다. 화면에 알만 보여 주니까 서버에서는 확인을 빼먹은 것입니다.

**✅ 해결**
성장 단계가 0(알)이 아니면 거절하는 조건을 서버에 추가했습니다.

```js
if (Number(species[0].growth_stage) !== 0) {
    return res.status(400).json({
        success: false,
        message: "알만 입양할 수 있어요."
    });
}
```

**💡 배운 점:** 화면에 버튼이 없다고 해서 못 하는 게 아니다. 서버는 들어오는 값을 믿으면 안 된다.

### 4. 새로 만든 펫이 원래 쓰던 DB에는 안 나올 뻔한 문제

**😱 문제**
처음에는 펫 데이터를 "펫 테이블이 비어 있을 때만" 넣게 만들었습니다. 그런데 블루베리알 같은 새 알을 추가하려고 보니, 이미 게임을 하던 DB에는 펫이 들어 있어서 새 알이 영원히 추가되지 않는 구조였습니다.

**🔍 원인**
"비어 있으면 넣는다"는 방법은 맨 처음 한 번만 통합니다. 그렇다고 테이블을 지우고 다시 만들면 키우던 펫까지 다 사라집니다.

**✅ 해결**
서버를 켤 때마다 이름을 비교해서 **DB에 없는 펫만 골라 추가**하게 바꿨습니다. 나중에 추가한 컬럼도 똑같이 없을 때만 추가합니다. 덕분에 알을 3종에서 9종으로 늘리는 동안 기존 펫은 그대로 남아 있었습니다.

**💡 배운 점:** 이미 쓰고 있는 DB가 있으면, 처음 만드는 것보다 안전하게 바꾸는 게 더 어렵다.

### 5. 컴퓨터가 버벅이면 미니게임이 느려지는 문제

**😱 문제**
딸기 받기를 테스트하는데, 화면이 끊기는 환경에서는 딸기가 엄청 천천히 떨어졌습니다. 8초가 지났는데 점수가 0점이었습니다.

**🔍 원인**
딸기는 "지난 프레임부터 흐른 시간 × 속도"만큼 움직이는데, 한 번에 움직이는 시간을 최대 0.05초로 막아 뒀습니다. 그래서 프레임이 0.2초마다 나와도 0.05초만큼만 움직인 겁니다. 남은 시간은 진짜 시계대로 줄어드니까 딸기만 느려졌습니다.

**✅ 해결**
최대 시간을 0.2초로 늘렸습니다. 그랬더니 이번에는 한 번에 너무 많이 움직여서 딸기가 펫을 **뚫고 지나갈 수 있게** 됐습니다. 그래서 지금 위치만 보지 않고, 이전 위치부터 지금 위치까지 지나온 길에 펫이 있었는지 확인하게 바꿨습니다.

```js
item.y > PLAYER_Y && previousY < PLAYER_Y + PLAYER_SIZE
```

**💡 배운 점:** 내 화면에서 잘 된다고 다른 사람 컴퓨터에서도 똑같이 되는 건 아니다.

### 6. 게임 규칙을 바꿨더니 옛날 기록을 못 이기는 문제

**😱 문제**
딸기 받기는 원래 30초였는데 너무 길어서 20초로 줄였습니다. 그런데 랭킹을 만들려고 기록을 확인해 보니, 30초일 때 낸 **58점**이 보통 난이도 기록으로 남아 있었습니다. 이대로면 20초로는 이기기 힘든 1등이 생깁니다.

**🔍 원인**
난이도 기능을 넣을 때 예전 기록을 전부 "보통"으로 처리했기 때문입니다. 규칙이 다른 기록이 섞여 버린 것입니다.

**✅ 해결**
기록을 지우기는 아까워서, 시작 시각과 끝난 시각의 차이를 계산해 **28초가 넘는 딸기 받기 기록은 랭킹에서만 빼도록** 했습니다. 시각을 둘 다 저장해 둔 덕분에 구분할 수 있었습니다.

**💡 배운 점:** 규칙을 바꿀 때는 예전 데이터가 어떻게 되는지도 같이 생각해야 한다.

### 7. 3000번 포트를 다른 프로젝트가 쓰고 있던 문제

**😱 문제**
다른 프로젝트 서버가 3000번 포트를 쓰고 있어서, 이 게임을 켜려면 그 서버를 꺼야 했습니다.

**🔍 원인**
포트 하나는 프로그램 하나만 쓸 수 있는데, 코드에 `const PORT = 3000;`이라고 딱 정해 놨기 때문입니다.

**✅ 해결**
`.env`에서 포트를 읽고, 없으면 3000번을 쓰게 바꿨습니다. 이제 코드를 안 고치고 `PORT=3001`만 적으면 두 서버를 같이 켤 수 있습니다.

```js
const PORT = Number(process.env.PORT || 3000);
```

**💡 배운 점:** 컴퓨터마다 달라질 수 있는 값은 코드에 직접 쓰지 말고 `.env`로 빼자.

### 8. 열심히 만든 진화 연출이 내 컴퓨터에서 안 나온 문제

**😱 문제**
알이 흔들리다가 번쩍하고 바뀌는 연출을 넣었는데, 제 컴퓨터에서는 흔들림 없이 결과만 바로 나왔습니다.

**🔍 원인**
코드 문제가 아니라 **윈도우의 "애니메이션 효과" 설정이 꺼져 있어서**였습니다. 이 설정을 끄면 브라우저가 웹사이트에 "움직임을 줄여 달라"(`prefers-reduced-motion`)고 알려 주고, 게임은 거기에 맞춰 연출을 생략하고 있었습니다.

**✅ 해결**
화면이 많이 움직이면 어지러운 사람을 위한 설정이라 코드는 그대로 뒀습니다. 연출을 보려면 `윈도우 설정 → 접근성 → 시각 효과 → 애니메이션 효과`를 켜면 됩니다.

**💡 배운 점:** 버그처럼 보여도 코드가 아니라 컴퓨터 설정이 원인일 수 있다.

## 💭 아쉬운 점

- **미니게임 점수 조작:** 점수를 브라우저가 서버로 보내는 방식이라 개발자 도구로 조작할 수 있습니다. 너무 빨리 끝난 게임이나 나올 수 없는 점수는 서버가 거절하지만 완벽하지는 않습니다.
- **비밀번호 변경과 찾기:** 아직 없어서 비밀번호를 잊어버리면 다시 로그인할 수 없습니다.
- **새 펫의 포즈:** 나중에 추가한 6종은 처음 만든 3종의 그림을 바탕으로 색과 장식을 바꿔서 자세가 같습니다.
