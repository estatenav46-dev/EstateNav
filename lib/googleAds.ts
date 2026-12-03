// Google Ads tag and enquiry conversion. The tag is only on the live site (see GoogleTag), so local
// work, tests and preview deployments never report to the Ads account.
export const GOOGLE_TAG_ID = 'GTM-5GKS68VK';
const ENQUIRY_CONVERSION = 'AW-18601881015/1SK9CKfsycEdELfbiKZF';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** Google consent values for the visitor's cookie choice. Ads are measured, never personalised. */
export const googleConsent = (allowed: boolean) => {
  const state = allowed ? 'granted' : 'denied';
  return { ad_storage: state, ad_user_data: state, analytics_storage: state, ad_personalization: 'denied' };
};

export const updateGoogleConsent = (allowed: boolean) => window.gtag?.('consent', 'update', googleConsent(allowed));

/** Call once when an enquiry has been saved. The id stops Google counting the same one twice. */
export function reportEnquiryConversion(id?: string) {
  window.gtag?.('event', 'conversion', { send_to: ENQUIRY_CONVERSION, value: 1.0, currency: 'INR', ...(id ? { transaction_id: id } : {}) });
}
