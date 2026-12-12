import type { Metadata } from 'next';
import { pageOpenGraph } from '@/lib/seo';
import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/legal/LegalPage';
import { getSettings } from '@/lib/data/cached';

const title = 'Terms of use';
const description = 'The terms for using EstateNav: what our listings are, what to verify before you buy, and how enquiries work.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/terms' },
  openGraph: pageOpenGraph('/terms', title, description),
};

export default async function TermsPage() {
  const { contact, agent, disclaimers } = await getSettings();
  return (
    <LegalPage title="Terms of use" path="/terms" updated="3 December 2026" intro="These terms apply when you use the EstateNav website. If you do not agree with them, please do not use the site.">
      <LegalSection title="What EstateNav is">
        <p>{disclaimers.portal}</p>
        <p>
          We help people find and compare property in Bengaluru and put them in touch with developers. We work with a K-RERA registered real estate agent, registration {agent.reraNumber}, which you can{' '}
          <a href={agent.verifyUrl} target="_blank" rel="noopener noreferrer">check on the Karnataka RERA portal</a>.
        </p>
      </LegalSection>

      <LegalSection title="Listings and prices">
        <p>{disclaimers.listing}</p>
        <p>Photos, plans and artist&rsquo;s impressions come from developers and other sources and may differ from what is built. Sizes, possession dates and amenities can change. Nothing on this site is an offer or a contract to sell, and a listing does not reserve a home.</p>
      </LegalSection>

      <LegalSection title="Calculators, travel times and guides">
        <p>{disclaimers.costs}</p>
        <p>{disclaimers.commute}</p>
        <p>Blogs and guides are general information, not legal, tax or financial advice. Please take professional advice before you commit.</p>
      </LegalSection>

      <LegalSection title="Enquiries and site visits">
        <p>When you send an enquiry, you ask us to contact you about it by phone, WhatsApp or email, and to register it with the developer where needed. Please give accurate details and only your own, or those of someone who has agreed.</p>
        <p>Site visits depend on the developer&rsquo;s availability. Any booking, payment or agreement is between you and the developer or seller, under their documents.</p>
      </LegalSection>

      <LegalSection title="Fees">
        <p>Buyers pay EstateNav no brokerage on the developer projects listed here. We may be paid by the developer if you buy.</p>
      </LegalSection>

      <LegalSection title="Using the site">
        <ul>
          <li>Keep your sign-in details private.</li>
          <li>Do not send false enquiries, copy listings in bulk, or try to disrupt or break into the site.</li>
          <li>Text and design belong to EstateNav. Developer names, logos, photos and plans belong to their owners.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Other websites">
        <p>We link to other sites, such as developers, K-RERA and WhatsApp. We do not control them and are not responsible for their content.</p>
      </LegalSection>

      <LegalSection title="Our responsibility">
        <p>We try to keep the site accurate and available but cannot guarantee it. As far as the law allows, we are not responsible for losses caused by relying on listing information without verifying it. Nothing here limits rights you have under RERA, consumer law or any other law that cannot be excluded.</p>
      </LegalSection>

      <LegalSection title="Privacy">
        <p>Our <Link href="/privacy">privacy policy</Link> explains how we handle your details.</p>
      </LegalSection>

      <LegalSection title="Law and changes">
        <p>Indian law applies to these terms, and the courts in Bengaluru have jurisdiction, subject to any right you have to go elsewhere. We may update these terms; the date at the top shows the latest version.</p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Write to <a href={`mailto:${contact.email}`}>{contact.email}</a> or call {contact.phoneDisplay}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
