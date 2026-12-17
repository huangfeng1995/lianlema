'use client';

import { useEffect, useState } from 'react';
import {
  isThemePreference,
  nextTheme,
  resolveDark,
  THEME_STORAGE_KEY,
  themeIcon,
  themeLabel,
  type ThemePreference,
} from '@/lib/theme';

/**
 * 主题切换：浅色 / 深色 / 跟随系统，持久化到 localStorage。
 * layout.tsx 的防闪烁脚本已处理首屏；这里只负责 hydration 后的状态同步与切换。
 */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const [preference, setPreference] = useState<ThemePreference>('system');
  const [systemDark, setSystemDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(stored)) setPreference(stored);

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    setReady(true);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // 跟随系统时，系统切换也要实时反映到 <html>
  useEffect(() => {
    if (!ready) return;
    const dark = resolveDark(preference, systemDark);
    const el = document.documentElement;
    el.classList.toggle('dark', dark);
    el.style.colorScheme = dark ? 'dark' : 'light';
  }, [preference, systemDark, ready]);

  function cycle() {
    const next = nextTheme(preference);
    setPreference(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
  }

  return (
    <button
      onClick={cycle}
      className={`key-ghost ${className}`}
      aria-label={`主题：${themeLabel(preference)}，点击切换`}
      title={`主题：${themeLabel(preference)}`}
    >
      {themeIcon(preference)} {themeLabel(preference)}
    </button>
  );
}
