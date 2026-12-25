// =========================================
// 미니게임 2: 펫 카드 짝 맞추기
// =========================================

const memoryBoard = document.getElementById("memoryBoard");

// 시작할 때 카드를 보여 주는 시간과 틀렸을 때 다시 덮는 시간 (밀리초)
const MEMORY_LEVELS = {
    easy: { preview: 3000, hideDelay: 900 },
    normal: { preview: 2500, hideDelay: 750 },
    hard: { preview: 2500, hideDelay: 600 }
};

// 만난 펫이 적을 때 카드를 채우는 디저트
const DESSERT_ICONS = ["🍰", "🍩", "🧁", "🍪", "🍮", "🍦"];

// 진행 중인 카드 게임 (없으면 null)
let memoryGame = null;


function shuffle(list) {
    const result = [...list];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}


// 카드 그림 목록: 알 전체와 도감에서 만난 펫
async function loadMemoryPictures(pairs) {
    const response = await apiFetch("/api/pets/dex");
    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error("카드를 준비하지 못했어요.");
    }

    const pets = shuffle(result.data.filter(
        pet => pet.image_path &&
            (pet.discovered || Number(pet.growth_stage) === 0)
    )).map((pet, index) => ({
        name: pet.species_name || `알 그림 ${index + 1}`,
        image: pet.image_path
    }));

    const desserts = DESSERT_ICONS.map(icon => ({ name: icon, icon }));

    return [...pets, ...desserts].slice(0, pairs);
}


function createMemoryCard(picture, index) {
    const button = createElement("button", "memory-card");
    const inner = createElement("span", "memory-card-inner");
    const front = createElement("span", "memory-card-front");

    button.type = "button";

    if (picture.image) {
        const image = createElement("img");
        image.src = picture.image;
        image.alt = "";
        front.appendChild(image);
    } else {
        front.textContent = picture.icon;
    }

    inner.append(createElement("span", "memory-card-back", "♡"), front);
    button.appendChild(inner);

    const card = { button, picture, number: index + 1, matched: false };

    button.addEventListener("click", () => openMemoryCard(card));

    return card;
}


function showCard(card, open) {
    card.button.classList.toggle("open", open);
    card.button.setAttribute(
        "aria-label",
        open
            ? `${card.number}번 카드: ${card.picture.name}`
            : `${card.number}번 카드`
    );
}


function startMemoryGame(
    difficulty, seconds, pictures, onScore, onTime, onFinish
) {
    const { preview, hideDelay } = MEMORY_LEVELS[difficulty];

    const cards = shuffle([...pictures, ...pictures]).map(createMemoryCard);

    memoryBoard.replaceChildren(...cards.map(card => card.button));
    memoryBoard.dataset.level = difficulty;

    const current = {
        cards,
        pairs: pictures.length,
        matched: 0,
        opened: [],
        locked: true,
        hideDelay,
        timers: [],
        onScore,
        onFinish
    };

    memoryGame = current;

    // 잠깐 보여 준 뒤 덮고 시간 재기 시작
    cards.forEach(card => showCard(card, true));

    current.timers.push(setTimeout(() => {
        const endsAt = performance.now() + seconds * 1000;

        cards.forEach(card => showCard(card, false));
        current.locked = false;

        current.timers.push(setInterval(() => {
            const remaining = endsAt - performance.now();

            onTime(Math.max(0, remaining));

            if (remaining <= 0) finishMemoryGame();
        }, 200));
    }, preview));
}


function openMemoryCard(card) {
    const current = memoryGame;

    if (
        !current ||
        current.locked ||
        card.matched ||
        current.opened.includes(card)
    ) {
        return;
    }

    showCard(card, true);
    current.opened.push(card);

    if (current.opened.length < 2) {
        playSound("flip");
        return;
    }

    const [first, second] = current.opened;

    if (first.picture === second.picture) {
        for (const item of current.opened) {
            item.matched = true;
            item.button.classList.add("matched");
        }

        playSound("match");
        current.opened = [];
        current.matched += 1;
        current.onScore(current.matched);

        if (current.matched === current.pairs) finishMemoryGame();
        return;
    }

    // 틀리면 잠시 보여 주고 다시 덮기
    playSound("miss");
    current.locked = true;

    current.timers.push(setTimeout(() => {
        showCard(first, false);
        showCard(second, false);
        current.opened = [];
        current.locked = false;
    }, current.hideDelay));
}


function finishMemoryGame() {
    const { matched, onFinish } = memoryGame;

    stopMemoryGame();
    onFinish(matched);
}


function stopMemoryGame() {
    if (!memoryGame) return;

    // setTimeout과 setInterval 모두 clearTimeout으로 멈출 수 있음
    memoryGame.timers.forEach(clearTimeout);
    memoryGame = null;
}
