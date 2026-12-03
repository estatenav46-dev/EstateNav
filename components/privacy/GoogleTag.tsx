import { GOOGLE_TAG_ID, googleConsent } from '@/lib/googleAds';

// Google tag for the <head>. Google's cookies stay off until the visitor accepts in the cookie
// banner, which then calls updateGoogleConsent (see setConsent in lib/ui/visitor.ts).
export function GoogleTag() {
  if (process.env.VERCEL_ENV !== 'production') return null;
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',${JSON.stringify(googleConsent(false))});
gtag('js',new Date());
gtag('config','${GOOGLE_TAG_ID}');`,
        }}
      />
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`} />
    </>
  );
}
