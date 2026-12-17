// 本地日期工具：统一用服务器本地时区的 yyyy-MM-dd，与 Flutter 版口径一致

export function todayStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentYearMonth(d: Date = new Date()): {
  year: number;
  month: number;
  daysInMonth: number;
} {
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  return { year, month, daysInMonth };
}

// 以下为纯函数（不读系统时间），gamification 纯逻辑与单测共用。
// 一律按 UTC 零点解析 yyyy-MM-dd，避免夏令时造成的天数差误差。

export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDateStr(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const d = parseDateStr(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return formatDateStr(d);
}

/** from → to 的天数差（UTC 口径） */
export function daysBetween(from: string, to: string): number {
  return Math.round(
    (parseDateStr(to).getTime() - parseDateStr(from).getTime()) / 86400000,
  );
}

export function yearMonthOf(dateStr: string): { year: number; month: number } {
  const [y, m] = dateStr.split('-').map(Number);
  return { year: y, month: m };
}

export function daysInMonthOf(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 星期一…星期日 */
export function weekdayLabel(dateStr: string): string {
  const names = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return names[parseDateStr(dateStr).getUTCDay()];
}
