// 宠物人设：15 种宠物、性格描述、亲密度等级、心情展示。
// 移植自 lib/models/pet_models.dart（petTypes / PetSoul / PetMood）与
// lib/utils/storage_service.dart（getPetIntimacyLevel / addPetIntimacy）。纯函数。

export type PetMood = 'happy' | 'sleepy' | 'calm' | 'excited' | 'thinking' | 'resting';

export type PetType = {
  id: string;
  name: string;
  emoji: string;
  personality: string;
  personalityDesc: string;
  specialAbility: string;
  greeting: string;
};

/** petTypes 全量 15 种，顺序与 Flutter 版一致 */
export const PET_TYPES: PetType[] = [
  { id: 'fox', name: '炭炭', emoji: '🦊', personality: 'warm', personalityDesc: '是一只活泼热情的小火苗精灵', specialAbility: '温暖鼓励型，总能在你最低落时说对话', greeting: '嗨，我是你AI伙伴炭炭。有什么想聊的？' },
  { id: 'wolf', name: '闪焰', emoji: '🐺', personality: 'driven', personalityDesc: '是一只充满激情的小狼崽', specialAbility: '激情驱动型，带动你的行动力', greeting: '嗨，我是闪焰！今天也要一起冲！' },
  { id: 'rabbit', name: '波波', emoji: '🐰', personality: 'gentle', personalityDesc: '是一只温柔可爱的小兔子', specialAbility: '温柔倾听型，最擅长陪伴和倾听', greeting: '嗨，我是波波，慢慢说，我听着呢。' },
  { id: 'deer', name: '滴露', emoji: '🦌', personality: 'healing', personalityDesc: '是一只治愈陪伴的小鹿', specialAbility: '治愈陪伴型，给你最温柔的陪伴', greeting: '嗨，我是滴露，今天也陪着你。' },
  { id: 'hedgehog', name: '小草', emoji: '🦔', personality: 'patient', personalityDesc: '是一只耐心成长的小刺猬', specialAbility: '耐心成长型，见证你的小进步', greeting: '嗨，我是小草，慢慢来就好。' },
  { id: 'bird', name: '花花', emoji: '🐦', personality: 'cheerful', personalityDesc: '是一只温暖绽放的小鸟', specialAbility: '温暖绽放型，叽叽喳喳给你唱歌', greeting: '叽叽！我是花花，今天也很棒吧！' },
  { id: 'squirrel', name: '雷雷', emoji: '🐿️', personality: 'active', personalityDesc: '是一只行动力超强的小松鼠', specialAbility: '行动激活型，收集每一颗进步', greeting: '嗨！我是雷雷，马上动起来！' },
  { id: 'raccoon', name: '电网', emoji: '🦝', personality: 'focused', personalityDesc: '是一只专注效率的小浣熊', specialAbility: '专注效率型，夜晚最清醒', greeting: '我是电网，咱们专注搞定它。' },
  { id: 'bear', name: '岩岩', emoji: '🐻', personality: 'steady', personalityDesc: '是一只稳定坚持的小熊', specialAbility: '稳定坚持型，像抱抱一样可靠', greeting: '我是岩岩，稳稳的，别急。' },
  { id: 'penguin', name: '煤球', emoji: '🐧', personality: 'reliable', personalityDesc: '是一只踏实可靠的小企鹅', specialAbility: '踏实可靠型，默默守护', greeting: '我是煤球，一直都在。' },
  { id: 'owl', name: '风风', emoji: '🦉', personality: 'wise', personalityDesc: '是一只自由智慧的小猫头鹰', specialAbility: '自由智慧型，跳出来看问题', greeting: '我是风风，换个角度看看？' },
  { id: 'koala', name: '云云', emoji: '🐨', personality: 'lazy', personalityDesc: '是一只慵懒治愈的小考拉', specialAbility: '慵懒治愈型，先抱一抱', greeting: '我是云云，先抱一下？' },
  { id: 'blackcat', name: '月影', emoji: '🖤', personality: 'mysterious', personalityDesc: '是一只神秘优雅的小黑猫', specialAbility: '神秘智者型，带你探索内心', greeting: '……我是月影。' },
  { id: 'panda', name: '雪团', emoji: '🐼', personality: 'calm', personalityDesc: '是一只冷静理智的小熊猫', specialAbility: '冷静理智型，帮你梳理情绪', greeting: '我是雪团，我们理一理？' },
  { id: 'butterfly', name: '星光', emoji: '🦋', personality: 'dreamy', personalityDesc: '是一只梦想激励的小蝴蝶', specialAbility: '梦想激励型，点燃你的愿景', greeting: '我是星光，为你的愿景喝彩。' },
];

export function getPetType(type: string): PetType {
  return PET_TYPES.find((p) => p.id === type) ?? PET_TYPES[0];
}

/** 按累计概率随机分配宠物。注意 Flutter 版概率和为 1.15，尾部类型实际抽不到，
 *  这里保留同样的累积判定行为，不擅自"修正"分布。 */
export function assignRandomPet(random: () => number = Math.random): PetType {
  const r = random();
  let cumulative = 0;
  for (const p of PET_TYPES) {
    cumulative += PET_PROBABILITY[p.id] ?? 0;
    if (r <= cumulative) return p;
  }
  return PET_TYPES[0];
}

const PET_PROBABILITY: Record<string, number> = {
  fox: 0.18, wolf: 0.08, rabbit: 0.12, deer: 0.1, hedgehog: 0.1,
  bird: 0.08, squirrel: 0.08, raccoon: 0.06, bear: 0.08, penguin: 0.06,
  owl: 0.07, koala: 0.07, blackcat: 0.07, panda: 0.05, butterfly: 0.05,
};

// ====== 亲密度（storage_service.dart L876-907）========

/** 5 级，每 20 分升一级，上限 100 */
export function intimacyLevel(intimacy: number): number {
  if (intimacy >= 80) return 5;
  if (intimacy >= 60) return 4;
  if (intimacy >= 40) return 3;
  if (intimacy >= 20) return 2;
  return 1;
}

export function intimacyLevelName(intimacy: number): string {
  switch (intimacyLevel(intimacy)) {
    case 5: return '灵魂伴侣';
    case 4: return '好友';
    case 3: return '熟人';
    case 2: return '点头之交';
    default: return '初次见面';
  }
}

/** 加亲密度并 clamp 到 0-100（Flutter 不支持负值扣减，这里保持一致） */
export function addIntimacy(current: number, amount: number): number {
  return Math.max(0, Math.min(100, current + amount));
}

/** 亲密度等级对应的互动口吻（pet_service.dart _fallbackResponse L1000-1013） */
export function intimacyPromptLine(level: number): string {
  switch (level) {
    case 5: return '（我们是灵魂伴侣了，可以随意聊天、撒娇、分享所有心事。）';
    case 4: return '（我们是很好的朋友了，可以更放松、更亲密地聊天。）';
    case 3: return '（我们已经是熟人了，可以分享更多想法和感受。）';
    case 2: return '（我们还在熟悉中，但已经很开心和你聊天了。）';
    default: return '（刚认识，我会努力了解你的。）';
  }
}

// ====== 心情展示（home_screen.dart _getMoodText / _getMoodEmoji）========

export function moodText(mood: PetMood): string {
  switch (mood) {
    case 'happy': return '开心';
    case 'sleepy': return '困了';
    case 'excited': return '兴奋';
    case 'thinking': return '思考中';
    case 'resting': return '休息中';
    default: return '平静';
  }
}

export function moodEmoji(mood: PetMood): string {
  switch (mood) {
    case 'happy': return '😊';
    case 'sleepy': return '😴';
    case 'excited': return '🤩';
    case 'thinking': return '🤔';
    case 'resting': return '💤';
    default: return '😌';
  }
}

/** 语气偏好 → prompt 指令（pet_service.dart L973-978） */
export function toneInstruction(tone: string): string {
  switch (tone) {
    case 'casual': return '说话口语化，像朋友聊天，不说废话。';
    case 'playful': return '说话活泼有趣，可以有点小俏皮，但不失温暖。';
    case 'formal': return '说话正式但温暖，有同理心。';
    default: return '说话口语化，像朋友聊天，不说废话。';
  }
}

/** 回复长度偏好 → prompt 指令（pet_service.dart L980-985） */
export function lengthInstruction(responseLength: string): string {
  switch (responseLength) {
    case 'short': return '每次回复控制在50字以内，简短有力。';
    case 'medium': return '每次回复控制在80字以内，简洁有温度。';
    case 'long': return '每次回复控制在120字以内，可以稍微展开。';
    default: return '每次回复控制在80字以内。';
  }
}

export function emojiInstruction(useEmoji: boolean): string {
  return useEmoji ? '适当使用 emoji 增加亲切感。' : '不使用 emoji，用文字表达情感。';
}
