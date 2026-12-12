import type { Metadata } from 'next';
import { pageOpenGraph } from '@/lib/seo';
import { LegalPage, LegalSection } from '@/components/legal/LegalPage';
import { CookieSettingsLink } from '@/components/privacy/CookieSettingsLink';
import { getSettings } from '@/lib/data/cached';

const title = 'Privacy policy';
const description = 'What EstateNav collects when you browse, enquire or sign in, who handles it, and how to see, correct or delete it.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/privacy' },
  openGraph: pageOpenGraph('/privacy', title, description),
};

// Describes what the code does today. Update it when a form, cookie or outside service changes.
export default async function PrivacyPage() {
  const { contact, agent } = await getSettings();
  const email = <a href={`mailto:${contact.email}`}>{contact.email}</a>;
  return (
    <LegalPage title="Privacy policy" path="/privacy" updated="3 December 2026" intro="This page explains what EstateNav collects on this website, why, who handles it and the choices you have.">
      <LegalSection title="Who we are">
        <p>
          EstateNav is a property advisory in Bengaluru, run with a K-RERA registered real estate agent (registration {agent.reraNumber}). For anything about your data, write to {email} or call {contact.phoneDisplay}.
        </p>
      </LegalSection>

      <LegalSection title="What we collect">
        <ul>
          <li><strong>Enquiry forms:</strong> your name, mobile number, the type of request and the property you asked about. Email, preferred visit date and message are optional. We also keep the consent wording you saw, the time, and the campaign tags in the link that brought you here.</li>
          <li><strong>Welcome form:</strong> your name, mobile number, goal, region and budget, the page you were on, the consent wording and any campaign tags.</li>
          <li><strong>Account, if you sign in:</strong> your name, email address and wishlist. Sign-in is handled by Google Firebase. If you use Google sign-in, Google shares your basic profile with us.</li>
          <li><strong>Browsing, only if you accept in the cookie banner:</strong> pages and homes you view, searches, filters and similar actions, linked to a random ID stored in your browser. If you submit the welcome form, your details are saved under the same ID.</li>
          <li><strong>Calls, emails and WhatsApp:</strong> what you send us when you contact us that way. WhatsApp has its own privacy policy.</li>
        </ul>
        <p>Our hosting providers also process technical details, such as your IP address and browser type, to deliver the site and keep it secure.</p>
      </LegalSection>

      <LegalSection title="How we use it">
        <ul>
          <li>To answer your enquiry, arrange site visits and share prices or other details you ask for.</li>
          <li>To register your enquiry or visit with the developer of a project you are interested in.</li>
          <li>To keep your wishlist and, with your OK, suggest better matches.</li>
          <li>With your OK, to see which of our Google ads lead to enquiries.</li>
          <li>To keep the site working, prevent misuse and meet legal duties.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Cookies and Google Ads">
        <p>Essential browser storage keeps you signed in and remembers choices such as your cookie decision. It is always on.</p>
        <p>
          We use a Google tag to measure our ads. Until you choose &ldquo;Accept all&rdquo;, or save your choices with ad measurement on, Google&rsquo;s advertising and analytics cookies are switched off. The tag still loads, and Google may receive limited signals without cookies, such as the page visited, your IP address and browser details.
        </p>
        <p>If you accept, Google may set cookies and use them to link an ad click to an enquiry. We tell Google that an enquiry was made and its reference number. We do not send your name, phone number or message for this. Ad personalisation is switched off.</p>
        <p>
          You can change your choice at any time: <CookieSettingsLink className="inline font-semibold text-accent-ink underline underline-offset-4" />. Choosing essential only stops new browsing records and clears the interest profile in your browser. To delete records already saved with us, write to us. You can read{' '}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google uses this information</a>.
        </p>
      </LegalSection>

      <LegalSection title="Who handles your data">
        <p>We do not sell your details or pass them to other brokers. They are handled by:</p>
        <ul>
          <li><strong>The developer</strong> of a project you ask about, and its authorised channel partner, where needed to register your enquiry or visit.</li>
          <li><strong>Service providers:</strong> Google Firebase (database and sign-in), Vercel (hosting), EmailJS (enquiry alerts to our team), Cloudinary (photos) and Google Ads (ad measurement).</li>
          <li><strong>Authorities,</strong> where the law requires it.</li>
        </ul>
        <p>Some of these providers may process data outside India.</p>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <p>We keep your details for as long as we need them to handle your enquiry or account, and afterwards only where the law or a dispute requires it. You can ask us to delete them sooner.</p>
      </LegalSection>

      <LegalSection title="Your choices">
        <p>You can ask to see, correct or delete your data, or withdraw your consent, by writing to {email}. We may need to confirm that the request is from you. If we do not resolve a complaint, you may take it to the authority responsible under India&rsquo;s data protection law.</p>
      </LegalSection>

      <LegalSection title="Children">
        <p>This site is meant for adults. Please do not send us details if you are under 18.</p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>If we change this policy, we will update this page and the date at the top.</p>
      </LegalSection>
    </LegalPage>
  );
}
