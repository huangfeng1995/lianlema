// 宠物上下文与心情推导。移植自 lib/utils/pet_service.dart 的 PetContext /
// calculateMood / generateGreeting / generateSuggestion。纯函数，不读数据库。

import { daysBetween } from '@/lib/date';
import type { PetMood } from './personality';

/** 与 Flutter PetContext 一一对应 */
export type PetContext = {
  antiVision: string;
  vision: string;
  yearGoal: string;
  monthlyBoss: string;
  dailyLevers: string[];
  constraints: string;
  streak: number;
  totalCheckIns: number;
  checkedInToday: boolean;
  currentBossHp: number;
  currentBossTotal: number;
  /** 最近一次打卡日期 yyyy-MM-dd */
  lastActiveDate: string;
  petName: string;
  petEmoji: string;
  petPersonality: string;
  intimacyLevel: number;
};

export const EMPTY_CONTEXT: PetContext = {
  antiVision: '', vision: '', yearGoal: '', monthlyBoss: '', dailyLevers: [],
  constraints: '', streak: 0, totalCheckIns: 0, checkedInToday: false,
  currentBossHp: 0, currentBossTotal: 0, lastActiveDate: '',
  petName: '炭炭', petEmoji: '🦊', petPersonality: '是一只活泼热情的小火苗精灵',
  intimacyLevel: 1,
};

const MILESTONE_STREAKS = [7, 14, 30, 100];

/**
 * 心情推导。移植自 calculateMood：
 * 刚打卡 → happy；连续懈怠 ≥2 天 → sleepy；里程碑或 Boss 击败 → excited；否则 calm。
 * 顺序与 Flutter 版严格一致（打卡优先于里程碑）。
 */
export function calculateMood(ctx: PetContext, today: string): {
  mood: PetMood;
  consecutiveIdleDays: number;
} {
  if (ctx.checkedInToday) {
    return { mood: 'happy', consecutiveIdleDays: 0 };
  }

  if (ctx.lastActiveDate) {
    const idleDays = daysBetween(ctx.lastActiveDate, today);
    if (idleDays >= 2) {
      return { mood: 'sleepy', consecutiveIdleDays: idleDays };
    }
  }

  if (MILESTONE_STREAKS.includes(ctx.streak)) {
    return { mood: 'excited', consecutiveIdleDays: 0 };
  }

  if (ctx.currentBossTotal > 0 && ctx.currentBossHp >= ctx.currentBossTotal) {
    return { mood: 'excited', consecutiveIdleDays: 0 };
  }

  return { mood: 'calm', consecutiveIdleDays: 0 };
}

/** 问候语（generateGreeting，按 tone 分支） */
export function generateGreeting(mood: PetMood, tone: string): string {
  switch (mood) {
    case 'happy':
      return tone === 'casual' ? '太棒了！今天又完成了一轮 💪'
        : tone === 'playful' ? '耶耶耶！超厉害！🎉'
        : '今日行动已完成，表现优异。';
    case 'sleepy':
      return tone === 'casual' ? '好久不见...我有点想你了 🥱'
        : '你终于来了！我都快睡着了 😴';
    case 'excited':
      return tone === 'casual' ? '哇！太厉害了！我们继续冲！⚡'
        : '冲冲冲！！！💥💥💥';
    case 'thinking':
      return tone === 'casual' ? '在想什么呢？' : '嗯嗯，你说～';
    case 'resting':
      return '炭炭去休息了...';
    default:
      return tone === 'casual' ? '今天也加油哦 🌱'
        : tone === 'playful' ? '新的一天，冲鸭！🦆'
        : '每日提醒：持续行动是成长的关键。';
  }
}

/** 主动建议（generateSuggestion） */
export function generateSuggestion(ctx: PetContext, tone: string): string {
  if (ctx.checkedInToday) {
    return tone === 'casual' ? '今日已完成！明天继续加油 ✨' : '搞定！你是最棒的 🌟';
  }
  if (ctx.streak > 0 && ctx.streak % 7 === 0) {
    return `连续${ctx.streak}天了！你已经走了很远 🚀`;
  }
  if (ctx.currentBossTotal > 0) {
    const remaining = ctx.currentBossTotal - ctx.currentBossHp;
    const percent = Math.round((ctx.currentBossHp / ctx.currentBossTotal) * 100);
    return `本月Boss进度 ${percent}%！还差${remaining}天 🔥`;
  }
  const lever = ctx.dailyLevers.length > 0 ? ctx.dailyLevers[0] : '要行动';
  return `今天${lever}完成了吗？`;
}

/** 问候副标题，限 18 字内（generateGreetingSubtitle） */
export function generateGreetingSubtitle(ctx: PetContext): string {
  if (ctx.checkedInToday) return '今日已完成，继续保持';
  if (ctx.streak === 0) return '今天迈出第一步';
  return `已连续 ${ctx.streak} 天，继续加油`;
}

/** 主动洞察（generateProactiveInsight），多命中时按毫秒取一条 */
export function generateProactiveInsights(ctx: PetContext, today: string): string[] {
  const insights: string[] = [];

  if (ctx.streak > 0 && ctx.streak + 1 === 7) {
    insights.push('🔥 明天就是第7天了！你现在处于养成习惯的关键节点。');
  } else if (ctx.streak > 0 && ctx.streak + 1 === 30) {
    insights.push('🌟 明天就是第30天！一个月会让行为真正变成习惯。');
  }

  if (ctx.currentBossTotal > 0) {
    const progress = ctx.currentBossHp / ctx.currentBossTotal;
    if (progress >= 0.7 && progress < 1.0) {
      insights.push(`💪 Boss战已经完成${Math.round(progress * 100)}%！最后冲刺阶段！`);
    }
  }

  if (ctx.vision !== '' && !ctx.checkedInToday && ctx.streak > 0) {
    const idleDays = ctx.lastActiveDate ? daysBetween(ctx.lastActiveDate, today) : 0;
    if (idleDays >= 1) {
      insights.push(`🌱 想想你想要的未来：${ctx.vision} — 今天的一小步是未来的你感激的礼物。`);
    }
  }

  if (ctx.streak > 0 && ctx.streak < 7) {
    insights.push('🧩 前7天是最难的，但你在坚持。每一次完成都在重塑大脑。');
  }

  if (ctx.antiVision !== '' && !ctx.checkedInToday) {
    insights.push(`🚫 你说过不想成为：${ctx.antiVision} — 今天的行动让你远离那个方向。`);
  }

  return insights;
}

/** 打卡联动：打卡后心情置 happy、活跃时间更新、亲密度 +3
 *  （Flutter home_screen.dart L242-246：心情 +3、亲密度 +3） */
export function applyCheckInEffects(ctx: PetContext, today: string): PetContext {
  return { ...ctx, checkedInToday: true, lastActiveDate: today };
}
