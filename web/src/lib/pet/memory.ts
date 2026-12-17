// 长期记忆。移植自 pet_service.dart 的 _extractTags / _categorizeWing /
// _determineImportance / _isDuplicate / _buildMemoryContext。纯函数。
//
// 与 Flutter 版的两处刻意差异（均为修 bug，不改规则）：
// 1. _isDuplicate 的词集交集在中文下恒失效（按 \s+ 切词 → 整句 1 个"词"，>3 永不成立），
//    改为字符 bigram Jaccard 相似度。
// 2. _buildMemoryContext 的组内 take(3) 未排序，会取到最旧的 3 条；改为按重要性+时间倒序。

export type MemoryWing = 'identity' | 'aspiration' | 'preference' | 'milestone' | 'lesson';
export type MemoryImportance = 'high' | 'medium' | 'low';
export type MemoryTag = { name: string; category: string };

export type PetMemoryRecord = {
  type: string;
  wing: MemoryWing;
  importance: MemoryImportance;
  tags: MemoryTag[];
  content: string;
  petResponse: string;
  correctionNote: string | null;
  summary: string | null;
  createdAt: Date;
};

const WING_LABEL: Record<MemoryWing, string> = {
  identity: '身份认知',
  aspiration: '目标愿景',
  preference: '偏好习惯',
  milestone: '重要事件',
  lesson: '经验教训',
};

// ====== 标签提取（_extractTags）======

export function extractTags(userMessage: string): MemoryTag[] {
  const msg = userMessage.toLowerCase();
  const tags: MemoryTag[] = [];

  if (msg.includes('太官方') || msg.includes('正式') || msg.includes('说教')) {
    tags.push({ name: '语气', category: 'tone' }, { name: '口语化', category: 'tone' });
  }
  if (msg.includes('太严肃') || msg.includes('正经')) {
    tags.push({ name: '语气', category: 'tone' }, { name: '活泼', category: 'tone' });
  }
  if (msg.includes('太温柔') || msg.includes('太软')) {
    tags.push({ name: '语气', category: 'tone' }, { name: '直接', category: 'tone' });
  }
  if (msg.includes('太长') || msg.includes('太多')) {
    tags.push({ name: '回复长度', category: 'length' }, { name: '简短', category: 'length' });
  }
  if (msg.includes('太短') || msg.includes('太少')) {
    tags.push({ name: '回复长度', category: 'length' }, { name: '详细', category: 'length' });
  }
  if (msg.includes('emoji') || msg.includes('表情')) {
    if (msg.includes('不要') || msg.includes('太多')) {
      tags.push({ name: 'emoji', category: 'emoji' }, { name: '不用表情', category: 'emoji' });
    } else if (msg.includes('来点') || msg.includes('加点')) {
      tags.push({ name: 'emoji', category: 'emoji' }, { name: '使用表情', category: 'emoji' });
    }
  }
  if (msg.includes('我') && (msg.includes('是') || msg.includes('的人') || msg.includes('想要'))) {
    tags.push({ name: '身份认知', category: 'identity' });
  }
  if (msg.includes('目标') || msg.includes('想') || msg.includes('要成为')) {
    tags.push({ name: '目标', category: 'aspiration' });
  }

  return dedupeTags(tags);
}

/** Flutter 版用重写 == 实现，这里显式去重（同名同类标签只保留一个） */
function dedupeTags(tags: MemoryTag[]): MemoryTag[] {
  const seen = new Set<string>();
  const out: MemoryTag[] = [];
  for (const t of tags) {
    const key = `${t.category}::${t.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

// ====== Wing 分类（_categorizeWing）======

export function categorizeWing(message: string, type: string): MemoryWing {
  const msg = message.toLowerCase();
  if (
    msg.includes('我是') || msg.includes('我是一个') ||
    msg.includes('我想成为') || msg.includes('我要成为') ||
    type === 'identity'
  ) {
    return 'identity';
  }
  if (
    msg.includes('目标') || msg.includes('愿景') ||
    msg.includes('想成为') || msg.includes('要成为') ||
    type === 'aspiration'
  ) {
    return 'aspiration';
  }
  if (
    type === 'milestone' || msg.includes('达成') ||
    (msg.includes('完成') && msg.includes('天')) || msg.includes('突破')
  ) {
    return 'milestone';
  }
  if (
    type === 'lesson' || msg.includes('学到了') ||
    msg.includes('明白了') || msg.includes('教训')
  ) {
    return 'lesson';
  }
  return 'preference';
}

// ====== 重要性（_determineImportance）======

export function determineImportance(type: string, tags: MemoryTag[]): MemoryImportance {
  if (type === 'identity' || type === 'milestone' || tags.some((t) => t.category === 'identity')) {
    return 'high';
  }
  if (tags.some((t) => t.category === 'tone' || t.category === 'length')) {
    return 'medium';
  }
  return 'low';
}

/** 与 pet_models.dart isPermanent 口径一致 */
export function isPermanent(m: Pick<PetMemoryRecord, 'wing' | 'importance'>): boolean {
  return (
    m.wing === 'identity' || m.wing === 'milestone' ||
    m.wing === 'lesson' || m.importance === 'high'
  );
}

/** 与 pet_models.dart isExpired 口径一致：永久记忆永不过期；high 365 / medium 60 / low 30 天 */
export function isExpired(
  m: Pick<PetMemoryRecord, 'wing' | 'importance' | 'createdAt'>,
  now: Date,
): boolean {
  if (isPermanent(m)) return false;
  const days = Math.floor((now.getTime() - m.createdAt.getTime()) / 86400000);
  if (m.importance === 'high') return days > 365;
  if (m.importance === 'medium') return days > 60;
  return days > 30;
}

// ====== 去重（_isDuplicate，中文 bigram 版）======

/** 字符二元组集合，中文/英文都适用 */
function bigrams(text: string): Set<string> {
  const s = text.trim().toLowerCase();
  const out = new Set<string>();
  if (s.length === 1) {
    out.add(s);
    return out;
  }
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** 相似度阈值：0.6 对应"表述接近同一件事" */
const SIMILARITY_THRESHOLD = 0.6;

export function isDuplicateMemory(
  memories: PetMemoryRecord[],
  userMessage: string,
  newTags: MemoryTag[],
): boolean {
  const normalizedNew = userMessage.trim().toLowerCase();
  const newGrams = bigrams(normalizedNew);

  for (const m of memories) {
    // 1. 精确匹配
    if (m.content.trim().toLowerCase() === normalizedNew) return true;
    // 2. 标签重叠 >= 2
    const overlap = newTags.filter((nt) =>
      m.tags.some((ot) => ot.category === nt.category && ot.name === nt.name),
    ).length;
    if (overlap >= 2) return true;
    // 3. 内容相似度（中文 bigram）
    if (jaccard(newGrams, bigrams(m.content)) >= SIMILARITY_THRESHOLD) return true;
  }
  return false;
}

// ====== 记忆上下文（_buildMemoryContext）======

const IMPORTANCE_RANK: Record<MemoryImportance, number> = { high: 0, medium: 1, low: 2 };
const PER_WING_LIMIT = 3;

export function buildMemoryContext(memories: PetMemoryRecord[], now: Date): string {
  const valid = memories.filter((m) => !isExpired(m, now));
  if (valid.length === 0) return '';

  const lines: string[] = ['【用户偏好记忆 - 归档】（请务必遵守）', ''];

  // 按 Wing 枚举顺序输出（Flutter 版按首次出现顺序，这里固定顺序更稳定）
  const wings: MemoryWing[] = ['identity', 'aspiration', 'preference', 'milestone', 'lesson'];
  for (const wing of wings) {
    const group = valid
      .filter((m) => m.wing === wing)
      // 修 bug：按 重要性 → 时间 倒序，不再取最旧的 3 条
      .sort((a, b) => {
        const r = IMPORTANCE_RANK[a.importance] - IMPORTANCE_RANK[b.importance];
        if (r !== 0) return r;
        return b.createdAt.getTime() - a.createdAt.getTime();
      })
      .slice(0, PER_WING_LIMIT);

    if (group.length === 0) continue;
    lines.push(`${wingIcon(wing)} ${WING_LABEL[wing]}:`);
    for (const m of group) {
      const mark = m.importance === 'high' ? '⭐' : '•';
      const text =
        m.wing === 'identity'
          ? `⚠️ 纠正过：「${m.content}」→ 学会了：${m.correctionNote ?? m.content}`
          : m.wing === 'milestone'
            ? `里程碑：${m.summary ?? m.content}`
            : `偏好：${m.content}`;
      lines.push(`  ${mark} ${text}`);
    }
    lines.push('');
  }

  lines.push('以上每条都要遵守，不许再犯。');
  return lines.join('\n');
}

function wingIcon(wing: MemoryWing): string {
  switch (wing) {
    case 'identity': return '👤';
    case 'aspiration': return '🎯';
    case 'preference': return '💡';
    case 'milestone': return '🏆';
    case 'lesson': return '📝';
  }
}

/** 组装一条记忆（不落库，由调用方决定） */
export function buildMemory(params: {
  userMessage: string;
  petResponse: string;
  learnedWhat: string;
  type?: string;
  now: Date;
}): Omit<PetMemoryRecord, 'createdAt'> & { createdAt: Date } {
  const type = params.type ?? 'correction';
  const tags = extractTags(params.userMessage);
  const wing = categorizeWing(params.userMessage, type);
  return {
    type,
    wing,
    importance: determineImportance(type, tags),
    tags,
    content: params.userMessage,
    petResponse: params.petResponse,
    correctionNote: params.learnedWhat,
    summary: `纠正: ${params.learnedWhat}`,
    createdAt: params.now,
  };
}
