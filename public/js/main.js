
// =========================================
// 1. HTML 요소 가져오기
// =========================================

// 입양 화면 관련 요소
const petList = document.getElementById("petList");
const petCount = document.getElementById("petCount");
const statusMessage = document.getElementById("statusMessage");

// 코인 표시 요소
const coinCount = document.getElementById("coinCount");

// 화면 영역
const adoptionSection = document.getElementById("adoptionSection");
const myPetSection = document.getElementById("myPetSection");

// 메뉴 버튼
const adoptNav = document.getElementById("adoptNav");
const myPetNav = document.getElementById("myPetNav");

// 내 펫 화면 요소
const myPetList = document.getElementById("myPetList");
const myPetCount = document.getElementById("myPetCount");

// 삭제 기능 관련 요소
const deleteModeButton = document.getElementById("deleteModeButton");
const deleteToolbar = document.getElementById("deleteToolbar");
const selectedPetCount = document.getElementById("selectedPetCount");
const cancelDeleteButton = document.getElementById("cancelDeleteButton");
const deleteSelectedButton = document.getElementById("deleteSelectedButton");

// 현재 삭제 모드인지 저장하는 변수
let deleteMode = false;

// 삭제할 펫 ID를 저장하는 Set
let selectedPetIds = new Set();


// =========================================
// 2. HTML 특수문자 처리 함수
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
// 3. 코인 조회 및 표시
// =========================================

// 서버에서 현재 코인을 불러오는 함수
async function loadCoins() {
    try {
        const response = await fetch("/api/users/coins");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("코인을 불러오지 못했습니다.");
        }

        updateCoinDisplay(result.coins);

    } catch (error) {
        console.error("코인 조회 오류:", error);

        if (coinCount) {
            coinCount.textContent = "조회 실패";
        }
    }
}

// 화면에 코인 수를 표시하는 함수
function updateCoinDisplay(coins) {
    if (!coinCount || coins === undefined) return;

    coinCount.textContent = Number(coins).toLocaleString("ko-KR");
}


// =========================================
// 4. 화면 전환 함수
// =========================================

function showSection(sectionName) {

    if (sectionName === "adoption") {

        adoptionSection.classList.remove("hidden");
        myPetSection.classList.add("hidden");

        adoptNav.classList.add("active");
        myPetNav.classList.remove("active");

    } else {

        adoptionSection.classList.add("hidden");
        myPetSection.classList.remove("hidden");

        adoptNav.classList.remove("active");
        myPetNav.classList.add("active");

        loadMyPets();
    }
}


// =========================================
// 5. 입양 가능한 알 종류 조회
// =========================================

async function loadPetSpecies() {
    try {
        const response = await fetch("/api/pets/species");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("알 목록을 불러오지 못했습니다.");
        }

        const eggs = result.data.filter(
            pet => Number(pet.growth_stage) === 0
        );

        petCount.textContent = `총 ${eggs.length}종`;

        if (eggs.length === 0) {
            petList.innerHTML = `
                <p class="loading-message">
                    아직 만날 수 있는 알이 없어요.
                </p>
            `;
            return;
        }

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
                >
                    만나기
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

async function loadMyPets() {
    try {
        myPetCount.textContent = "불러오는 중...";

        const response = await fetch("/api/pets/my");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("내 펫 정보를 불러오지 못했습니다.");
        }

        myPetCount.textContent = `총 ${result.count}마리`;

        if (result.data.length === 0) {

            selectedPetIds.clear();
            updateDeleteToolbar();

            myPetList.innerHTML = `
                <div class="empty-pet">
                    <h3>아직 친구가 없어요!</h3>
                    <p>알 만나기에서 새로운 친구를 입양해 보세요.</p>
                    <button class="go-adopt-button" id="goAdoptButton">
                        친구 만나러 가기
                    </button>
                </div>
            `;
            return;
        }

        myPetList.innerHTML = result.data.map(pet => `
            <article
                class="my-pet-card ${deleteMode ? "delete-mode" : ""}"
                data-pet-id="${Number(pet.pet_id)}"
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

                <div class="my-pet-image">
                    <img
                        src="${escapeHTML(pet.image_path || "")}"
                        alt="${escapeHTML(pet.species_name)}"
                    >

                    <span class="pet-stage">
                        ${Number(pet.growth_stage) === 0
                            ? "알"
                            : `성장 ${Number(pet.growth_stage)}단계`}
                    </span>
                </div>

                <div class="my-pet-info">
                    <h3>${escapeHTML(pet.pet_name)}</h3>

                    <p class="species-name">
                        ${escapeHTML(pet.species_name)}
                    </p>

                    <div class="level-info">
                        <span>LEVEL ${Number(pet.level)}</span>
                        <span>EXP ${Number(pet.exp)}</span>
                    </div>

                    <div class="status-bar">
                        <div class="status-label">
                            <span>배고픔</span>
                            <span>${Number(pet.hunger)}%</span>
                        </div>

                        <div class="bar-background">
                            <div class="hunger-bar"
                                 style="width: ${Number(pet.hunger)}%">
                            </div>
                        </div>
                    </div>

                    <div class="status-bar">
                        <div class="status-label">
                            <span>친밀도</span>
                            <span>${Number(pet.affection)}%</span>
                        </div>

                        <div class="bar-background">
                            <div class="affection-bar"
                                 style="width: ${Number(pet.affection)}%">
                            </div>
                        </div>
                    </div>

                    ${!deleteMode ? `
                        <div class="care-buttons">
                            <button
                                class="care-button feed-button"
                                data-pet-id="${Number(pet.pet_id)}"
                                data-action="feed"
                            >
                                🍓 밥 주기 · 🪙 10 코인
                            </button>

                            <button
                                class="care-button play-button"
                                data-pet-id="${Number(pet.pet_id)}"
                                data-action="play"
                            >
                                💗 놀아주기 · 무료
                            </button>
                        </div>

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

    const historyBox = document.getElementById(`history-${petId}`);

    if (!historyBox) return;

    if (!historyBox.classList.contains("hidden")) {
        historyBox.classList.add("hidden");
        button.textContent = "📖 활동 기록";
        return;
    }

    historyBox.classList.remove("hidden");
    button.textContent = "닫기";

    if (historyBox.dataset.loaded === "true") {
        return;
    }

    historyBox.innerHTML = `
        <p class="history-loading">
            활동 기록을 불러오는 중...
        </p>
    `;

    try {
        const response = await fetch(`/api/pets/${petId}/history`);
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
            evolve: "✨ 진화"
        };

        historyBox.innerHTML = `
            <h4>🐾 활동 기록</h4>

            <div class="history-items">
                ${result.data.map(action => {

                    const actionName =
                        actionNames[action.action_type] || "활동";

                    const date = new Date(action.created_at);

                    const formattedDate = date.toLocaleString("ko-KR", {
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
                                ${Number(action.exp_gained) > 0
                                    ? `+${Number(action.exp_gained)} EXP`
                                    : "성장 기록"}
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

    const checkbox = event.target.closest(".pet-delete-checkbox");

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
        alert("제거할 펫을 선택해 주세요.");
        return;
    }

    const confirmed = confirm(
        `선택한 ${selectedPetIds.size}마리를 정말 제거할까요?\n삭제한 펫은 복구할 수 없습니다.`
    );

    if (!confirmed) return;

    try {
        deleteSelectedButton.disabled = true;
        deleteSelectedButton.textContent = "제거 중...";

        const petIds = [...selectedPetIds];

        for (const petId of petIds) {

            const response = await fetch(`/api/pets/${petId}`, {
                method: "DELETE"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "펫 제거에 실패했습니다.");
            }
        }

        alert(`${petIds.length}마리의 펫을 제거했습니다.`);

        deleteMode = false;
        selectedPetIds.clear();

        deleteModeButton.classList.remove("hidden");
        deleteToolbar.classList.add("hidden");

        await loadMyPets();

    } catch (error) {
        console.error("펫 제거 오류:", error);

        alert(error.message || "펫 제거에 실패했습니다.");

        await loadMyPets();

    } finally {
        deleteSelectedButton.textContent = "선택한 펫 제거";

        updateDeleteToolbar();
    }
});


// =========================================
// 13. 펫 돌보기 (밥 주기 / 놀아주기)
// =========================================

async function carePet(petId, actionType, button) {

    const card = button.closest(".my-pet-card");
    const careButtons = card.querySelectorAll(".care-button");
    const image = card.querySelector(".my-pet-image img");

    try {

        careButtons.forEach(careButton => {
            careButton.disabled = true;
        });

        card.classList.remove("feeding", "playing");

        void card.offsetWidth;

        card.classList.add(
            actionType === "feed" ? "feeding" : "playing"
        );

        const response = await fetch(`/api/pets/${petId}/action`, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                action_type: actionType
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "행동에 실패했습니다.");
        }

        // 서버에서 받은 최신 코인 수로 화면 갱신
        if (result.coins !== undefined) {
            updateCoinDisplay(result.coins);
        } else {
            await loadCoins();
        }

        // 행동 결과 메시지 표시
        const effect = document.createElement("span");

        effect.className = "care-effect";
        effect.textContent = result.message;

        image.parentElement.appendChild(effect);

        // 애니메이션 후 최신 펫 정보 다시 불러오기
        setTimeout(() => {
            loadMyPets();
        }, 800);

    } catch (error) {

        console.error("펫 돌보기 오류:", error);

        alert(error.message || "펫 돌보기에 실패했습니다.");

        // 행동 실패 시에도 최신 코인 확인
        await loadCoins();

        await loadMyPets();
    }
}


// =========================================
// 14. 내 펫 화면 버튼 처리
// =========================================

myPetList.addEventListener("click", event => {

    const historyButton = event.target.closest(".history-button");

    if (historyButton) {

        const petId = Number(historyButton.dataset.petId);

        togglePetHistory(petId, historyButton);
        return;
    }

    const careButton = event.target.closest(".care-button");

    if (careButton) {

        const petId = Number(careButton.dataset.petId);
        const actionType = careButton.dataset.action;

        carePet(petId, actionType, careButton);
        return;
    }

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


// =========================================
// 16. 펫 입양
// =========================================

petList.addEventListener("click", async event => {

    const button = event.target.closest(".pet-select-button");

    if (!button) return;

    const speciesId = Number(button.dataset.speciesId);
    const speciesName = button.dataset.speciesName;

    const petName = prompt(`${speciesName}의 이름을 지어 주세요!`);

    if (petName === null) return;

    const trimmedName = petName.trim();

    if (trimmedName.length === 0) {
        alert("펫 이름을 입력해 주세요!");
        return;
    }

    if (trimmedName.length > 30) {
        alert("펫 이름은 30자 이내로 입력해 주세요.");
        return;
    }

    try {

        button.disabled = true;
        button.textContent = "입양 중...";

        const response = await fetch("/api/pets/adopt", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                species_id: speciesId,
                pet_name: trimmedName
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "입양에 실패했습니다.");
        }

        alert(
            `입양 성공!\n\n${result.data.species_name} ${result.data.pet_name}와(과)\n가족이 되었어요!`
        );

        showSection("myPet");

    } catch (error) {

        console.error("펫 입양 오류:", error);

        alert(error.message || "펫 입양에 실패했습니다.");

    } finally {

        button.disabled = false;
        button.textContent = "만나기";
    }
});


// =========================================
// 17. 처음 실행
// =========================================

// 웹사이트가 처음 실행되면 코인과 알 목록을 불러옴
loadCoins();
loadPetSpecies();
