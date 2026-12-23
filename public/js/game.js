// =========================================
// 미니게임: 떨어지는 딸기 받기
// =========================================

const gameCanvas = document.getElementById("gameCanvas");
const gameContext = gameCanvas.getContext("2d");
const gameStartButton = document.getElementById("gameStartButton");
const gameScore = document.getElementById("gameScore");
const gameTime = document.getElementById("gameTime");
const gameInfo = document.getElementById("gameInfo");

const PLAYER_SIZE = 72;
const ITEM_SIZE = 34;
const PLAYER_Y = gameCanvas.height - PLAYER_SIZE - 8;
const PLAYER_SPEED = 380;

const ITEM_TYPES = {
    strawberry: { icon: "🍓", score: 1 },
    star: { icon: "🌟", score: 3 },
    pepper: { icon: "🌶️", score: -2 }
};

const playerImage = new Image();
const pressedKeys = new Set();

// 진행 중인 게임 (없으면 null)
let game = null;
let gameSeconds = 30;


// 게임 정보와 오늘 받은 코인 조회
async function loadGameInfo() {
    try {
        const response = await apiFetch("/api/minigame");
        const result = await response.json();

        if (!response.ok || !result.success) throw new Error();

        gameSeconds = result.seconds;

        if (!game) gameTime.textContent = gameSeconds;

        gameInfo.textContent =
            `오늘 받은 코인 ${result.earnedToday} / ${result.dailyLimit} · 최고 점수 ${result.bestScore}점`;

    } catch {
        gameInfo.textContent = "게임 정보를 불러오지 못했어요.";
    }
}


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
        if (!game) drawGame();
    };
    playerImage.src = image;
}


function openGameScreen() {
    loadGameInfo();
    loadGamePlayer();
    drawGame();
}


// 다른 화면으로 나가면 보상 없이 중단
function stopGame() {
    if (!game) return;

    cancelAnimationFrame(game.frameId);
    game = null;
    pressedKeys.clear();
    gameStartButton.disabled = false;
    gameStartButton.textContent = "게임 시작";
}


gameStartButton.addEventListener("click", async () => {
    if (game) return;

    gameStartButton.disabled = true;
    gameStartButton.textContent = "게임 중...";

    try {
        const response = await apiFetch("/api/minigame/start", {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        // 응답을 기다리는 동안 다른 화면으로 나간 경우
        if (gameCanvas.offsetParent === null) {
            gameStartButton.disabled = false;
            gameStartButton.textContent = "게임 시작";
            return;
        }

        const now = performance.now();

        game = {
            id: result.gameId,
            score: 0,
            playerX: gameCanvas.width / 2,
            items: [],
            nextItem: 0,
            endsAt: now + gameSeconds * 1000,
            lastFrame: now,
            frameId: 0
        };

        gameScore.textContent = 0;
        game.frameId = requestAnimationFrame(updateGame);

    } catch (error) {
        showToast(error.message || "게임을 시작하지 못했어요.", "error");
        gameStartButton.disabled = false;
        gameStartButton.textContent = "게임 시작";
    }
});


function addItem(progress) {
    const random = Math.random();

    const type = random < 0.72
        ? "strawberry"
        : random < 0.82 ? "star" : "pepper";

    game.items.push({
        ...ITEM_TYPES[type],
        x: ITEM_SIZE / 2 + Math.random() * (gameCanvas.width - ITEM_SIZE),
        y: -ITEM_SIZE,
        // 시간이 지날수록 빨라짐
        speed: 150 + progress * 130 + Math.random() * 50
    });
}


function updateGame(now) {
    // 화면이 끊겨도 실제 시간만큼 움직임 (한 번에 펫을 통과하지 않도록 0.2초까지만)
    const seconds = Math.min(0.2, Math.max(0, (now - game.lastFrame) / 1000));
    const remaining = game.endsAt - now;

    game.lastFrame = now;

    if (remaining <= 0) {
        finishGame();
        return;
    }

    gameTime.textContent = Math.ceil(remaining / 1000);

    // 키보드 이동
    let direction = 0;
    if (pressedKeys.has("ArrowLeft")) direction -= 1;
    if (pressedKeys.has("ArrowRight")) direction += 1;

    movePlayer(game.playerX + direction * PLAYER_SPEED * seconds);

    // 새 아이템 생성
    const progress = 1 - remaining / (gameSeconds * 1000);

    game.nextItem -= seconds;

    if (game.nextItem <= 0) {
        addItem(progress);
        game.nextItem = 0.6 - progress * 0.25;
    }

    // 아이템 이동과 충돌 확인
    game.items = game.items.filter(item => {
        item.y += item.speed * seconds;

        const caught =
            Math.abs(item.x - game.playerX) < (PLAYER_SIZE + ITEM_SIZE) / 2 - 10 &&
            item.y > PLAYER_Y &&
            item.y < PLAYER_Y + PLAYER_SIZE;

        if (caught) {
            game.score = Math.max(0, game.score + item.score);
            gameScore.textContent = game.score;
        }

        return !caught && item.y < gameCanvas.height + ITEM_SIZE;
    });

    drawGame();
    game.frameId = requestAnimationFrame(updateGame);
}


function drawGame() {
    gameContext.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    gameContext.font = `${ITEM_SIZE}px sans-serif`;
    gameContext.textAlign = "center";
    gameContext.textBaseline = "middle";

    for (const item of game ? game.items : []) {
        gameContext.fillText(item.icon, item.x, item.y);
    }

    if (playerImage.complete && playerImage.naturalWidth > 0) {
        const playerX = game ? game.playerX : gameCanvas.width / 2;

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


async function finishGame() {
    const { id, score } = game;

    stopGame();
    gameTime.textContent = 0;
    drawGame();

    // 결과를 저장하는 동안 다시 시작하지 못하게 함
    gameStartButton.disabled = true;

    try {
        const response = await apiFetch(`/api/minigame/${id}/finish`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ score })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        updateCoinDisplay(result.coins);
        loadGameInfo();

        let message = `코인 ${result.reward}개를 받았어요!`;

        if (result.reward === 0) {
            message = score > 0
                ? "오늘 받을 수 있는 코인을 모두 받았어요. 내일 또 만나요!"
                : "아쉬워요! 다음엔 딸기를 꼭 받아 봐요.";
        }

        await openDialog({
            title: `🍓 ${score}점!`,
            message,
            image: playerImage.src
        });

    } catch (error) {
        showToast(error.message || "게임 결과를 저장하지 못했어요.", "error");

    } finally {
        gameStartButton.disabled = false;
    }
}


// =========================================
// 조작: 마우스, 터치, 방향키
// =========================================

function movePlayer(x) {
    if (!game) return;

    game.playerX = Math.min(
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
    if (!game || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;

    event.preventDefault();
    pressedKeys.add(event.key);
});

window.addEventListener("keyup", event => pressedKeys.delete(event.key));
window.addEventListener("blur", () => pressedKeys.clear());
