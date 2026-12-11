import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'EstateNav',
    short_name: 'EstateNav',
    description: 'Verified Bengaluru homes, plots & workspaces',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#12352b',
    icons: [
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
