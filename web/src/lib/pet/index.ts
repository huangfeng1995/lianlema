export * from './personality';
export * from './mood';
export * from './memory';
export * from './autonomy';
export * from './correction';
export * from './prompt';
export * from './fallback';

/** C0 控制区（保留 \t \n \r）、DEL、C1 控制区、U+FFFD 替换符 */
function isInvisible(code: number): boolean {
  if (code === 9 || code === 10 || code === 13) return false; // 保留制表/换行/回车
  if (code < 32) return true; // 其余 C0
  if (code === 127) return true; // DEL
  if (code >= 128 && code <= 159) return true; // C1
  if (code === 0xfffd) return true; // U+FFFD
  return false;
}

/**
 * 清洗模型输出里无法显示的字符（移植自 pet_service.dart sanitizeText L1447）。
 * 逐码点过滤，避免在源码中书写裸控制字符或转义序列。
 */
export function sanitizeText(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (!isInvisible(code)) out += ch;
  }
  return out.trim();
}
