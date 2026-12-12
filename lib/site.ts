export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://estatenav.in').replace(/\/$/, '');
export const SITE_NAME = 'EstateNav';

export const absoluteUrl = (path = '/') => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

/** Stable ids that tie the JSON-LD on every page to one EstateNav organisation and website. */
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** EstateNav's official social profiles (footer icons and JSON-LD `sameAs`). */
export const SOCIAL_PROFILES = {
  instagram: 'https://www.instagram.com/estatenav/',
  youtube: 'https://www.youtube.com/@EstateNav',
  facebook: 'https://www.facebook.com/profile.php?id=61596448070367',
  linkedin: 'https://www.linkedin.com/company/144123311/',
  x: 'https://x.com/EstateNAV',
} as const;

export const X_HANDLE = '@EstateNAV';

/** Only real production deployments may be indexed; Vercel previews and local builds may not. */
export const INDEXABLE = process.env.VERCEL ? process.env.VERCEL_ENV === 'production' : process.env.NODE_ENV === 'production';
