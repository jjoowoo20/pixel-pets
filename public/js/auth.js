// =========================================
// 로그인, 회원가입, 로그아웃
// =========================================

const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authError = document.getElementById("authError");
const authSubmit = document.getElementById("authSubmit");
const authToggle = document.getElementById("authToggle");
const authNickname = document.getElementById("authNickname");
const authPassword = document.getElementById("authPassword");
const userNickname = document.getElementById("userNickname");
const logoutButton = document.getElementById("logoutButton");

let signupMode = false;


// 로그인 / 회원가입 화면 전환
function updateAuthForm() {
    authTitle.textContent = signupMode ? "회원가입" : "로그인";
    authSubmit.textContent = signupMode ? "가입하고 시작하기" : "로그인";
    authToggle.textContent = signupMode
        ? "이미 계정이 있어요"
        : "처음이에요! 회원가입";

    authPassword.autocomplete =
        signupMode ? "new-password" : "current-password";

    authError.textContent = "";
}

authToggle.addEventListener("click", () => {
    signupMode = !signupMode;
    updateAuthForm();
});


authForm.addEventListener("submit", async event => {
    event.preventDefault();

    authSubmit.disabled = true;
    authError.textContent = "";

    try {
        const response = await fetch(
            signupMode ? "/api/auth/signup" : "/api/auth/login",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nickname: authNickname.value,
                    password: authPassword.value
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "다시 시도해 주세요.");
        }

        // 이전 사용자의 화면이 남지 않도록 새로 시작
        location.reload();

    } catch (error) {
        authError.textContent = error.message;
        authSubmit.disabled = false;
    }
});


logoutButton.addEventListener("click", async () => {
    try {
        const response = await fetch("/api/auth/logout", { method: "POST" });

        if (!response.ok) throw new Error();

        location.reload();

    } catch {
        showToast("로그아웃에 실패했어요.", "error");
    }
});


// 처음 실행: 로그인 상태에 따라 화면 결정
async function checkLogin() {
    try {
        const response = await fetch("/api/auth/me");

        if (response.status === 401) {
            showLoginScreen();
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) throw new Error();

        userNickname.textContent = `${result.nickname}님`;
        document.body.dataset.auth = "in";

        startApp();

    } catch {
        showLoginScreen();
        authError.textContent = "서버에 연결하지 못했어요. 잠시 후 새로고침해 주세요.";
    }
}

updateAuthForm();
checkLogin();
