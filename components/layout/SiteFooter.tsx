import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Facebook, Instagram, Linkedin, MessageCircle, Phone, ShieldCheck, Youtube } from 'lucide-react';
import type { Corridor, SiteSettings } from '@/lib/data/types';
import { whatsAppLink } from '@/lib/contact';
import { ZONES } from '@/lib/regions';
import { CookieSettingsLink } from '@/components/privacy/CookieSettingsLink';
import { BackToTop, FooterCta } from './FooterBits';

// Each link goes to its search page (/bangalore/…) when that page exists, else to the explore filter.
const TYPES = [
  { label: 'Apartments', page: '/bangalore/flats', href: '/properties?seg=residential' },
  { label: 'Plots', page: '/bangalore/plots', href: '/properties?seg=plot' },
  { label: 'Villas', page: '/bangalore/villas', href: '/properties?ptype=villa,row-house,villament' },
  { label: 'Offices', page: '/bangalore/offices', href: '/properties?seg=commercial' },
  { label: 'New launches', page: '/bangalore/new-launch-projects', href: '/properties?status=pre-launch,new-launch' },
  { label: 'Ready to move', page: '/bangalore/ready-to-move-flats', href: '/properties?pos=ready' },
];

// X's mark isn't in lucide, so it is drawn here.
function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  );
}

const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/estatenav/', Icon: Instagram, size: 'h-[18px] w-[18px]' },
  { label: 'YouTube', href: 'https://www.youtube.com/@EstateNav', Icon: Youtube, size: 'h-[18px] w-[18px]' },
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61596448070367', Icon: Facebook, size: 'h-[18px] w-[18px]' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/144123311/', Icon: Linkedin, size: 'h-[18px] w-[18px]' },
  { label: 'X', href: 'https://x.com/EstateNAV', Icon: XLogo, size: 'h-[15px] w-[15px]' },
];

export type FooterSearch = { label: string; path: string };

const link = 'inline-flex min-h-[40px] items-center text-[rgb(var(--on-night)/0.72)] transition-colors hover:text-[rgb(var(--on-night))] lg:min-h-[34px]';
const heading = 'text-2xs font-semibold uppercase tracking-[0.16em] text-brass';

// Statutory footer. The agent block, registration number, validity and the portal
// disclosure are mandatory on every public page.
export function SiteFooter({ settings, corridors, pages = [], searches = [] }: { settings: SiteSettings; corridors: Corridor[]; pages?: string[]; searches?: FooterSearch[] }) {
  const { agent, contact } = settings;
  const has = new Set(pages);
  const to = (page: string, fallback: string) => (has.has(page) ? page : fallback);
  const live = ZONES.filter((z) => z.available);
  const soon = ZONES.filter((z) => !z.available);

  return (
    <footer className="relative overflow-hidden bg-[rgb(var(--night))] pb-24 pt-12 text-sm text-[rgb(var(--on-night))] md:pb-0 md:pt-16">
      <div className="relative mx-auto max-w-container px-4 sm:px-6 lg:px-8">
        <FooterCta agentName={agent.name} whatsapp={contact.whatsapp} />

        <div className="grid grid-cols-2 gap-x-6 gap-y-8 pt-10 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] lg:gap-8">
          <div className="col-span-2 space-y-5 sm:col-span-3 lg:col-span-1">
            <p className="flex items-center gap-3 font-serif text-[1.75rem] leading-none">
              <Image src="/logo-mark.png" alt="" width={44} height={44} className="h-11 w-11 rounded-full ring-1 ring-white/20" />
              EstateNav
            </p>
            <p className="max-w-xs leading-relaxed text-[rgb(var(--on-night)/0.65)]">
              A small, verified catalogue of Bengaluru homes, plots and workspaces, at direct-developer pricing with no buyer brokerage.
            </p>
            <div className="flex flex-col gap-1">
              <a href={`tel:${contact.phone.replace(/[^0-9+]/g, '')}`} className={`${link} gap-2 font-mono`}>
                <Phone className="h-4 w-4 text-brass" aria-hidden="true" /> {contact.phoneDisplay}
              </a>
              <a href={whatsAppLink(`Hi EstateNav, I'm browsing the site and would like some advice.`, contact.whatsapp)} target="_blank" rel="noopener noreferrer" className={`${link} gap-2`}>
                <MessageCircle className="h-4 w-4 text-brass" aria-hidden="true" /> Connect with dedicated area advisor
              </a>
            </div>
            <ul aria-label="EstateNav on social media" className="flex flex-wrap gap-2.5 pt-1">
              {SOCIALS.map(({ label, href, Icon, size }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`EstateNav on ${label}`}
                    title={label}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[rgb(var(--on-night)/0.75)] ring-1 ring-[rgb(var(--on-night)/0.18)] transition-[color,background-color,transform,box-shadow] hover:-translate-y-px hover:bg-brass/10 hover:text-brass hover:ring-brass/50"
                  >
                    <Icon className={size} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Regions">
            <p className={heading}>Regions</p>
            <ul className="mt-3 grid">
              <li>
                <Link href="/bangalore" className={link}>All of Bengaluru</Link>
              </li>
              {live.map((z) => (
                <li key={z.id}>
                  <Link href={to(`/bangalore/${z.id}-bangalore`, `/properties?zone=${z.id}`)} className={link}>{z.name}</Link>
                </li>
              ))}
              {soon.map((z) => (
                <li key={z.id} className="inline-flex min-h-[36px] items-center gap-2 text-[rgb(var(--on-night)/0.4)]">
                  {z.name} <span className="rounded-full px-1.5 text-[10px] ring-1 ring-[rgb(var(--on-night)/0.2)]">Soon</span>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Property types">
            <p className={heading}>Property types</p>
            <ul className="mt-3 grid">
              {TYPES.map((t) => (
                <li key={t.href}>
                  <Link href={to(t.page, t.href)} className={link}>{t.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Help">
            <p className={heading}>Help</p>
            <ul className="mt-3 grid">
              <li>
                <Link href="/contact" className={link}>Contact us</Link>
              </li>
              <li>
                <Link href="/contact?intent=site-visit" className={link}>Book a site visit</Link>
              </li>
              <li>
                <Link href="/shortlist" className={link}>Your wishlist</Link>
              </li>
              <li>
                <Link href="/blogs" className={link}>Blog &amp; guides</Link>
              </li>
              <li>
                <a href="/sitemap.xml" className={link}>Sitemap</a>
              </li>
              <li>
                <Link href="/privacy" className={link}>Privacy policy</Link>
              </li>
              <li>
                <Link href="/terms" className={link}>Terms of use</Link>
              </li>
              <li>
                <CookieSettingsLink className={link} />
              </li>
            </ul>
          </nav>
        </div>

        {corridors.length > 0 && (
          // Areas flow into several short columns instead of one long list.
          <nav aria-label="Areas" className="mt-10">
            <p className={heading}>Areas</p>
            <ul className="mt-3 columns-2 gap-x-6 sm:columns-3 lg:columns-5 lg:gap-x-8">
              {corridors.map((c) => (
                <li key={c.id} className="break-inside-avoid">
                  <Link href={to(`/bangalore/${c.slug}`, `/properties?corridor=${c.id}`)} className={`${link} py-1 leading-snug`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {searches.length > 0 && (
          <nav aria-label="Popular searches" className="mt-10">
            <p className={heading}>Popular searches in Bangalore</p>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
              {searches.map((s) => (
                <li key={s.path}>
                  <Link href={s.path} className={link}>{s.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="mt-10 grid gap-4 border-y border-[rgb(var(--on-night)/0.12)] py-6 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-6">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brass/15 text-brass">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[rgb(var(--on-night)/0.5)]">RERA Registered Agent</dt>
              <dd className="mt-0.5 font-semibold">{agent.name}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-[rgb(var(--on-night)/0.5)]">K-RERA registration</dt>
              <dd className="mt-0.5 break-all font-mono text-xs">{agent.reraNumber}</dd>
            </div>
            <div>
              <dt className="text-xs text-[rgb(var(--on-night)/0.5)]">Validity</dt>
              <dd className="mt-0.5 font-mono text-xs">
                {agent.validFrom} to {agent.validTo}
              </dd>
            </div>
          </dl>
          <a href={agent.verifyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1.5 justify-self-start rounded-[var(--radius)] px-4 text-sm font-semibold text-brass ring-1 ring-brass/40 transition-[background-color,transform] hover:-translate-y-px hover:bg-brass/10">
            Verify on K-RERA <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-6 max-w-4xl space-y-2 text-xs leading-relaxed text-[rgb(var(--on-night)/0.55)]">
          <h2 className="text-sm font-semibold text-[rgb(var(--on-night)/0.9)]">Disclaimer</h2>
          <p className="text-[rgb(var(--on-night)/0.75)]">{settings.disclaimers.portal}</p>
          <p>{settings.disclaimers.listing}</p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[rgb(var(--on-night)/0.12)] pt-5 text-xs text-[rgb(var(--on-night)/0.55)]">
          <span>© {new Date().getFullYear()} EstateNav · Bengaluru</span>
          <BackToTop />
        </div>
      </div>

      <div aria-hidden="true" className="relative mt-6 hidden h-[7.5vw] overflow-hidden md:block">
        <p className="select-none whitespace-nowrap text-center font-serif text-[12vw] font-normal leading-[0.9] tracking-[-0.04em] text-[rgb(var(--on-night)/0.06)]">
          EstateNav
        </p>
      </div>
    </footer>
  );
}
