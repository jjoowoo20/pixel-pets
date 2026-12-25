
// =========================================
// 1. HTML 요소 가져오기
// =========================================

// 입양 화면 요소
const petList = document.getElementById("petList");
const petCount = document.getElementById("petCount");
const statusMessage = document.getElementById("statusMessage");

// 코인 및 출석 상자 요소
const coinCount = document.getElementById("coinCount");
const dailyRewardButton = document.getElementById("dailyRewardButton");
const dailyRewardTimer = document.getElementById("dailyRewardTimer");

// 화면 영역
const adoptionSection = document.getElementById("adoptionSection");
const myPetSection = document.getElementById("myPetSection");

// 메뉴 버튼
const adoptNav = document.getElementById("adoptNav");
const myPetNav = document.getElementById("myPetNav");
const dexNav = document.getElementById("dexNav");
const shopNav = document.getElementById("shopNav");
const shopSection = document.getElementById("shopSection");
const gameNav = document.getElementById("gameNav");
const gameSection = document.getElementById("gameSection");

// 도감 및 퀘스트 요소
const dexSection = document.getElementById("dexSection");
const dexList = document.getElementById("dexList");
const dexCount = document.getElementById("dexCount");
const questList = document.getElementById("questList");

// 내 펫 화면 요소
const myPetList = document.getElementById("myPetList");
const myPetCount = document.getElementById("myPetCount");

// 삭제 기능 요소
const deleteModeButton = document.getElementById("deleteModeButton");
const deleteToolbar = document.getElementById("deleteToolbar");
const selectedPetCount = document.getElementById("selectedPetCount");
const cancelDeleteButton = document.getElementById("cancelDeleteButton");
const deleteSelectedButton = document.getElementById("deleteSelectedButton");

// 삭제 모드 상태
let deleteMode = false;

// 삭제할 펫 ID 저장
let selectedPetIds = new Set();

// 출석 보상 카운트다운
let dailyRewardInterval = null;

// 놀아주기 버튼 기본 문구
const PLAY_LABEL = "💗 놀아주기 · 무료";


// =========================================
// 2. HTML 특수문자 처리
// =========================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// =========================================
// 2-1. 서버 요청
// =========================================

function showLoginScreen() {
    document.body.dataset.auth = "out";
}

// 로그인이 풀렸으면 로그인 화면으로 이동
async function apiFetch(url, options) {
    const response = await window.fetch(url, options);

    if (response.status === 401) {
        stopGame();
        showLoginScreen();
    }

    return response;
}


// =========================================
// 3. 코인 및 일일 출석 보상
// =========================================

// 화면의 코인 숫자 갱신
function updateCoinDisplay(coins) {
    if (!coinCount || coins === undefined || coins === null) {
        return;
    }

    coinCount.textContent =
        Number(coins).toLocaleString("ko-KR");
}


// 현재 코인 조회
async function loadCoins() {
    try {
        const response = await apiFetch("/api/users/coins");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "코인을 불러오지 못했습니다."
            );
        }

        updateCoinDisplay(result.coins);

    } catch (error) {
        console.error("코인 조회 오류:", error);

        if (coinCount) {
            coinCount.textContent = "조회 실패";
        }
    }
}


// 카운트다운 정지
function stopDailyRewardCountdown() {
    if (dailyRewardInterval !== null) {
        clearInterval(dailyRewardInterval);
        dailyRewardInterval = null;
    }
}


// 다음 출석 보상까지 남은 시간 표시
function startDailyRewardCountdown() {

    if (!dailyRewardTimer) return;

    // 기존 타이머가 있으면 정리
    stopDailyRewardCountdown();

    function updateTimer() {

        const now = new Date();

        // 다음 날 자정 계산
        const nextMidnight = new Date(now);
        nextMidnight.setHours(24, 0, 0, 0);

        // 남은 시간 계산
        const remaining = nextMidnight.getTime() - now.getTime();

        // 자정이 되면 출석 상태 다시 조회
        if (remaining <= 0) {

            stopDailyRewardCountdown();

            dailyRewardTimer.textContent =
                "새 보상을 확인하는 중...";

            loadDailyRewardStatus();
            return;
        }

        // 시, 분, 초 계산
        const hours = Math.floor(
            remaining / (1000 * 60 * 60)
        );

        const minutes = Math.floor(
            (remaining % (1000 * 60 * 60)) / (1000 * 60)
        );

        const seconds = Math.floor(
            (remaining % (1000 * 60)) / 1000
        );

        // 두 자리 숫자로 변환
        const formatTime = number =>
            String(number).padStart(2, "0");

        // 남은 시간 표시
        dailyRewardTimer.textContent =
            `⏰ 다음 보상까지 ${formatTime(hours)}:${formatTime(minutes)}:${formatTime(seconds)}`;
    }

    // 처음부터 바로 시간 표시
    updateTimer();

    // 1초마다 시간 갱신
    dailyRewardInterval = setInterval(updateTimer, 1000);
}


// 출석 상자 버튼 상태 변경
function updateDailyRewardButton(claimedToday) {

    if (!dailyRewardButton) return;

    if (claimedToday) {

        // 오늘 보상을 받은 상태
        dailyRewardButton.disabled = true;
        dailyRewardButton.textContent = "🎁 오늘 보상 받음";

        // 남은 시간 표시
        if (dailyRewardTimer) {
            dailyRewardTimer.classList.remove("hidden");
        }

        // 카운트다운 시작
        startDailyRewardCountdown();

    } else {

        // 아직 보상을 받지 않은 상태
        dailyRewardButton.disabled = false;
        dailyRewardButton.textContent = "🎁 출석 상자 열기";

        // 남은 시간 숨기기
        if (dailyRewardTimer) {
            dailyRewardTimer.classList.add("hidden");
            dailyRewardTimer.textContent = "";
        }

        // 기존 타이머 정지
        stopDailyRewardCountdown();
    }
}


// 오늘 출석 보상을 받았는지 확인
async function loadDailyRewardStatus() {

    if (!dailyRewardButton) return;

    try {
        const response = await apiFetch("/api/users/daily-reward");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "출석 상자를 확인하지 못했습니다."
            );
        }

        // 최신 코인 수 표시
        updateCoinDisplay(result.coins);

        // 오늘 보상 수령 여부에 따라 버튼 변경
        updateDailyRewardButton(Boolean(result.claimedToday));

    } catch (error) {
        console.error("출석 보상 상태 조회 오류:", error);

        dailyRewardButton.disabled = true;
        dailyRewardButton.textContent = "🎁 상태 확인 실패";

        if (dailyRewardTimer) {
            dailyRewardTimer.classList.add("hidden");
        }

        stopDailyRewardCountdown();
    }
}


// 출석 상자 클릭 이벤트
dailyRewardButton?.addEventListener("click", async () => {

    // 이미 비활성화된 버튼이면 종료
    if (dailyRewardButton.disabled) return;

    // 중복 클릭 방지
    dailyRewardButton.disabled = true;
    dailyRewardButton.textContent = "상자 여는 중...";

    try {
        const response = await apiFetch("/api/users/daily-reward", {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "출석 보상을 받지 못했습니다."
            );
        }

        // 지급된 최신 코인 수 반영
        updateCoinDisplay(result.coins);

        // 오늘 보상을 받은 상태로 변경
        updateDailyRewardButton(true);

        playSound("coin");
        showToast(
            `🎉 출석 보상으로 코인 ${
                Number(result.reward).toLocaleString("ko-KR")
            }개를 받았어요!`
        );

    } catch (error) {
        console.error("출석 보상 오류:", error);

        showToast(error.message || "출석 보상을 받지 못했습니다.", "error");

        // 실패하면 서버에서 상태 다시 조회
        await loadDailyRewardStatus();
    }
});


// =========================================
// 4. 화면 전환
// =========================================

function showSection(sectionName) {

    const screens = {
        adoption: [adoptionSection, adoptNav],
        myPet: [myPetSection, myPetNav],
        dex: [dexSection, dexNav],
        shop: [shopSection, shopNav],
        game: [gameSection, gameNav]
    };

    for (const [name, [section, nav]] of Object.entries(screens)) {
        section.classList.toggle("hidden", name !== sectionName);
        nav.classList.toggle("active", name === sectionName);
    }

    // 진행 중이던 미니게임 중단
    stopGame();

    if (sectionName === "game") {
        openGameScreen();
    }

    // 키우는 펫 수에 따라 입양 비용이 바뀜
    if (sectionName === "adoption") {
        loadPetSpecies();
    }

    if (sectionName === "myPet") {
        loadMyPets();
        loadQuests();
    }

    if (sectionName === "shop") {
        loadShop();
    }

    if (sectionName === "dex") {
        loadDex();
    }
}


// =========================================
// 4-1. 펫 도감
// =========================================

async function loadDex() {
    try {
        const response = await apiFetch("/api/pets/dex");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "도감을 불러오지 못했습니다.");
        }

        dexCount.textContent = result.discovered === result.total
            ? `🏆 ${result.total}종 모두 발견!`
            : `${result.discovered} / ${result.total}종 발견`;

        dexList.innerHTML = result.data.map(pet => `
            <article class="dex-card ${pet.discovered ? "" : "undiscovered"}">

                <div class="dex-image">
                    <img
                        src="${escapeHTML(pet.image_path || "")}"
                        alt="${pet.discovered ? escapeHTML(pet.species_name) : "아직 만나지 못한 친구"}"
                    >
                </div>

                <h3>${pet.discovered ? escapeHTML(pet.species_name) : "???"}</h3>

                <span class="dex-stage">
                    ${
                        Number(pet.growth_stage) === 0
                            ? "알"
                            : `성장 ${Number(pet.growth_stage)}단계`
                    }
                </span>

                <span class="dex-date">
                    ${
                        pet.discovered
                            ? new Date(pet.discovered_at).toLocaleDateString("ko-KR")
                            : "미발견"
                    }
                </span>

            </article>
        `).join("");

    } catch (error) {
        console.error("도감 조회 오류:", error);

        dexCount.textContent = "조회 실패";
        dexList.innerHTML = `
            <p class="loading-message">도감을 불러오지 못했어요.</p>
        `;
    }
}


// =========================================
// 4-2. 일일 퀘스트
// =========================================

async function loadQuests() {
    try {
        const response = await apiFetch("/api/quests");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "퀘스트를 불러오지 못했습니다.");
        }

        questList.innerHTML = result.data.map(quest => {
            const label = quest.claimed
                ? "✅ 받음"
                : `🪙 ${Number(quest.reward)} 받기`;

            return `
                <div class="quest-item">

                    <div class="quest-info">
                        <div class="status-label">
                            <span class="quest-title">${escapeHTML(quest.title)}</span>
                            <span>${Number(quest.progress)} / ${Number(quest.goal)}</span>
                        </div>

                        <div class="bar-background">
                            <div
                                class="quest-bar"
                                style="width: ${quest.progress / quest.goal * 100}%"
                            ></div>
                        </div>
                    </div>

                    <button
                        class="quest-claim-button"
                        type="button"
                        data-quest-id="${escapeHTML(quest.id)}"
                        ${quest.completed && !quest.claimed ? "" : "disabled"}
                    >
                        ${label}
                    </button>

                </div>
            `;
        }).join("");

    } catch (error) {
        console.error("퀘스트 조회 오류:", error);

        questList.innerHTML = `
            <p class="loading-message">퀘스트를 불러오지 못했어요.</p>
        `;
    }
}


// 퀘스트 보상 받기
questList.addEventListener("click", async event => {
    const button = event.target.closest(".quest-claim-button");

    if (!button || button.disabled) return;

    button.disabled = true;

    try {
        const response = await apiFetch(
            `/api/quests/${button.dataset.questId}/claim`,
            { method: "POST" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "보상을 받지 못했습니다.");
        }

        updateCoinDisplay(result.coins);
        playSound("coin");
        showToast(`🎉 ${result.message}`);

    } catch (error) {
        console.error("퀘스트 보상 오류:", error);

        showToast(error.message || "보상을 받지 못했습니다.", "error");
    }

    await loadQuests();
});


// =========================================
// 5. 입양 가능한 알 종류 조회
// =========================================

async function loadPetSpecies() {
    try {
        const response = await apiFetch("/api/pets/species");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("알 목록을 불러오지 못했습니다.");
        }

        // 성장 단계가 0인 알만 가져오기
        const eggs = result.data.filter(
            pet => Number(pet.growth_stage) === 0
        );

        petCount.textContent = `총 ${eggs.length}종`;

        const cost = Number(result.adoption_cost);
        const adoptLabel = cost > 0
            ? `만나기 · 🪙 ${cost} 코인`
            : "만나기 · 무료";

        if (eggs.length === 0) {
            petList.innerHTML = `
                <p class="loading-message">
                    아직 만날 수 있는 알이 없어요.
                </p>
            `;
            return;
        }

        // 알 카드 생성
        petList.innerHTML = eggs.map(egg => `
            <article class="pet-card">

                <div class="pet-image">
                    <img
                        src="${escapeHTML(egg.image_path || "")}"
                        alt="${escapeHTML(egg.species_name)}"
                    >

                    <span class="pet-stage">알</span>
                </div>

                <div class="pet-info">
                    <h3>${escapeHTML(egg.species_name)}</h3>

                    <p>
                        어떤 친구가 태어날까요?<br>
                        나만의 알을 입양해 보세요!
                    </p>
                </div>

                <button
                    class="pet-select-button"
                    type="button"
                    data-species-id="${Number(egg.species_id)}"
                    data-species-name="${escapeHTML(egg.species_name)}"
                    data-image="${escapeHTML(egg.image_path || "")}"
                >
                    ${adoptLabel}
                </button>

            </article>
        `).join("");

        statusMessage.textContent =
            "마음에 드는 알을 선택해 보세요!";

    } catch (error) {
        console.error("알 목록 조회 오류:", error);

        petCount.textContent = "불러오기 실패";

        petList.innerHTML = `
            <p class="loading-message">
                알을 불러오지 못했어요.<br>
                잠시 후 다시 시도해 주세요.
            </p>
        `;
    }
}


// =========================================
// 6. 내 펫 목록 조회
// =========================================

// 놀아주기 버튼의 남은 시간 갱신
function updatePlayCooldowns() {
    document.querySelectorAll(".play-button[data-ready-at]")
        .forEach(button => {
            const remaining = Math.ceil(
                (Number(button.dataset.readyAt) - Date.now()) / 1000
            );

            if (remaining <= 0) {
                delete button.dataset.readyAt;
                button.disabled = false;
                button.textContent = PLAY_LABEL;
                return;
            }

            const minutes = Math.floor(remaining / 60);
            const seconds = String(remaining % 60).padStart(2, "0");

            button.disabled = true;
            button.textContent = `💤 쉬는 중 · ${minutes}:${seconds}`;
        });
}

setInterval(updatePlayCooldowns, 1000);


// 다음 성장 조건 안내 생성
function createGrowthInfo(pet) {
    const next = pet.next_growth;

    if (!next) {
        return `<div class="growth-info">👑 최종 진화 완료!</div>`;
    }

    if (next.type === "hatch") {
        return `
            <div class="growth-info">
                🐣 부화까지 돌보기
                ${Number(next.care_count)} / ${Number(next.required_care_count)}
            </div>
        `;
    }

    const levelReady = Number(pet.level) >= Number(next.required_level);
    const affectionReady =
        Number(pet.affection) >= Number(next.required_affection);

    const conditions = [
        `${levelReady ? "✅" : "⬜"} LEVEL ${Number(next.required_level)}`
    ];

    if (Number(next.required_affection) > 0) {
        conditions.push(
            `${affectionReady ? "✅" : "⬜"} 친밀도 ${Number(next.required_affection)}%`
        );
    }

    return `
        <div class="growth-info">
            ✨ ${levelReady && affectionReady
                ? "한 번 더 돌보면 진화해요!"
                : "다음 진화 조건"}
            <div class="growth-conditions">
                ${conditions.map(text => `<span>${text}</span>`).join("")}
            </div>
        </div>
    `;
}


// 놀아주기 버튼 생성 (배고픔, 쿨타임 상태 반영)
function createPlayButton(pet) {
    const cooldown = Number(pet.play_cooldown);
    const tooHungry = Boolean(pet.too_hungry_to_play);

    const readyAt = !tooHungry && cooldown > 0
        ? `data-ready-at="${Date.now() + cooldown * 1000}"`
        : "";

    return `
        <button
            class="care-button play-button"
            data-pet-id="${Number(pet.pet_id)}"
            data-action="play"
            ${readyAt}
            ${tooHungry || cooldown > 0 ? "disabled" : ""}
        >
            ${tooHungry ? "🥺 배고파서 못 놀아요" : PLAY_LABEL}
        </button>
    `;
}


async function loadMyPets() {
    try {
        myPetCount.textContent = "불러오는 중...";

        const response = await apiFetch("/api/pets/my");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("내 펫 정보를 불러오지 못했습니다.");
        }

        myPetCount.textContent = `총 ${result.count}마리`;

        // 입양한 펫이 없는 경우
        if (result.data.length === 0) {

            selectedPetIds.clear();
            updateDeleteToolbar();

            myPetList.innerHTML = `
                <div class="empty-pet">
                    <h3>아직 친구가 없어요!</h3>

                    <p>
                        알 만나기에서 새로운 친구를 입양해 보세요.
                    </p>

                    <button
                        class="go-adopt-button"
                        id="goAdoptButton"
                    >
                        친구 만나러 가기
                    </button>
                </div>
            `;

            return;
        }

        // 펫 카드 생성
        myPetList.innerHTML = result.data.map(pet => `
            <article
                class="my-pet-card ${deleteMode ? "delete-mode" : ""}"
                data-pet-id="${Number(pet.pet_id)}"
                data-theme="${escapeHTML(pet.card_theme || "")}"
            >

                ${deleteMode ? `
                    <label class="pet-delete-select">
                        <input
                            type="checkbox"
                            class="pet-delete-checkbox"
                            data-pet-id="${Number(pet.pet_id)}"
                            ${selectedPetIds.has(Number(pet.pet_id)) ? "checked" : ""}
                        >

                        <span>선택</span>
                    </label>
                ` : ""}

                <!-- 펫 이미지와 성장 단계 -->
                <div class="my-pet-image">
                    <img
                        src="${escapeHTML(pet.image_path || "")}"
                        alt="${escapeHTML(pet.species_name)}"
                    >

                    <span class="pet-stage">
                        ${
                            Number(pet.growth_stage) === 0
                                ? "알"
                                : `성장 ${Number(pet.growth_stage)}단계`
                        }
                    </span>
                </div>

                <!-- 펫 정보 -->
                <div class="my-pet-info">

                    <h3>
                        ${escapeHTML(pet.pet_name)}
                        ${!deleteMode ? `
                            <button
                                class="rename-button"
                                type="button"
                                data-pet-id="${Number(pet.pet_id)}"
                                data-pet-name="${escapeHTML(pet.pet_name)}"
                                aria-label="${escapeHTML(pet.pet_name)} 이름 바꾸기"
                                title="이름 바꾸기"
                            >✏️</button>
                        ` : ""}
                    </h3>

                    <p class="species-name">
                        ${escapeHTML(pet.species_name)}
                    </p>

                    <!-- 레벨과 경험치 -->
                    <div class="level-info">
                        <span>LEVEL ${Number(pet.level)}</span>
                        <span>EXP ${Number(pet.exp) % Number(pet.exp_per_level)} / ${Number(pet.exp_per_level)}</span>
                    </div>

                    <div class="bar-background">
                        <div
                            class="exp-bar"
                            style="width: ${Number(pet.exp) % Number(pet.exp_per_level) / Number(pet.exp_per_level) * 100}%"
                        ></div>
                    </div>

                    <!-- 배고픔 상태 -->
                    <div class="status-bar">
                        <div class="status-label">
                            <span>배고픔</span>
                            <span>${Number(pet.hunger)}%</span>
                        </div>

                        <div class="bar-background">
                            <div
                                class="hunger-bar"
                                style="width: ${Number(pet.hunger)}%"
                            ></div>
                        </div>
                    </div>

                    <!-- 친밀도 상태 -->
                    <div class="status-bar">
                        <div class="status-label">
                            <span>친밀도</span>
                            <span>${Number(pet.affection)}%</span>
                        </div>

                        <div class="bar-background">
                            <div
                                class="affection-bar"
                                style="width: ${Number(pet.affection)}%"
                            ></div>
                        </div>
                    </div>

                    ${createGrowthInfo(pet)}

                    ${!deleteMode ? `
                        <!-- 돌보기 버튼 -->
                        <div class="care-buttons">

                            <button
                                class="care-button feed-button"
                                data-pet-id="${Number(pet.pet_id)}"
                                data-action="feed"
                            >
                                🍓 밥 주기 · 🪙 10 코인
                            </button>

                            ${createPlayButton(pet)}

                        </div>

                        <!-- 가방 -->
                        <button
                            class="history-button bag-button"
                            type="button"
                            data-pet-id="${Number(pet.pet_id)}"
                            data-pet-name="${escapeHTML(pet.pet_name)}"
                        >
                            🎒 가방
                        </button>

                        <!-- 활동 기록 -->
                        <div class="history-area">

                            <button
                                class="history-button"
                                type="button"
                                data-pet-id="${Number(pet.pet_id)}"
                            >
                                📖 활동 기록
                            </button>

                            <div
                                class="history-list hidden"
                                id="history-${Number(pet.pet_id)}"
                                data-loaded="false"
                            ></div>

                        </div>
                    ` : ""}

                </div>
            </article>
        `).join("");

        updatePlayCooldowns();
        updateDeleteToolbar();

    } catch (error) {
        console.error("내 펫 조회 오류:", error);

        myPetCount.textContent = "조회 실패";

        myPetList.innerHTML = `
            <p class="loading-message">
                내 친구들을 불러오지 못했어요.
            </p>
        `;
    }
}


// =========================================
// 7. 펫 활동 기록 조회 및 표시
// =========================================

async function togglePetHistory(petId, button) {
    const historyBox =
        document.getElementById(`history-${petId}`);

    if (!historyBox) return;

    // 열려 있으면 닫기
    if (!historyBox.classList.contains("hidden")) {
        historyBox.classList.add("hidden");
        button.textContent = "📖 활동 기록";
        return;
    }

    historyBox.classList.remove("hidden");
    button.textContent = "닫기";

    // 이미 조회한 기록이면 다시 요청하지 않음
    if (historyBox.dataset.loaded === "true") {
        return;
    }

    historyBox.innerHTML = `
        <p class="history-loading">
            활동 기록을 불러오는 중...
        </p>
    `;

    try {
        const response = await apiFetch(
            `/api/pets/${petId}/history`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("활동 기록을 불러오지 못했습니다.");
        }

        historyBox.dataset.loaded = "true";

        if (result.data.length === 0) {
            historyBox.innerHTML = `
                <p class="history-empty">
                    아직 활동 기록이 없어요.
                </p>
            `;
            return;
        }

        const actionNames = {
            feed: "🍓 밥 주기",
            play: "💗 놀아주기",
            hatch: "🐣 부화",
            evolve: "✨ 진화",
            snack: "🍰 간식 먹기",
            toy: "🧶 장난감"
        };

        historyBox.innerHTML = `
            <h4>🐾 활동 기록</h4>

            <div class="history-items">
                ${result.data.map(action => {

                    const actionName =
                        actionNames[action.action_type] || "활동";

                    const date = new Date(action.created_at);

                    const formattedDate =
                        date.toLocaleString("ko-KR", {
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit"
                        });

                    return `
                        <div class="history-item">

                            <div class="history-item-info">
                                <span class="history-action">
                                    ${actionName}
                                </span>

                                <span class="history-date">
                                    ${formattedDate}
                                </span>
                            </div>

                            <span class="history-exp">
                                ${
                                    Number(action.exp_gained) > 0
                                        ? `+${Number(action.exp_gained)} EXP`
                                        : ["snack", "toy"].includes(action.action_type)
                                            ? "아이템"
                                            : "성장 기록"
                                }
                            </span>

                        </div>
                    `;
                }).join("")}
            </div>
        `;

    } catch (error) {
        console.error("활동 기록 조회 오류:", error);

        historyBox.innerHTML = `
            <p class="history-error">
                활동 기록을 불러오지 못했어요.
                다시 버튼을 눌러 주세요.
            </p>
        `;

        historyBox.dataset.loaded = "false";
    }
}


// =========================================
// 8. 삭제 도구 상태 업데이트
// =========================================

function updateDeleteToolbar() {
    selectedPetCount.textContent =
        `${selectedPetIds.size}마리 선택됨`;

    deleteSelectedButton.disabled =
        selectedPetIds.size === 0;
}


// =========================================
// 9. 삭제 모드 시작
// =========================================

deleteModeButton.addEventListener("click", () => {
    deleteMode = true;
    selectedPetIds.clear();

    deleteModeButton.classList.add("hidden");
    deleteToolbar.classList.remove("hidden");

    loadMyPets();
});


// =========================================
// 10. 삭제 취소
// =========================================

cancelDeleteButton.addEventListener("click", () => {
    deleteMode = false;
    selectedPetIds.clear();

    deleteModeButton.classList.remove("hidden");
    deleteToolbar.classList.add("hidden");

    loadMyPets();
});


// =========================================
// 11. 삭제할 펫 선택
// =========================================

myPetList.addEventListener("change", event => {
    const checkbox =
        event.target.closest(".pet-delete-checkbox");

    if (!checkbox) return;

    const petId = Number(checkbox.dataset.petId);

    if (checkbox.checked) {
        selectedPetIds.add(petId);
    } else {
        selectedPetIds.delete(petId);
    }

    updateDeleteToolbar();
});


// =========================================
// 12. 선택한 펫 삭제
// =========================================

deleteSelectedButton.addEventListener("click", async () => {
    if (selectedPetIds.size === 0) {
        showToast("제거할 펫을 선택해 주세요.", "error");
        return;
    }

    const confirmed = await openDialog({
        title: `${selectedPetIds.size}마리를 정말 제거할까요?`,
        message: "제거한 펫은 복구할 수 없어요.",
        confirmText: "제거",
        cancelText: "취소",
        danger: true
    });

    if (!confirmed) return;

    try {
        deleteSelectedButton.disabled = true;
        deleteSelectedButton.textContent = "제거 중...";

        const petIds = [...selectedPetIds];

        for (const petId of petIds) {
            const response = await apiFetch(
                `/api/pets/${petId}`,
                { method: "DELETE" }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "펫 제거에 실패했습니다."
                );
            }
        }

        showToast(`${petIds.length}마리의 펫을 제거했습니다.`);

        deleteMode = false;
        selectedPetIds.clear();

        deleteModeButton.classList.remove("hidden");
        deleteToolbar.classList.add("hidden");

        await loadMyPets();
        loadQuests();

    } catch (error) {
        console.error("펫 제거 오류:", error);

        showToast(error.message || "펫 제거에 실패했습니다.", "error");

        await loadMyPets();

    } finally {
        deleteSelectedButton.textContent = "선택한 펫 제거";
        updateDeleteToolbar();
    }
});


// =========================================
// 13. 펫 돌보기
// 밥 주기 / 놀아주기
// =========================================

async function carePet(petId, actionType, button) {
    const card = button.closest(".my-pet-card");
    const careButtons = card.querySelectorAll(".care-button");
    const image = card.querySelector(".my-pet-image img");

    try {
        // 같은 펫의 중복 행동 요청 방지
        careButtons.forEach(careButton => {
            careButton.disabled = true;
        });

        // 이전 애니메이션 제거
        card.classList.remove("feeding", "playing");

        void card.offsetWidth;

        // 행동에 맞는 애니메이션 적용
        card.classList.add(
            actionType === "feed" ? "feeding" : "playing"
        );

        // 서버에 행동 요청
        const response = await apiFetch(
            `/api/pets/${petId}/action`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    action_type: actionType
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "행동에 실패했습니다."
            );
        }

        // 서버에서 받은 최신 코인 수 반영
        if (result.coins !== undefined) {
            updateCoinDisplay(result.coins);
        } else {
            await loadCoins();
        }

        // 퀘스트 진행도 갱신
        loadQuests();

        // 부화나 진화를 했다면 전용 연출 표시
        if (result.growth_event) {
            await showGrowth({
                type: result.growth_event,
                petName: result.data.pet_name,
                speciesName: result.data.species_name,
                oldImage: image.src,
                newImage: result.data.image_path
            });

            await loadMyPets();
            return;
        }

        playSound(actionType);

        // 행동 결과 메시지 표시
        const effect = document.createElement("span");

        effect.className = "care-effect";
        effect.textContent = result.message;

        image.parentElement.appendChild(effect);

        // 애니메이션 후 펫 정보 갱신
        setTimeout(() => {
            loadMyPets();
        }, 800);

    } catch (error) {
        console.error("펫 돌보기 오류:", error);

        showToast(error.message || "펫 돌보기에 실패했습니다.", "error");

        // 실패 후에도 최신 코인 확인
        await loadCoins();

        await loadMyPets();
    }
}


// =========================================
// 13-1. 펫 이름 바꾸기
// =========================================

async function renamePet(petId, currentName) {
    const petName = await askPetName("새 이름을 지어 주세요!", {
        value: currentName
    });

    if (petName === null || petName === currentName) return;

    try {
        const response = await apiFetch(`/api/pets/${petId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pet_name: petName })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        showToast(result.message);
        await loadMyPets();

    } catch (error) {
        console.error("이름 변경 오류:", error);

        showToast(error.message || "이름을 바꾸지 못했습니다.", "error");
    }
}


// =========================================
// 14. 내 펫 화면 버튼 처리
// =========================================

myPetList.addEventListener("click", event => {

    // 이름 바꾸기 버튼
    const renameButton = event.target.closest(".rename-button");

    if (renameButton) {
        renamePet(
            Number(renameButton.dataset.petId),
            renameButton.dataset.petName
        );
        return;
    }

    // 가방 버튼
    const bagButton = event.target.closest(".bag-button");

    if (bagButton) {
        openBag(
            Number(bagButton.dataset.petId),
            bagButton.dataset.petName,
            bagButton.closest(".my-pet-card").dataset.theme
        );
        return;
    }

    // 활동 기록 버튼
    const historyButton =
        event.target.closest(".history-button");

    if (historyButton) {
        const petId = Number(historyButton.dataset.petId);

        togglePetHistory(petId, historyButton);
        return;
    }

    // 돌보기 버튼
    const careButton =
        event.target.closest(".care-button");

    if (careButton) {
        const petId = Number(careButton.dataset.petId);
        const actionType = careButton.dataset.action;

        carePet(petId, actionType, careButton);
        return;
    }

    // 친구 만나러 가기 버튼
    if (event.target.id === "goAdoptButton") {
        showSection("adoption");
    }
});


// =========================================
// 15. 메뉴 화면 전환 이벤트
// =========================================

adoptNav.addEventListener("click", () => {
    showSection("adoption");
});

myPetNav.addEventListener("click", () => {
    showSection("myPet");
});

dexNav.addEventListener("click", () => {
    showSection("dex");
});

shopNav.addEventListener("click", () => {
    showSection("shop");
});

gameNav.addEventListener("click", () => {
    showSection("game");
});


// =========================================
// 16. 펫 입양
// =========================================

petList.addEventListener("click", async event => {
    const button =
        event.target.closest(".pet-select-button");

    if (!button) return;

    const speciesId = Number(button.dataset.speciesId);
    const speciesName = button.dataset.speciesName;

    const buttonLabel = button.textContent;

    const petName = await askPetName(
        `${speciesName}의 이름을 지어 주세요!`,
        { image: button.dataset.image, confirmText: "입양하기" }
    );

    if (petName === null) return;

    try {
        button.disabled = true;
        button.textContent = "입양 중...";

        const response = await apiFetch("/api/pets/adopt", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                species_id: speciesId,
                pet_name: petName
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "입양에 실패했습니다."
            );
        }

        updateCoinDisplay(result.coins);
        playSound("adopt");
        showToast(`🎉 ${result.message}`);

        showSection("myPet");

    } catch (error) {
        console.error("펫 입양 오류:", error);

        showToast(error.message || "펫 입양에 실패했습니다.", "error");

    } finally {
        button.disabled = false;
        button.textContent = buttonLabel;
    }
});


// =========================================
// 17. 처음 실행
// =========================================

// 로그인 확인 후 알 목록, 코인, 출석 보상 상태 조회
function startApp() {
    loadPetSpecies();
    loadCoins();
    loadDailyRewardStatus();
}
