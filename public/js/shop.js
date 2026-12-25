// =========================================
// 상점과 가방
// =========================================

const shopItems = document.getElementById("shopItems");
const shopThemes = document.getElementById("shopThemes");


async function fetchShopItems() {
    const response = await apiFetch("/api/shop");
    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "상점을 불러오지 못했어요.");
    }

    return result.data;
}

function describeItem(item) {
    if (item.type === "toy") return "쉬는 시간을 없애고 바로 놀 수 있어요";
    if (item.type === "theme") return "펫 카드의 색을 바꿔요";

    return `배고픔 -${item.hunger} · 친밀도 +${item.affection}`;
}

// 아이템 그림 (꾸미기는 실제 카드 색을 작게 표시)
function createItemPicture(item) {
    const picture = createElement("span", "shop-picture", item.icon || "🐱");

    if (item.type === "theme") picture.dataset.theme = item.id;

    picture.setAttribute("aria-hidden", "true");
    return picture;
}


// =========================================
// 1. 상점
// =========================================

function createShopCard(item) {
    const card = createElement("article", "shop-card");
    const owned = item.type === "theme" && item.quantity > 0;

    const button = createElement(
        "button",
        "shop-buy-button",
        owned ? "✅ 보유 중" : `🪙 ${item.price} 구매`
    );

    button.type = "button";
    button.disabled = owned;
    button.setAttribute("aria-label", `${item.name} ${button.textContent}`);
    button.addEventListener("click", () => buyItem(item, button));

    card.append(
        createItemPicture(item),
        createElement("h3", "", item.name),
        createElement("p", "", describeItem(item).replace(" · ", "\n"))
    );

    if (item.type !== "theme") {
        card.append(createElement(
            "span", "shop-quantity", `가방에 ${item.quantity}개`
        ));
    }

    card.append(button);
    return card;
}


async function loadShop() {
    try {
        const items = await fetchShopItems();
        const isTheme = item => item.type === "theme";

        shopItems.replaceChildren(
            ...items.filter(item => !isTheme(item)).map(createShopCard)
        );
        shopThemes.replaceChildren(
            ...items.filter(isTheme).map(createShopCard)
        );

    } catch (error) {
        console.error("상점 조회 오류:", error);

        shopThemes.replaceChildren();
        shopItems.replaceChildren(createElement(
            "p", "loading-message", "상점을 불러오지 못했어요."
        ));
    }
}


async function buyItem(item, button) {
    button.disabled = true;

    try {
        // 꾸미기는 비싸서 한 번 더 확인
        if (item.type === "theme") {
            const confirmed = await openDialog({
                title: `${item.name}를 살까요?`,
                message: `코인 ${item.price}개를 사용해요. 모든 펫에게 계속 쓸 수 있어요.`,
                confirmText: "구매",
                cancelText: "취소"
            });

            if (!confirmed) return;
        }

        const response = await apiFetch(`/api/shop/${item.id}/buy`, {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        updateCoinDisplay(result.coins);
        playSound("coin");
        showToast(`🛍️ ${result.message}`);
        await loadShop();

    } catch (error) {
        showToast(error.message || "구매하지 못했어요.", "error");

    } finally {
        button.disabled = false;
    }
}


// =========================================
// 2. 가방: 펫에게 아이템 사용, 카드 꾸미기
// =========================================

async function openBag(petId, petName, currentTheme) {
    let items;

    try {
        items = (await fetchShopItems()).filter(item => item.quantity > 0);
    } catch (error) {
        showToast(error.message, "error");
        return;
    }

    const dialog = createElement("dialog", "modal bag-modal");
    const title = `🎒 ${petName}의 가방`;

    dialog.setAttribute("aria-label", title);
    dialog.appendChild(createElement("h2", "", title));

    // 버튼을 누르면 요청을 보내고 가방을 닫음
    const addAction = (list, item, label, disabled, url, method, body) => {
        const row = createElement("div", "bag-row");
        const text = createElement("div", "bag-text");
        const button = createElement("button", "shop-buy-button", label);

        text.append(
            createElement("strong", "", item.name),
            createElement("span", "", item.detail)
        );

        button.type = "button";
        button.disabled = disabled;
        button.setAttribute("aria-label", `${item.name} ${label}`);

        button.addEventListener("click", async () => {
            dialog.querySelectorAll("button").forEach(item => {
                item.disabled = true;
            });

            try {
                const response = await apiFetch(url, {
                    method,
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(body)
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message);
                }

                playSound({ snack: "feed", toy: "play", theme: "flip" }[item.type]);
                showToast(result.message);
                loadMyPets();

            } catch (error) {
                showToast(error.message || "사용하지 못했어요.", "error");
            }

            dialog.close();
        });

        row.append(createItemPicture(item), text, button);
        list.appendChild(row);
    };

    const list = createElement("div", "bag-list");
    const usable = items.filter(item => item.type !== "theme");
    const themes = items.filter(item => item.type === "theme");

    for (const item of usable) {
        addAction(
            list,
            { ...item, detail: `${describeItem(item)} · ${item.quantity}개` },
            "사용", false,
            `/api/pets/${petId}/items`, "POST", { item_id: item.id }
        );
    }

    if (themes.length > 0) {
        list.appendChild(createElement("h3", "", "카드 꾸미기"));

        const choices = [
            { id: null, type: "theme", name: "기본 카드" },
            ...themes
        ];

        for (const theme of choices) {
            const applied = (currentTheme || null) === theme.id;

            addAction(
                list,
                { ...theme, detail: applied ? "지금 쓰는 카드예요" : "" },
                applied ? "적용됨" : "적용", applied,
                `/api/pets/${petId}/theme`, "PATCH", { theme: theme.id }
            );
        }
    }

    if (items.length === 0) {
        list.appendChild(createElement(
            "p", "modal-message", "가방이 비어 있어요. 상점에서 아이템을 사 보세요!"
        ));
    }

    const buttons = createElement("div", "modal-buttons");
    const shopButton = createElement("button", "modal-confirm", "상점 가기");
    const closeButton = createElement("button", "modal-cancel", "닫기");

    shopButton.type = "button";
    closeButton.type = "button";

    shopButton.addEventListener("click", () => {
        dialog.close();
        showSection("shop");
    });
    closeButton.addEventListener("click", () => dialog.close());

    buttons.append(closeButton, shopButton);
    dialog.append(list, buttons);
    dialog.addEventListener("close", () => dialog.remove());

    document.body.appendChild(dialog);
    dialog.showModal();
}
