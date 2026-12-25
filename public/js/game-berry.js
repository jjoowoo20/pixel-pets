// =========================================
// 미니게임 1: 떨어지는 딸기 받기
// =========================================

const gameCanvas = document.getElementById("gameCanvas");
const gameContext = gameCanvas.getContext("2d");

const PLAYER_SIZE = 72;
const ITEM_SIZE = 34;
const PLAYER_Y = gameCanvas.height - PLAYER_SIZE - 8;
const PLAYER_SPEED = 380;

const ITEM_TYPES = {
    strawberry: { icon: "🍓", score: 1, sound: "berry" },
    star: { icon: "🌟", score: 3, sound: "star" },
    pepper: { icon: "🌶️", score: -2, sound: "pepper" }
};

// 어려울수록 전부 빨리 떨어지고, 고추가 커지고 많아짐
const BERRY_LEVELS = {
    easy: {
        speed: 140, speedUp: 80, interval: 0.6,
        pepperChance: 0.12, pepperSize: 34
    },
    normal: {
        speed: 210, speedUp: 120, interval: 0.48,
        pepperChance: 0.22, pepperSize: 50
    },
    hard: {
        speed: 300, speedUp: 160, interval: 0.36,
        pepperChance: 0.32, pepperSize: 70
    }
};

const playerImage = new Image();
const pressedKeys = new Set();

// 진행 중인 딸기 게임 (없으면 null)
let berryGame = null;


// 가장 최근에 입양한 펫을 주인공으로 사용
async function loadGamePlayer() {
    let image = "/images/pudding.png";

    try {
        const response = await apiFetch("/api/pets/my");
        const result = await response.json();

        if (result.success && result.data.length > 0) {
            image = result.data[0].image_path || image;
        }
    } catch {
        // 불러오지 못하면 기본 펫 사용
    }

    playerImage.onload = () => {
        if (!berryGame) drawBerryGame();
    };
    playerImage.src = image;
}


function startBerryGame(difficulty, seconds, onScore, onTime, onFinish) {
    const now = performance.now();

    berryGame = {
        level: BERRY_LEVELS[difficulty],
        score: 0,
        playerX: gameCanvas.width / 2,
        items: [],
        nextItem: 0,
        duration: seconds * 1000,
        endsAt: now + seconds * 1000,
        lastFrame: now,
        frameId: requestAnimationFrame(updateBerryGame),
        onScore,
        onTime,
        onFinish
    };
}


function stopBerryGame() {
    if (!berryGame) return;

    cancelAnimationFrame(berryGame.frameId);
    berryGame = null;
    pressedKeys.clear();
    drawBerryGame();
}


function addItem(progress) {
    const { level } = berryGame;
    const random = Math.random();

    const type = random < level.pepperChance
        ? "pepper"
        : random < level.pepperChance + 0.1 ? "star" : "strawberry";

    const size = type === "pepper" ? level.pepperSize : ITEM_SIZE;

    berryGame.items.push({
        ...ITEM_TYPES[type],
        size,
        x: size / 2 + Math.random() * (gameCanvas.width - size),
        y: -size,
        // 시간이 지날수록 빨라짐
        speed: level.speed + progress * level.speedUp + Math.random() * 50
    });
}


function updateBerryGame(now) {
    // 화면이 끊겨도 실제 시간만큼 움직임 (최대 0.2초)
    const seconds = Math.min(
        0.2,
        Math.max(0, (now - berryGame.lastFrame) / 1000)
    );
    const remaining = berryGame.endsAt - now;

    berryGame.lastFrame = now;

    if (remaining <= 0) {
        const { score, onFinish } = berryGame;

        stopBerryGame();
        onFinish(score);
        return;
    }

    berryGame.onTime(remaining);

    // 키보드 이동
    let direction = 0;
    if (pressedKeys.has("ArrowLeft")) direction -= 1;
    if (pressedKeys.has("ArrowRight")) direction += 1;

    movePlayer(berryGame.playerX + direction * PLAYER_SPEED * seconds);

    // 새 아이템 생성
    const progress = 1 - remaining / berryGame.duration;

    berryGame.nextItem -= seconds;

    if (berryGame.nextItem <= 0) {
        addItem(progress);
        berryGame.nextItem = berryGame.level.interval * (1 - progress * 0.3);
    }

    // 아이템 이동과 충돌 확인
    berryGame.items = berryGame.items.filter(item => {
        const previousY = item.y;

        item.y += item.speed * seconds;

        // 빠르게 떨어져도 펫을 그냥 통과하지 않도록 지나온 구간까지 확인
        const caught =
            Math.abs(item.x - berryGame.playerX) <
                (PLAYER_SIZE + item.size) / 2 - 12 &&
            item.y > PLAYER_Y &&
            previousY < PLAYER_Y + PLAYER_SIZE;

        if (caught) {
            berryGame.score = Math.max(0, berryGame.score + item.score);
            berryGame.onScore(berryGame.score);
            playSound(item.sound);
        }

        return !caught && item.y < gameCanvas.height + item.size;
    });

    drawBerryGame();
    berryGame.frameId = requestAnimationFrame(updateBerryGame);
}


function drawBerryGame() {
    gameContext.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    gameContext.textAlign = "center";
    gameContext.textBaseline = "middle";

    for (const item of berryGame ? berryGame.items : []) {
        gameContext.font = `${item.size}px sans-serif`;
        gameContext.fillText(item.icon, item.x, item.y);
    }

    if (playerImage.complete && playerImage.naturalWidth > 0) {
        const playerX = berryGame ? berryGame.playerX : gameCanvas.width / 2;

        gameContext.imageSmoothingEnabled = false;
        gameContext.drawImage(
            playerImage,
            playerX - PLAYER_SIZE / 2,
            PLAYER_Y,
            PLAYER_SIZE,
            PLAYER_SIZE
        );
    }
}


// =========================================
// 조작: 마우스, 터치, 방향키
// =========================================

function movePlayer(x) {
    if (!berryGame) return;

    berryGame.playerX = Math.min(
        gameCanvas.width - PLAYER_SIZE / 2,
        Math.max(PLAYER_SIZE / 2, x)
    );
}

function followPointer(event) {
    const box = gameCanvas.getBoundingClientRect();

    movePlayer((event.clientX - box.left) / box.width * gameCanvas.width);
}

gameCanvas.addEventListener("pointerdown", followPointer);
gameCanvas.addEventListener("pointermove", followPointer);

window.addEventListener("keydown", event => {
    if (!berryGame || !["ArrowLeft", "ArrowRight"].includes(event.key)) {
        return;
    }

    event.preventDefault();
    pressedKeys.add(event.key);
});

window.addEventListener("keyup", event => pressedKeys.delete(event.key));
window.addEventListener("blur", () => pressedKeys.clear());
