// 主题（浅色/深色/跟随系统）的纯逻辑。
// 放在 lib 下以便 vitest 直接测试，运行时不依赖 DOM。

export type ThemePreference = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'lianlema-theme';

/** 用户选择的偏好是否合法 */
export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

/**
 * 根据「存储的偏好 + 系统是否深色」解析出最终是否启用 dark class。
 * system 之外的两个值直接生效。
 */
export function resolveDark(preference: ThemePreference, systemPrefersDark: boolean): boolean {
  switch (preference) {
    case 'dark': return true;
    case 'light': return false;
    default: return systemPrefersDark;
  }
}

/** 三态循环：跟随系统 → 浅色 → 深色 → 跟随系统 */
export function nextTheme(preference: ThemePreference): ThemePreference {
  switch (preference) {
    case 'system': return 'light';
    case 'light': return 'dark';
    default: return 'system';
  }
}

export function themeLabel(preference: ThemePreference): string {
  switch (preference) {
    case 'light': return '浅色';
    case 'dark': return '深色';
    default: return '跟随系统';
  }
}

export function themeIcon(preference: ThemePreference): string {
  switch (preference) {
    case 'light': return '☀️';
    case 'dark': return '🌙';
    default: return '🌗';
  }
}

/**
 * 防闪烁脚本的源码。必须在 hydration 之前同步执行：
 * 读 localStorage 的偏好，没有则跟随系统，最后给 <html> 加/去 dark class。
 * 以字符串形式内联进 <head>，避免额外请求。
 */
export const THEME_INIT_SCRIPT = `(function(){try{
var k=${JSON.stringify(THEME_STORAGE_KEY)};
var p=localStorage.getItem(k);
if(p!=='light'&&p!=='dark'&&p!=='system'){p='system';}
var d=p==='dark'||(p==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
var e=document.documentElement;
e.classList.toggle('dark',d);
e.style.colorScheme=d?'dark':'light';
}catch(_){}})();`;
