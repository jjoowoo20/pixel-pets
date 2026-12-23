// 시간에 따른 펫 상태 계산 (server.js와 routes/shop.js에서 함께 사용)

// 시간에 따른 상태 변화 (1시간마다)
const HUNGER_PER_HOUR = 5;
const AFFECTION_LOSS_PER_HOUR = 2;

// 놀아주기 제한
const PLAY_COOLDOWN_SECONDS = 10 * 60;
export const PLAY_HUNGER_LIMIT = 80;

// 지난 시간만큼 배고픔은 올리고 친밀도는 내린 현재 상태 계산
export function getCurrentStatus(pet) {
    const hours = Math.max(0, Number(pet.elapsed_hours));

    return {
        hours,
        hunger: Math.min(
            100,
            Number(pet.hunger) + hours * HUNGER_PER_HOUR
        ),
        affection: Math.max(
            0,
            Number(pet.affection) - hours * AFFECTION_LOSS_PER_HOUR
        )
    };
}

// 다시 놀 수 있을 때까지 남은 시간(초)
export function getPlayCooldown(pet) {
    if (pet.seconds_since_play === null) {
        return 0;
    }

    return Math.max(
        0,
        PLAY_COOLDOWN_SECONDS - Number(pet.seconds_since_play)
    );
}
