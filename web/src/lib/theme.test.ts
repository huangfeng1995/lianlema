import { describe, expect, it } from 'vitest';
import {
  isThemePreference,
  nextTheme,
  resolveDark,
  themeIcon,
  themeLabel,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
} from './theme';

describe('isThemePreference', () => {
  it('接受三个合法值', () => {
    expect(isThemePreference('light')).toBe(true);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('system')).toBe(true);
  });

  it('拒绝其他值（含 null / undefined / 大小写）', () => {
    expect(isThemePreference('Dark')).toBe(false);
    expect(isThemePreference('auto')).toBe(false);
    expect(isThemePreference(null)).toBe(false);
    expect(isThemePreference(undefined)).toBe(false);
    expect(isThemePreference(1)).toBe(false);
  });
});

describe('resolveDark', () => {
  it('显式 light / dark 覆盖系统偏好', () => {
    expect(resolveDark('light', true)).toBe(false);
    expect(resolveDark('dark', false)).toBe(true);
  });

  it('system 跟随系统', () => {
    expect(resolveDark('system', true)).toBe(true);
    expect(resolveDark('system', false)).toBe(false);
  });
});

describe('nextTheme', () => {
  it('三态循环：system → light → dark → system', () => {
    expect(nextTheme('system')).toBe('light');
    expect(nextTheme('light')).toBe('dark');
    expect(nextTheme('dark')).toBe('system');
  });
});

describe('themeLabel / themeIcon', () => {
  it('三种偏好各有文案与图标', () => {
    expect(themeLabel('system')).toBe('跟随系统');
    expect(themeLabel('light')).toBe('浅色');
    expect(themeLabel('dark')).toBe('深色');
    expect(themeIcon('system')).not.toBe(themeIcon('light'));
    expect(themeIcon('dark')).not.toBe(themeIcon('light'));
  });
});

describe('THEME_INIT_SCRIPT', () => {
  it('包含 storage key', () => {
    expect(THEME_INIT_SCRIPT).toContain(THEME_STORAGE_KEY);
  });

  it('包含 dark class 切换与 prefers-color-scheme 探测', () => {
    expect(THEME_INIT_SCRIPT).toContain("classList.toggle('dark'");
    expect(THEME_INIT_SCRIPT).toContain('prefers-color-scheme: dark');
  });

  it('同步设置 colorScheme，供原生控件（滚动条/表单）跟随', () => {
    expect(THEME_INIT_SCRIPT).toContain('colorScheme');
  });

  it('非法存储值回落到 system', () => {
    expect(THEME_INIT_SCRIPT).toContain("p='system'");
  });
});
