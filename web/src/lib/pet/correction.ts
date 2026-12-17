// 纠正检测与偏好自适应。移植自 pet_service.dart 的 detectAndAdaptToCorrection /
// _extractWhatWasLearned / _adaptPreferences。纯函数。

export type PetPreferences = {
  tone: 'formal' | 'casual' | 'playful';
  responseLength: 'short' | 'medium' | 'long';
  useEmoji: boolean;
};

/** PetPreferences.defaultPrefs() 的默认值 */
export function defaultPreferences(): PetPreferences {
  return { tone: 'casual', responseLength: 'short', useEmoji: true };
}

/** Flutter 版的 11 条纠正正则（caseSensitive: false 对纯中文无意义，此处省略 i 标志） */
const CORRECTION_PATTERNS: RegExp[] = [
  /你说的.*太.*了/,
  /不是.*是.*/,
  /你.*说人话/,
  /太.*官方了/,
  /能不能.*说/,
  /换个.*说法/,
  /不要.*说教/,
  /别.*道理/,
  /太.*严肃了/,
  /太.*正式了/,
  /正常说话/,
];

export function isCorrectionMessage(message: string): boolean {
  const msg = message.toLowerCase();
  return CORRECTION_PATTERNS.some((re) => re.test(msg));
}

/** 从纠正里提取"学到了什么"（_extractWhatWasLearned 的 7 条硬编码 + 兜底） */
export function extractWhatWasLearned(userCorrection: string): string {
  const msg = userCorrection.toLowerCase();

  if (msg.includes('太官方') || msg.includes('正式') || msg.includes('说教')) {
    return '说话要口语化，像朋友聊天，不讲大道理';
  }
  if (msg.includes('太严肃') || msg.includes('正经')) {
    return '语气要轻松活泼，可以俏皮一点';
  }
  if (msg.includes('太长') || msg.includes('太多')) {
    return '回复要简短有力，控制在50字以内';
  }
  if (msg.includes('太短') || msg.includes('太少')) {
    return '可以稍微多说一点，给出更多细节';
  }
  if (msg.includes('太温柔') || msg.includes('太软')) {
    return '可以更直接一点';
  }
  if (msg.includes('不要') && (msg.includes('说教') || msg.includes('道理'))) {
    return '不说道理，只给具体建议';
  }
  if (msg.includes('换个说法') || msg.includes('换种说法')) {
    return '换一种表达方式';
  }

  // 兜底：不是「X」，而是 Y
  const notMatch = userCorrection.match(/不是[，。,]([^，,。]+)/);
  if (notMatch) {
    const shouldMatch = userCorrection.match(/而是[^\n。，,。]+/);
    const shouldDo = shouldMatch ? shouldMatch[0].replace(/^而是/, '') : '';
    if (shouldDo) return `不是「${notMatch[1]}」这样的，应该${shouldDo}`;
  }

  return '调整回复风格';
}

/** 按纠正内容调整偏好（_adaptPreferences）。返回新对象；未变化时返回原引用便于判断 */
export function adaptPreferences(
  prefs: PetPreferences,
  userMessage: string,
): PetPreferences {
  const msg = userMessage.toLowerCase();
  const next: PetPreferences = { ...prefs };

  // 语气
  if (msg.includes('太官方') || msg.includes('正式') || msg.includes('说教') || msg.includes('道理')) {
    next.tone = 'casual';
  } else if (msg.includes('太严肃') || msg.includes('正经')) {
    next.tone = 'playful';
  } else if (msg.includes('说人话') || msg.includes('正常说话')) {
    next.tone = 'casual';
  }

  // 回复长度
  if (msg.includes('太长') || msg.includes('太多了') || msg.includes('简短')) {
    next.responseLength = 'short';
  } else if (msg.includes('太短了') || msg.includes('不够')) {
    next.responseLength = 'medium';
  }

  // 表情
  if (msg.includes('太多表情') || msg.includes('不要emoji')) {
    next.useEmoji = false;
  } else if (msg.includes('来点表情') || msg.includes('加点emoji')) {
    next.useEmoji = true;
  }

  return next;
}

/** 道歉 + 确认记住了什么（_generateLearningConfirmation） */
export function generateLearningConfirmation(userCorrection: string, learnedWhat: string): string {
  return `抱歉，是我之前没说清楚。\n我记住了：${learnedWhat}。\n以后不会再这样了。`;
}
