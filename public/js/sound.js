// =========================================
// 효과음: 소리 파일 없이 브라우저가 직접 내는 8비트 소리
// =========================================

const soundButton = document.getElementById("soundButton");

const SOUND_KEY = "pixelPetsSound";

let soundOn = true;
let audioContext = null;

// 저장된 설정 불러오기 (저장소를 못 쓰는 브라우저면 켜진 상태로 시작)
try {
    soundOn = localStorage.getItem(SOUND_KEY) !== "off";
} catch {
    // 기본값 사용
}


// 음 하나: [주파수, 시작(초), 길이(초), 파형, 크기, 끝 주파수]
const SOUNDS = {
    // 돌보기
    feed: [
        [330, 0, 0.07, "square", 0.5],
        [262, 0.12, 0.07, "square", 0.5],
        [330, 0.24, 0.07, "square", 0.5],
        [523, 0.36, 0.14, "triangle", 1]
    ],
    play: [
        [392, 0, 0.12, "square", 0.45, 784],
        [523, 0.16, 0.16, "square", 0.45, 1047]
    ],

    // 코인을 받거나 쓸 때
    coin: [
        [988, 0, 0.08, "square", 0.45],
        [1319, 0.08, 0.28, "square", 0.45]
    ],

    // 새 친구 입양
    adopt: [
        [523, 0, 0.12, "triangle", 1],
        [659, 0.12, 0.12, "triangle", 1],
        [784, 0.24, 0.12, "triangle", 1],
        [1047, 0.36, 0.3, "triangle", 1]
    ],

    // 부화와 진화 (새 모습이 나오는 순간에 연주)
    growth: [
        [523, 0, 0.13, "square", 0.45],
        [523, 0.15, 0.08, "square", 0.45],
        [659, 0.25, 0.13, "square", 0.45],
        [784, 0.4, 0.13, "square", 0.45],
        [1047, 0.55, 0.5, "square", 0.45],
        [659, 0.55, 0.5, "triangle", 0.7],
        [784, 0.55, 0.5, "triangle", 0.7]
    ],

    // 딸기 받기
    berry: [[784, 0, 0.09, "square", 0.35, 1047]],
    star: [
        [1047, 0, 0.07, "square", 0.4],
        [1319, 0.07, 0.07, "square", 0.4],
        [1568, 0.14, 0.12, "square", 0.4]
    ],
    pepper: [[220, 0, 0.22, "sawtooth", 0.45, 90]],

    // 카드 짝 맞추기
    flip: [[620, 0, 0.05, "triangle", 0.8, 820]],
    match: [
        [784, 0, 0.09, "square", 0.4],
        [1175, 0.09, 0.18, "square", 0.4]
    ],
    miss: [
        [294, 0, 0.1, "triangle", 0.9],
        [233, 0.11, 0.16, "triangle", 0.9]
    ],

    // 게임 끝
    finish: [
        [784, 0, 0.12, "square", 0.4],
        [659, 0.13, 0.12, "square", 0.4],
        [784, 0.26, 0.12, "square", 0.4],
        [1047, 0.39, 0.35, "square", 0.4]
    ]
};

const SOUND_VOLUME = 0.12;


function playNote(context, startAt, note) {
    const [frequency, delay, duration, type, volume, endFrequency] = note;

    const start = startAt + delay;
    const end = start + duration;

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);

    if (endFrequency) {
        oscillator.frequency.exponentialRampToValueAtTime(endFrequency, end);
    }

    // 시작과 끝에서 '틱' 소리가 나지 않게 크기를 부드럽게 조절
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume * SOUND_VOLUME, start + 0.01);
    gain.gain.linearRampToValueAtTime(0, end);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end);
}


// 소리는 덤이므로 실패해도 게임은 계속 진행
function playSound(name, delay = 0) {
    if (!soundOn) return;

    try {
        audioContext ??= new AudioContext();

        if (audioContext.state === "suspended") {
            audioContext.resume().catch(() => {});
        }

        const startAt = audioContext.currentTime + delay;

        for (const note of SOUNDS[name]) {
            playNote(audioContext, startAt, note);
        }
    } catch (error) {
        console.warn("효과음 재생 실패:", error);
    }
}


// =========================================
// 소리 켜기 / 끄기
// =========================================

function updateSoundButton() {
    const label = soundOn ? "소리 끄기" : "소리 켜기";

    soundButton.textContent = soundOn ? "🔊" : "🔇";
    soundButton.title = label;
    soundButton.setAttribute("aria-label", label);
}

soundButton.addEventListener("click", () => {
    soundOn = !soundOn;

    try {
        localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off");
    } catch {
        // 저장하지 못해도 지금 화면에서는 적용됨
    }

    updateSoundButton();

    if (soundOn) {
        playSound("coin");
    } else if (audioContext) {
        // 재생 중이던 소리도 바로 멈춤
        audioContext.close().catch(() => {});
        audioContext = null;
    }
});

updateSoundButton();
