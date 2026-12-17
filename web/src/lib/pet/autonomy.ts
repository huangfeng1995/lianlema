// 自主感支持（Self-Determination Theory）。移植自 pet_service.dart 的
// _detectPushback / detectAndRecordPushback / isAutonomyLow。
//
// 与 Flutter 版的两处刻意差异（均为修 bug）：
// 1. consecutivePushbackDays 按**自然日**去重递增，Flutter 版每条消息就 +1（实际是消息条数不是天数）。
// 2. 去掉全库无调用方、且从不更新的 ignoreRate 字段。

export type AutonomySignals = {
  autonomyScore: number; // 0-1，越高用户越感觉自主
  consecutivePushbackDays: number;
  lastPushbackDate: string; // yyyy-MM-DD，未发生过为空串
};

/** Flutter 版的 15 条 pushback 正则（其中 `能不能.*说` 原文重复出现两次） */
const PUSHBACK_PATTERNS: RegExp[] = [
  /又来了/, /知道了/, /别说了/, /烦/,
  /能不能.*说/, /你.*说人话/, /换.*说法/,
  /能不能.*说/,
  /不想.*打卡/, /被逼/, /不得不/,
  /好累/, /没动力/, /摆烂/, /算了.*不/,
];

export function isPushbackMessage(message: string): boolean {
  const msg = message.toLowerCase();
  return PUSHBACK_PATTERNS.some((re) => re.test(msg));
}

export function initialAutonomySignals(): AutonomySignals {
  return { autonomyScore: 1.0, consecutivePushbackDays: 0, lastPushbackDate: '' };
}

/**
 * 记录一次对话后的自主感信号变化。
 * 命中 pushback：score -0.1，连续抗拒天数 +1（同一天只加一次）；
 * 未命中：score +0.05，连续天数清零。分数 clamp 到 [0, 1]。
 */
export function recordPushback(
  signals: AutonomySignals,
  message: string,
  today: string,
): AutonomySignals {
  if (isPushbackMessage(message)) {
    const sameDay = signals.lastPushbackDate === today;
    return {
      autonomyScore: clamp01(signals.autonomyScore - 0.1),
      consecutivePushbackDays: sameDay
        ? signals.consecutivePushbackDays
        : signals.consecutivePushbackDays + 1,
      lastPushbackDate: today,
    };
  }
  return {
    autonomyScore: clamp01(signals.autonomyScore + 0.05),
    consecutivePushbackDays: 0,
    lastPushbackDate: signals.lastPushbackDate,
  };
}

/** 与 PetMoodValue 换算一致的口径（pet_models.dart isAutonomyLow） */
export function isAutonomyLow(signals: AutonomySignals): boolean {
  return signals.autonomyScore < 0.5 || signals.consecutivePushbackDays >= 2;
}

export function isResisting(signals: AutonomySignals): boolean {
  return signals.consecutivePushbackDays >= 1;
}

/** 带选择权的督促语（generateChoiceMessage）：自主感低时不给二选一，只说"不着急" */
export function generateChoiceMessage(
  base: string,
  options: string[],
  signals: AutonomySignals,
): string {
  if (isAutonomyLow(signals)) {
    return `我在哦，不着急。${options[options.length - 1]}也完全没问题。`;
  }
  return `${base}\n${options.map((o) => `· ${o}`).join('\n')}`;
}

/** 自助督促语（generateAutonomousCheckInNudge），按 Flutter 版档位顺序 */
export function generateAutonomousCheckInNudge(params: {
  checkedInToday: boolean;
  signals: AutonomySignals;
  streak: number;
  bossHp: number;
  useEmoji: boolean;
}): string {
  const { checkedInToday, signals, streak, bossHp, useEmoji } = params;
  if (checkedInToday) return useEmoji ? '今天你已经做到了 ✨' : '今日已完成。';
  if (signals.autonomyScore < 0.3) return '炭炭今天也在，随时等你。';
  if (isAutonomyLow(signals)) {
    return generateChoiceMessage('今天你有空吗？', ['想现在', '等会儿'], signals);
  }
  if (streak > 0 && streak % 7 === 0) {
    return `第${streak}天！你已经走到这里了，剩下的路按你的节奏来。`;
  }
  if (bossHp > 0) return `本月还剩${bossHp}天，按你自己的节奏来，不急。`;
  return useEmoji ? '你有空了动一下就好，今天随时 ✨' : '有空时完成即可，不限时间。';
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}
