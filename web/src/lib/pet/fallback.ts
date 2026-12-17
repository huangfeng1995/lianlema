// LLM 不可用时的兜底回复。移植自 pet_service.dart 的 _fallbackResponse 的"预设回复"部分，
// 并按 P3 要求补充「未配置」与「调用失败」两种口吻。纯函数。

import { generateSuggestion, type PetContext } from './mood';

/** 未配置 LLM 时的提示（不报错、不 500） */
export function notConfiguredReply(petName: string): string {
  return `${petName}还没连上云端脑子（缺少 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL）。\n先记个账，等我醒了再聊。`;
}

/** 调用失败时的兜底（宠物口吻），按 reason 区分 */
export function failureReply(petName: string, reason: string, today: string): string {
  switch (reason) {
    case 'timeout':
      return `${petName}想得有点久，卡住了…你先忙，我在这儿等着。`;
    case 'empty_response':
      return `${petName}刚刚走神了，没接上话。要不你再说一遍？`;
    case 'http_error':
      return `${petName}这边信号不太好（云端返回了错误），等会儿再聊。`;
    default:
      return `${petName}现在有点累，待会再聊…`;
  }
}

/**
 * 无 LLM 时的本地兜底回复：复用 generateSuggestion 的上下文感知逻辑，
 * 让降级状态下宠物仍然"知道"用户的打卡情况。
 */
export function localFallbackReply(ctx: PetContext, tone: string): string {
  return `${generateSuggestion(ctx, tone)}\n（我现在是离线回复，等连上云端再跟你细聊。）`;
}

/** LLM 成功 → 心情置 calm、亲密度 +1（pet_service.chat L891-895） */
export const MOOD_AFTER_CHAT = 'calm' as const;
export const INTIMACY_PER_CHAT = 1;
/** 打卡联动：心情 +3 / 亲密度 +3（home_screen.dart L242-246） */
export const INTIMACY_PER_CHECKIN = 3;
