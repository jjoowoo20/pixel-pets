// 1. HTML 요소 가져오기

// 입양 화면 관련 요소
const petList = document.getElementById("petList");
const petCount = document.getElementById("petCount");
const statusMessage = document.getElementById("statusMessage");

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
// Set은 중복된 값을 저장하지 않음
let selectedPetIds = new Set();


// 2. HTML 특수문자 처리 함수

// 문자열에 포함된 HTML 특수문자를 변환하여
// HTML 코드로 잘못 해석되는 것을 방지
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// 3. 화면 전환 함수

// 입양 화면과 내 펫 화면을 전환
function showSection(sectionName) {

    // 입양 화면으로 전환할 경우
    if (sectionName === "adoption") {

        // 입양 화면 표시
        adoptionSection.classList.remove("hidden");

        // 내 펫 화면 숨기기
        myPetSection.classList.add("hidden");

        // 입양 메뉴 활성화
        adoptNav.classList.add("active");
        myPetNav.classList.remove("active");

    } else {

        // 입양 화면 숨기기
        adoptionSection.classList.add("hidden");

        // 내 펫 화면 표시
        myPetSection.classList.remove("hidden");

        // 내 펫 메뉴 활성화
        adoptNav.classList.remove("active");
        myPetNav.classList.add("active");

        // 내 펫 데이터를 서버에서 불러옴
        loadMyPets();
    }
}


// 4. 입양 가능한 알 종류 조회


// 서버에서 펫 종류 데이터를 가져오는 비동기 함수
async function loadPetSpecies() {
    try {

        // 서버 API에 GET 요청을 보내 알 종류 조회
        const response = await fetch("/api/pets/species");

        // 서버 응답을 JSON 형식으로 변환
        const result = await response.json();

        // 요청 실패 또는 서버에서 실패 응답을 보낸 경우
        if (!response.ok || !result.success) {
            throw new Error("알 목록을 불러오지 못했습니다.");
        }

        // 전체 펫 종류 중 성장 단계가 0인 알만 필터링
        const eggs = result.data.filter(
            pet => Number(pet.growth_stage) === 0
        );

        // 화면에 입양 가능한 알의 개수 표시
        petCount.textContent = `총 ${eggs.length}종`;

        // 입양 가능한 알이 없을 경우
        if (eggs.length === 0) {
            petList.innerHTML = `
                <p class="loading-message">
                    아직 만날 수 있는 알이 없어요.
                </p>
            `;
            return;
        }

        // 알 데이터를 반복하여 HTML 카드 생성
        // map()으로 카드들을 만들고 join("")으로 하나의 문자열로 합침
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

        // 화면 아래 안내 메시지 표시
        statusMessage.textContent =
            "마음에 드는 알을 선택해 보세요!";

    } catch (error) {

        // 오류가 발생하면 콘솔에 출력
        console.error("알 목록 조회 오류:", error);

        // 조회 실패 표시
        petCount.textContent = "불러오기 실패";

        // 오류 안내 화면 출력
        petList.innerHTML = `
            <p class="loading-message">
                알을 불러오지 못했어요.<br>
                잠시 후 다시 시도해 주세요.
            </p>
        `;
    }
}



// 5. 내 펫 목록 조회

// 서버에서 내가 입양한 펫 목록을 불러오는 비동기 함수
async function loadMyPets() {
    try {

        // 데이터를 불러오는 중임을 표시
        myPetCount.textContent = "불러오는 중...";

        // 내 펫 조회 API에 GET 요청
        const response = await fetch("/api/pets/my");

        // 서버 응답을 JSON으로 변환
        const result = await response.json();

        // 요청 실패 확인
        if (!response.ok || !result.success) {
            throw new Error("내 펫 정보를 불러오지 못했습니다.");
        }

        // 전체 펫 수 표시
        myPetCount.textContent = `총 ${result.count}마리`;

        // 입양한 펫이 없을 경우
        if (result.data.length === 0) {

            // 선택된 펫 ID 초기화
            selectedPetIds.clear();

            // 삭제 도구 상태 갱신
            updateDeleteToolbar();

            // 입양 안내 화면 표시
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

        // 서버에서 받은 펫 데이터를 반복하여 카드 생성
        myPetList.innerHTML = result.data.map(pet => `
            <article
                class="my-pet-card ${deleteMode ? "delete-mode" : ""}"
                data-pet-id="${Number(pet.pet_id)}"
            >

                ${deleteMode ? `
                    <!-- 삭제 모드일 때 체크박스 표시 -->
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
                        ${Number(pet.growth_stage) === 0
                            ? "알"
                            : `성장 ${Number(pet.growth_stage)}단계`}
                    </span>
                </div>

                <!-- 펫 정보 -->
                <div class="my-pet-info">
                    <h3>${escapeHTML(pet.pet_name)}</h3>

                    <p class="species-name">
                        ${escapeHTML(pet.species_name)}
                    </p>

                    <!-- 레벨과 경험치 표시 -->
                    <div class="level-info">
                        <span>LEVEL ${Number(pet.level)}</span>
                        <span>EXP ${Number(pet.exp)}</span>
                    </div>

                    <!-- 배고픔 수치와 상태 바 -->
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

                    <!-- 친밀도 수치와 상태 바 -->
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
                        <!-- 삭제 모드가 아닐 때 돌보기 버튼 표시 -->
                        <div class="care-buttons">
                            <button
                                class="care-button feed-button"
                                data-pet-id="${Number(pet.pet_id)}"
                                data-action="feed"
                            >
                                🍓 밥 주기
                            </button>

                            <button
                                class="care-button play-button"
                                data-pet-id="${Number(pet.pet_id)}"
                                data-action="play"
                            >
                                💗 놀아주기
                            </button>
                        </div>

                        <!-- 활동 기록 조회 영역 -->
                        <div class="history-area">
                            <button
                                class="history-button"
                                type="button"
                                data-pet-id="${Number(pet.pet_id)}"
                            >
                                📖 활동 기록
                            </button>

                            <!-- 활동 기록이 표시될 영역 -->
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

        // 삭제 도구의 선택 수와 버튼 상태 갱신
        updateDeleteToolbar();

    } catch (error) {

        // 오류를 콘솔에 출력
        console.error("내 펫 조회 오류:", error);

        // 조회 실패 표시
        myPetCount.textContent = "조회 실패";

        // 오류 안내 메시지 출력
        myPetList.innerHTML = `
            <p class="loading-message">
                내 친구들을 불러오지 못했어요.
            </p>
        `;
    }
}


// 6. 펫 활동 기록 조회 및 표시

// 특정 펫의 활동 기록을 열거나 닫는 함수
async function togglePetHistory(petId, button) {

    // 해당 펫의 활동 기록 영역을 찾음
    const historyBox = document.getElementById(`history-${petId}`);

    // 기록 영역이 없으면 함수 종료
    if (!historyBox) return;

    // 이미 열려 있다면 닫기
    if (!historyBox.classList.contains("hidden")) {
        historyBox.classList.add("hidden");
        button.textContent = "📖 활동 기록";
        return;
    }

    // 기록 영역 열기
    historyBox.classList.remove("hidden");
    button.textContent = "닫기";

    // 이미 기록을 불러왔다면 다시 요청하지 않음
    if (historyBox.dataset.loaded === "true") {
        return;
    }

    // 로딩 메시지 표시
    historyBox.innerHTML = `
        <p class="history-loading">
            활동 기록을 불러오는 중...
        </p>
    `;

    try {

        // 해당 펫의 활동 기록 API 요청
        const response = await fetch(`/api/pets/${petId}/history`);

        // 서버 응답을 JSON으로 변환
        const result = await response.json();

        // 요청 실패 확인
        if (!response.ok || !result.success) {
            throw new Error("활동 기록을 불러오지 못했습니다.");
        }

        // 활동 기록을 불러왔음을 표시
        historyBox.dataset.loaded = "true";

        // 기록이 없을 경우
        if (result.data.length === 0) {
            historyBox.innerHTML = `
                <p class="history-empty">
                    아직 활동 기록이 없어요.
                </p>
            `;
            return;
        }

        // 행동 종류에 따른 한글 이름을 저장
        const actionNames = {
            feed: "🍓 밥 주기",
            play: "💗 놀아주기",
            hatch: "🐣 부화",
            evolve: "✨ 진화"
        };

        // 활동 기록을 화면에 표시
        historyBox.innerHTML = `
            <h4>🐾 활동 기록</h4>

            <div class="history-items">
                ${result.data.map(action => {

                    // 행동 종류를 한글 이름으로 변환
                    const actionName =
                        actionNames[action.action_type] || "활동";

                    // 기록된 날짜를 Date 객체로 변환
                    const date = new Date(action.created_at);

                    // 날짜와 시간을 한국어 형식으로 표시
                    const formattedDate = date.toLocaleString("ko-KR", {
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit"
                    });

                    // 행동 하나의 HTML을 반환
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

                            <!-- 획득 경험치 표시 -->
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

        // 오류를 콘솔에 출력
        console.error("활동 기록 조회 오류:", error);

        // 오류 메시지 표시
        historyBox.innerHTML = `
            <p class="history-error">
                활동 기록을 불러오지 못했어요.
                다시 버튼을 눌러 주세요.
            </p>
        `;

        // 실패했으므로 다음에 다시 요청할 수 있도록 초기화
        historyBox.dataset.loaded = "false";
    }
}


// 7. 삭제 도구 상태 업데이트

// 선택한 펫 수를 표시하고 삭제 버튼 상태 변경
function updateDeleteToolbar() {

    // 선택한 펫의 개수 표시
    selectedPetCount.textContent =
        `${selectedPetIds.size}마리 선택됨`;

    // 선택한 펫이 없으면 삭제 버튼 비활성화
    deleteSelectedButton.disabled =
        selectedPetIds.size === 0;
}


// 8. 삭제 모드 시작

// 삭제 모드 버튼 클릭 이벤트
deleteModeButton.addEventListener("click", () => {

    // 삭제 모드 활성화
    deleteMode = true;

    // 기존 선택 초기화
    selectedPetIds.clear();

    // 삭제 모드 버튼 숨기기
    deleteModeButton.classList.add("hidden");

    // 삭제 도구 표시
    deleteToolbar.classList.remove("hidden");

    // 삭제 모드가 적용된 펫 목록 다시 불러오기
    loadMyPets();
});


// 9. 삭제 취소

// 삭제 취소 버튼 클릭 이벤트
cancelDeleteButton.addEventListener("click", () => {

    // 삭제 모드 해제
    deleteMode = false;

    // 선택된 펫 ID 초기화
    selectedPetIds.clear();

    // 삭제 모드 버튼 다시 표시
    deleteModeButton.classList.remove("hidden");

    // 삭제 도구 숨기기
    deleteToolbar.classList.add("hidden");

    // 일반 펫 목록 다시 불러오기
    loadMyPets();
});


// 10. 삭제할 펫 선택

// 펫 목록에서 체크박스 변경 이벤트 처리
myPetList.addEventListener("change", event => {

    // 이벤트가 발생한 요소 중 체크박스를 찾음
    const checkbox = event.target.closest(".pet-delete-checkbox");

    // 체크박스가 아닌 경우 종료
    if (!checkbox) return;

    // 선택한 펫 ID를 숫자로 가져옴
    const petId = Number(checkbox.dataset.petId);

    // 체크되었으면 Set에 ID 추가
    if (checkbox.checked) {
        selectedPetIds.add(petId);

    // 체크 해제되었으면 Set에서 ID 제거
    } else {
        selectedPetIds.delete(petId);
    }

    // 선택 수와 삭제 버튼 상태 갱신
    updateDeleteToolbar();
});


// 11. 선택한 펫 삭제

// 선택한 펫들을 삭제하는 버튼 이벤트
deleteSelectedButton.addEventListener("click", async () => {

    // 선택된 펫이 없으면 안내 후 종료
    if (selectedPetIds.size === 0) {
        alert("제거할 펫을 선택해 주세요.");
        return;
    }

    // 삭제 전 사용자 확인
    const confirmed = confirm(
        `선택한 ${selectedPetIds.size}마리를 정말 제거할까요?\n삭제한 펫은 복구할 수 없습니다.`
    );

    // 취소를 누르면 삭제하지 않음
    if (!confirmed) return;

    try {

        // 삭제 버튼 비활성화
        deleteSelectedButton.disabled = true;

        // 삭제 진행 중 표시
        deleteSelectedButton.textContent = "제거 중...";

        // Set에 저장된 ID를 배열로 변환
        const petIds = [...selectedPetIds];

        // 선택된 펫 ID를 하나씩 반복
        for (const petId of petIds) {

            // DELETE 요청으로 서버에 펫 삭제 요청
            const response = await fetch(`/api/pets/${petId}`, {
                method: "DELETE"
            });

            // 서버 응답을 JSON으로 변환
            const result = await response.json();

            // 요청 실패 확인
            if (!response.ok || !result.success) {
                throw new Error(result.message || "펫 제거에 실패했습니다.");
            }
        }

        // 삭제 완료 메시지
        alert(`${petIds.length}마리의 펫을 제거했습니다.`);

        // 삭제 모드 종료
        deleteMode = false;

        // 선택 목록 초기화
        selectedPetIds.clear();

        // 삭제 모드 버튼 다시 표시
        deleteModeButton.classList.remove("hidden");

        // 삭제 도구 숨기기
        deleteToolbar.classList.add("hidden");

        // 최신 펫 목록 다시 불러오기
        await loadMyPets();

    } catch (error) {

        // 삭제 오류 출력
        console.error("펫 제거 오류:", error);

        // 오류 메시지 표시
        alert(error.message || "펫 제거에 실패했습니다.");

        // 최신 펫 목록 다시 조회
        await loadMyPets();

    } finally {

        // 삭제 버튼 글자 원래대로
        deleteSelectedButton.textContent = "선택한 펫 제거";

        // 삭제 도구 상태 업데이트
        updateDeleteToolbar();
    }
});


// 12. 펫 돌보기 (밥 주기 / 놀아주기)

// 펫에게 밥을 주거나 놀아주는 비동기 함수
async function carePet(petId, actionType, button) {

    // 해당 펫 카드 요소 찾기
    const card = button.closest(".my-pet-card");

    // 펫 카드 안의 돌보기 버튼들
    const careButtons = card.querySelectorAll(".care-button");

    // 펫 이미지 요소
    const image = card.querySelector(".my-pet-image img");

    try {

        // 같은 펫의 중복 행동 요청 방지
        careButtons.forEach(careButton => {
            careButton.disabled = true;
        });

        // 이전 애니메이션 클래스 제거
        card.classList.remove("feeding", "playing");

        // 애니메이션을 다시 실행하기 위한 처리
        void card.offsetWidth;

        // 행동 종류에 맞는 애니메이션 적용
        card.classList.add(
            actionType === "feed" ? "feeding" : "playing"
        );

        // 서버에 펫 행동 요청
        const response = await fetch(`/api/pets/${petId}/action`, {
            method: "POST",

            // JSON 형식으로 요청한다는 헤더
            headers: {
                "Content-Type": "application/json"
            },

            // 행동 종류를 JSON으로 전달
            body: JSON.stringify({
                action_type: actionType
            })
        });

        // 서버 응답을 JSON으로 변환
        const result = await response.json();

        // 요청 실패 확인
        if (!response.ok || !result.success) {
            throw new Error(result.message || "행동에 실패했습니다.");
        }

        // 행동 결과를 표시할 요소 생성
        const effect = document.createElement("span");

        // CSS 효과 클래스 추가
        effect.className = "care-effect";

        // 서버에서 전달받은 행동 결과 메시지
        effect.textContent = result.message;

        // 펫 이미지 영역에 효과 메시지 추가
        image.parentElement.appendChild(effect);

        // 애니메이션이 보인 뒤 최신 펫 정보 갱신
        setTimeout(() => {
            loadMyPets();
        }, 800);

    } catch (error) {

        // 오류 출력
        console.error("펫 돌보기 오류:", error);

        // 오류 메시지 표시
        alert(error.message || "펫 돌보기에 실패했습니다.");

        // 최신 정보 다시 불러오기
        await loadMyPets();
    }
}


// 13. 내 펫 화면 버튼 처리

// 내 펫 목록에서 발생한 클릭 이벤트 처리
myPetList.addEventListener("click", event => {

    // 활동 기록 버튼인지 확인
    const historyButton = event.target.closest(".history-button");

    // 활동 기록 버튼을 눌렀다면
    if (historyButton) {

        // 해당 펫 ID 가져오기
        const petId = Number(historyButton.dataset.petId);

        // 활동 기록 열기 또는 닫기
        togglePetHistory(petId, historyButton);
        return;
    }

    // 돌보기 버튼인지 확인
    const careButton = event.target.closest(".care-button");

    // 돌보기 버튼을 눌렀다면
    if (careButton) {

        // 펫 ID 가져오기
        const petId = Number(careButton.dataset.petId);

        // 행동 종류 가져오기 (feed 또는 play)
        const actionType = careButton.dataset.action;

        // 펫 돌보기 함수 실행
        carePet(petId, actionType, careButton);
        return;
    }

    // 친구 만나러 가기 버튼 클릭
    if (event.target.id === "goAdoptButton") {

        // 입양 화면으로 전환
        showSection("adoption");
    }
});


// 14. 메뉴 화면 전환 이벤트

// 알 만나기 메뉴 클릭
adoptNav.addEventListener("click", () => {
    showSection("adoption");
});

// 내 펫 메뉴 클릭
myPetNav.addEventListener("click", () => {
    showSection("myPet");
});


// 15. 펫 입양

// 알 목록에서 입양 버튼 클릭 이벤트 처리
petList.addEventListener("click", async event => {

    // 입양 버튼 찾기
    const button = event.target.closest(".pet-select-button");

    // 입양 버튼이 아닌 경우 종료
    if (!button) return;

    // 버튼에 저장된 펫 종류 ID 가져오기
    const speciesId = Number(button.dataset.speciesId);

    // 펫 종류 이름 가져오기
    const speciesName = button.dataset.speciesName;

    // 사용자에게 펫 이름 입력받기
    const petName = prompt(`${speciesName}의 이름을 지어 주세요!`);

    // 입력을 취소하면 입양 취소
    if (petName === null) return;

    // 입력한 이름의 공백 제거
    const trimmedName = petName.trim();

    // 이름이 비어 있는 경우
    if (trimmedName.length === 0) {
        alert("펫 이름을 입력해 주세요!");
        return;
    }

    // 이름이 30자를 초과한 경우
    if (trimmedName.length > 30) {
        alert("펫 이름은 30자 이내로 입력해 주세요.");
        return;
    }

    try {

        // 입양 버튼 비활성화
        button.disabled = true;

        // 입양 진행 중 표시
        button.textContent = "입양 중...";

        // 서버에 입양 요청
        const response = await fetch("/api/pets/adopt", {
            method: "POST",

            // JSON 데이터 전송
            headers: {
                "Content-Type": "application/json"
            },

            // 펫 종류 ID와 이름을 서버로 전달
            body: JSON.stringify({
                species_id: speciesId,
                pet_name: trimmedName
            })
        });

        // 서버 응답을 JSON으로 변환
        const result = await response.json();

        // 요청 실패 확인
        if (!response.ok || !result.success) {
            throw new Error(result.message || "입양에 실패했습니다.");
        }

        // 입양 성공 메시지
        alert(
            `입양 성공!\n\n${result.data.species_name} ${result.data.pet_name}와(과)\n가족이 되었어요!`
        );

        // 입양 후 내 펫 화면으로 이동
        showSection("myPet");

    } catch (error) {

        // 오류 출력
        console.error("펫 입양 오류:", error);

        // 오류 메시지 표시
        alert(error.message || "펫 입양에 실패했습니다.");

    } finally {

        // 버튼 다시 활성화
        button.disabled = false;

        // 버튼 글자 원래대로
        button.textContent = "만나기";
    }
});


// 16. 처음 실행

// 웹사이트가 처음 실행되면 알 목록을 불러옴
loadPetSpecies();