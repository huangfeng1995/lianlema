import type { MetadataRoute } from 'next';

// 单色图标：Next.js 约定式 app/icon.svg 会自动注册，无需在 manifest 里列多尺寸。
export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '练了吗',
    short_name: '练了吗',
    description: '习惯打卡与游戏化目标管理',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fafafa',
    theme_color: '#fafafa',
    lang: 'zh-CN',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
