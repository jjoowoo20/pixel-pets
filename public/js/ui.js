// =========================================
// 공용 UI: 팝업, 짧은 알림, 성장 연출
// =========================================

// 태그, 클래스, 글자로 요소 생성
function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}


// =========================================
// 1. 짧은 알림
// =========================================

function showToast(message, type = "success") {
    const toast = createElement("p", `toast ${type}`, message);

    document.getElementById("toastArea").appendChild(toast);

    setTimeout(() => toast.remove(), 3500);
}


// =========================================
// 2. 팝업
// 취소하면 null, 확인하면 입력값(입력창이 없으면 true)을 돌려줌
// =========================================

function openDialog({
    title,
    message = "",
    image = "",
    input = null,
    confirmText = "확인",
    cancelText = "",
    danger = false
}) {
    return new Promise(resolve => {
        const dialog = createElement("dialog", "modal");
        const form = createElement("form");
        const buttons = createElement("div", "modal-buttons");

        let result = null;
        let field = null;

        dialog.setAttribute("aria-label", title);

        if (image) {
            const picture = createElement("img", "modal-image");
            picture.src = image;
            picture.alt = "";
            form.appendChild(picture);
        }

        form.appendChild(createElement("h2", "", title));

        if (message) {
            form.appendChild(createElement("p", "modal-message", message));
        }

        if (input) {
            field = createElement("input", "text-input");
            field.value = input.value || "";
            field.placeholder = input.placeholder || "";
            field.maxLength = input.maxLength;
            field.setAttribute("aria-label", title);
            form.appendChild(field);
        }

        if (cancelText) {
            const cancelButton =
                createElement("button", "modal-cancel", cancelText);

            cancelButton.type = "button";
            cancelButton.addEventListener("click", () => dialog.close());
            buttons.appendChild(cancelButton);
        }

        buttons.appendChild(createElement(
            "button",
            `modal-confirm ${danger ? "danger" : ""}`,
            confirmText
        ));

        form.appendChild(buttons);

        form.addEventListener("submit", event => {
            event.preventDefault();

            if (field && field.value.trim() === "") {
                field.value = "";
                field.focus();
                return;
            }

            result = field ? field.value.trim() : true;
            dialog.close();
        });

        dialog.addEventListener("close", () => {
            dialog.remove();
            resolve(result);
        });

        dialog.appendChild(form);
        document.body.appendChild(dialog);
        dialog.showModal();

        if (field) field.select();
    });
}


// 펫 이름 입력 팝업
function askPetName(title, options = {}) {
    return openDialog({
        title,
        message: options.message,
        image: options.image,
        input: {
            value: options.value,
            placeholder: "이름 (최대 30자)",
            maxLength: 30
        },
        confirmText: options.confirmText || "확인",
        cancelText: "취소"
    });
}


// =========================================
// 3. 부화 / 진화 연출
// =========================================

function showGrowth({ type, petName, speciesName, oldImage, newImage }) {
    return new Promise(resolve => {
        const isHatch = type === "hatch";
        const title = isHatch ? "알이 부화했어요!" : "진화했어요!";

        const dialog = createElement("dialog", "modal growth-modal");
        const stage = createElement("div", "growth-stage");
        const result = createElement("div", "growth-result");
        const button = createElement("button", "modal-confirm", "우와!");

        dialog.setAttribute("aria-label", title);

        const before = createElement("img", "growth-before");
        before.src = oldImage;
        before.alt = "";

        const after = createElement("img", "growth-after");
        after.src = newImage;
        after.alt = speciesName;

        stage.append(before, createElement("span", "growth-flash"), after);

        // 사방으로 퍼지는 반짝이
        const sparkles = ["✨", "💗", "⭐", "🍓"];

        for (let i = 0; i < 16; i++) {
            const angle = Math.PI * 2 * i / 16;
            const distance = 100 + (i % 3) * 25;
            const sparkle = createElement(
                "span",
                "growth-sparkle",
                sparkles[i % sparkles.length]
            );

            sparkle.setAttribute("aria-hidden", "true");
            sparkle.style.setProperty(
                "--x", `${Math.cos(angle) * distance}px`
            );
            sparkle.style.setProperty(
                "--y", `${Math.sin(angle) * distance}px`
            );

            stage.appendChild(sparkle);
        }

        button.type = "button";
        button.addEventListener("click", () => dialog.close());

        result.append(
            createElement("h2", "", `${isHatch ? "🐣" : "✨"} ${title}`),
            createElement("p", "modal-message", `${petName} · ${speciesName}`),
            button
        );

        dialog.addEventListener("close", () => {
            dialog.remove();
            resolve();
        });

        dialog.append(stage, result);
        document.body.appendChild(dialog);
        dialog.showModal();

        // 새 모습이 나타나는 순간(1.4초 뒤)에 맞춰 연주
        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        playSound("growth", reducedMotion ? 0 : 1.4);
    });
}
