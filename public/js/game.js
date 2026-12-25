// =========================================
// 미니게임 공통: 게임과 난이도 선택, 시작, 보상
// =========================================

const gameTabs = document.getElementById("gameTabs");
const gameLevels = document.getElementById("gameLevels");
const gameTitle = document.getElementById("gameTitle");
const gameStartButton = document.getElementById("gameStartButton");
const gameScoreLabel = document.getElementById("gameScoreLabel");
const gameScore = document.getElementById("gameScore");
const gameTime = document.getElementById("gameTime");
const gameStatusBar = document.getElementById("gameStatusBar");
const gameHelp = document.getElementById("gameHelp");
const gameInfo = document.getElementById("gameInfo");
const rankingLabel = document.getElementById("rankingLabel");
const rankingList = document.getElementById("rankingList");

const GAME_NAMES = { berry: "딸기 받기", memory: "카드 짝 맞추기" };
const LEVEL_NAMES = { easy: "쉬움", normal: "보통", hard: "어려움" };

let selectedGame = "berry";
let selectedLevel = "normal";

// 서버에서 받은 게임 규칙과 기록
let gameStatus = null;

// 시작 버튼을 누른 순간부터 결과 저장까지의 게임 (없으면 null)
let currentRound = null;


// =========================================
// 1. 화면 표시
// =========================================

function updateGameScreen() {
    const isBerry = selectedGame === "berry";
    const playing = currentRound !== null;

    gameTitle.textContent = GAME_NAMES[selectedGame];
    gameScoreLabel.textContent = isBerry ? "점수" : "맞힌 짝";

    gameCanvas.classList.toggle("hidden", !isBerry);
    memoryBoard.classList.toggle("hidden", isBerry);

    for (const button of gameTabs.children) {
        const selected = button.dataset.game === selectedGame;

        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", selected);
        button.disabled = playing;
    }

    for (const button of gameLevels.children) {
        const selected = button.dataset.level === selectedLevel;

        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", selected);
        button.disabled = playing;
    }

    gameStartButton.disabled = playing || !gameStatus;
    gameStartButton.textContent = playing ? "게임 중..." : "게임 시작";

    if (!gameStatus) return;

    const level = gameStatus.games[selectedGame][selectedLevel];

    if (isBerry) {
        gameHelp.innerHTML = `
            마우스, 터치, 방향키로 움직여요.<br>
            🍓 +1점 · 🌟 +3점 · 🌶️ -2점<br>
            1점에 ${level.coinsPerPoint}코인 (한 판에 최대 ${level.maxCoins}코인)
        `;
    } else {
        gameHelp.innerHTML = `
            처음에 보여 주는 카드를 기억했다가 같은 그림끼리 뒤집어요.<br>
            ${level.maxScore}쌍을 모두 맞히면 ${level.maxCoins}코인,
            시간이 끝나면 맞힌 만큼 조금 받아요.
        `;
    }

    const best = gameStatus.bestScores.find(item =>
        item.game_type === selectedGame && item.difficulty === selectedLevel
    );

    const bestText = best
        ? `${best.best}${isBerry ? "점" : `/${level.maxScore}쌍`}`
        : "없음";

    gameInfo.textContent =
        `오늘 받은 코인 ${gameStatus.earnedToday} / ${gameStatus.dailyLimit} · ${LEVEL_NAMES[selectedLevel]} 최고 기록 ${bestText}`;
}


// 선택한 게임을 시작 전 상태로 되돌리기
function resetGameBoard() {
    gameScore.textContent = 0;

    if (gameStatus) {
        gameTime.textContent =
            gameStatus.games[selectedGame][selectedLevel].seconds;
    }

    memoryBoard.replaceChildren(
        createElement("p", "memory-empty", "🃏 게임 시작을 눌러 주세요!")
    );

    drawBerryGame();
    updateGameScreen();
}


// 게임 규칙, 기록, 오늘 받은 코인 조회
async function loadGameInfo() {
    try {
        const response = await apiFetch("/api/minigame");
        const result = await response.json();

        if (!response.ok || !result.success) throw new Error();

        gameStatus = result;
        updateGameScreen();

    } catch {
        gameInfo.textContent = "게임 정보를 불러오지 못했어요.";
    }
}


// 선택한 게임과 난이도의 랭킹 조회
async function loadRanking() {
    const game = selectedGame;
    const level = selectedLevel;

    rankingLabel.textContent = `${GAME_NAMES[game]} · ${LEVEL_NAMES[level]}`;

    let rows;

    try {
        const response = await apiFetch(
            `/api/minigame/ranking?game_type=${game}&difficulty=${level}`
        );
        const result = await response.json();

        if (!response.ok || !result.success) throw new Error();

        rows = result.data.map(createRankingRow);

        if (rows.length === 0) {
            rows = [createElement(
                "li", "ranking-empty", "아직 기록이 없어요. 첫 1등이 되어 보세요!"
            )];
        }

    } catch {
        rows = [createElement(
            "li", "ranking-empty", "랭킹을 불러오지 못했어요."
        )];
    }

    // 기다리는 동안 다른 게임이나 난이도를 골랐다면 무시
    if (game !== selectedGame || level !== selectedLevel) return;

    rankingList.replaceChildren(...rows);
}


function createRankingRow(record) {
    const medals = { 1: "🥇", 2: "🥈", 3: "🥉" };
    const row = createElement(
        "li", `ranking-row ${record.isMe ? "me" : ""}`
    );

    const score = selectedGame === "berry"
        ? `${record.score}점`
        : record.seconds === null
            ? `${record.score}쌍`
            : `${record.score}쌍 · ${record.seconds}초`;

    row.append(
        createElement(
            "span", "ranking-rank", medals[record.rank] || `${record.rank}위`
        ),
        createElement(
            "span", "ranking-name",
            record.isMe ? `${record.nickname} (나)` : record.nickname
        ),
        createElement("strong", "", score)
    );

    return row;
}


async function openGameScreen() {
    loadGamePlayer();
    loadRanking();
    resetGameBoard();
    await loadGameInfo();

    if (!currentRound) resetGameBoard();
}


// 다른 화면으로 나가면 보상 없이 중단
function stopGame() {
    stopBerryGame();
    stopMemoryGame();

    if (!currentRound) return;

    currentRound = null;
    updateGameScreen();
}


// =========================================
// 2. 게임과 난이도 선택
// =========================================

gameTabs.addEventListener("click", event => {
    const button = event.target.closest("[data-game]");

    if (!button || currentRound) return;

    selectedGame = button.dataset.game;
    resetGameBoard();
    loadRanking();
});

gameLevels.addEventListener("click", event => {
    const button = event.target.closest("[data-level]");

    if (!button || currentRound) return;

    selectedLevel = button.dataset.level;
    resetGameBoard();
    loadRanking();
});


// =========================================
// 3. 게임 시작
// =========================================

gameStartButton.addEventListener("click", async () => {
    if (currentRound || !gameStatus) return;

    const round = { game: selectedGame, level: selectedLevel };
    const rule = gameStatus.games[round.game][round.level];

    resetGameBoard();
    currentRound = round;
    updateGameScreen();

    // 작은 화면에서도 게임판이 다 보이게 이동
    gameStatusBar.scrollIntoView({ block: "start" });

    const showScore = score => {
        gameScore.textContent = score;
    };
    const showTime = remaining => {
        gameTime.textContent = Math.ceil(remaining / 1000);
    };
    const finish = score => finishRound(round, score);

    try {
        const pictures = round.game === "memory"
            ? await loadMemoryPictures(rule.maxScore)
            : null;

        const response = await apiFetch("/api/minigame/start", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                game_type: round.game,
                difficulty: round.level
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        // 응답을 기다리는 동안 다른 화면으로 나간 경우
        if (currentRound !== round) return;

        round.id = result.gameId;

        if (round.game === "berry") {
            startBerryGame(
                round.level, rule.seconds, showScore, showTime, finish
            );
        } else {
            startMemoryGame(
                round.level, rule.seconds, pictures,
                showScore, showTime, finish
            );
        }

    } catch (error) {
        if (currentRound !== round) return;

        currentRound = null;
        updateGameScreen();
        showToast(error.message || "게임을 시작하지 못했어요.", "error");
    }
});


// =========================================
// 4. 결과 저장과 보상
// =========================================

async function finishRound(round, score) {
    const isBerry = round.game === "berry";

    try {
        const response = await apiFetch(
            `/api/minigame/${round.id}/finish`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ score })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        updateCoinDisplay(result.coins);
        loadGameInfo();
        loadRanking();

        // 마지막 카드 소리와 겹치지 않게 조금 뒤에 재생
        playSound("finish", 0.3);

        let message = `코인 ${result.reward}개를 받았어요!`;

        if (result.limitReached) {
            message += " 오늘 받을 수 있는 코인을 모두 받았어요. 내일 또 만나요!";
        } else if (result.reward === 0) {
            message = "아쉬워요! 다음엔 더 잘할 수 있어요.";
        }

        await openDialog({
            title: isBerry ? `🍓 ${score}점!` : `🃏 ${score}쌍 성공!`,
            message: `${LEVEL_NAMES[round.level]} · ${message}`,
            image: isBerry ? playerImage.src : ""
        });

    } catch (error) {
        showToast(error.message || "게임 결과를 저장하지 못했어요.", "error");
    }

    if (currentRound === round) {
        currentRound = null;
        resetGameBoard();
    }
}
