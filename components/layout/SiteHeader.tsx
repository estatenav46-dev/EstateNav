'use client';

import Image from 'next/image';
import { BrandWordmark } from '@/components/ui/BrandWordmark';
import { FramedImage } from '@/components/ui/FramedImage';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUpRight, Building2, ChevronDown, Heart, Menu, MessageCircle, Phone, Search, ShieldCheck } from 'lucide-react';
import { ListPropertyButton } from '@/components/layout/ListPropertyButton';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { LazySheet as Sheet } from '@/components/ui/LazySheet';
import { AccountPanel, UserMenu } from '@/components/auth/UserMenu';
import { NeedIcon, type NeedIconName } from '@/components/icons/NeedIcons';
import { shortlistStore, whatsAppTopicStore } from '@/lib/ui/stores';
import { WhatsAppGlyph } from '@/components/contact/WhatsAppGlyph';
import { useAuth } from '@/lib/auth/context';
import { LIST_PROPERTY_PATH, whatsAppLink } from '@/lib/contact';

export type HeaderMenu = {
  zones: { id: string; name: string; short: string; areas: string; count: number; cover: string | null }[];
  soon: string[];
  needs: { id: string; label: string; href: string; count: number; icon: NeedIconName }[];
  featured: { title: string; slug: string; place: string; price: string; cover: string } | null;
};

type HeaderProps = {
  phone: string;
  phoneDisplay: string;
  whatsapp: string;
  agentName: string;
  agentRera: string;
  menu: HeaderMenu;
};

const NAV = [
  { label: 'Apartments', href: '/properties?seg=residential' },
  { label: 'Plots', href: '/properties?seg=plot' },
  { label: 'Offices', href: '/properties?seg=commercial', wide: true },
  { label: 'New launches', href: '/properties?status=pre-launch,new-launch', widest: true },
  { label: 'Blog', href: '/blogs' },
];

function Wordmark() {
  return (
    // On narrow phones the lettering gives way, so the header never gets wider than the screen.
    // Phones show the building mark only; the lettering starts at the tablet layout.
    <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="EstateNav home">
      {/* The building mark in white on brand green: clear on the light header and, with a faint ring, on the dark one. */}
      <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full sm:h-10 sm:w-10 ring-1 ring-black/5 transition-transform duration-base ease-out group-hover:-translate-y-px dark:ring-white/20">
        <Image src="/logo-mark.png" alt="" width={40} height={40} className="h-full w-full" priority />
      </span>
      <BrandWordmark className="hidden h-[21px] w-[142px] text-accent dark:text-ink sm:inline-block" />
    </Link>
  );
}

function MegaMenu({ menu, onNavigate }: { menu: HeaderMenu; onNavigate: () => void }) {
  return (
    <div className="mx-auto grid max-w-container gap-8 px-8 pb-8 pt-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,3.2fr)_minmax(0,3.6fr)]">
      <div>
        <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink-muted">Explore by region</p>
        <ul className="stagger mt-3 grid grid-cols-2 gap-2.5">
          {menu.zones.map((z, i) => (
            <li key={z.id} style={{ '--i': i } as CSSProperties}>
              <Link href={`/properties?zone=${z.id}`} onClick={onNavigate} className="group relative flex h-[100px] overflow-hidden rounded-[14px] bg-forest text-white">
                {z.cover && <FramedImage src={z.cover} alt="" sizes="220px" quality={45} className="object-cover opacity-85 transition-[transform,opacity] duration-700 ease-out group-hover:scale-[1.03] group-hover:opacity-100" />}
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
                <span className="relative flex min-w-0 flex-1 flex-col justify-end p-3.5">
                  <span className="flex items-center gap-1.5 font-serif text-lg">
                    {z.name}
                    <ArrowUpRight className="h-4 w-4 opacity-0 transition-all duration-base group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                  </span>
                  <span className="block truncate text-xs text-white/75">{z.count} {z.count === 1 ? 'project' : 'projects'} · {z.areas}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {menu.soon.length > 0 && <p className="mt-3 text-xs text-ink-muted">{menu.soon.join(' and ')} Bengaluru: coming soon.</p>}
      </div>
      <div>
        <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink-muted">Browse by need</p>
        <ul className="stagger mt-3 grid gap-0.5">
          {menu.needs.map((n, i) => (
            <li key={n.id} style={{ '--i': i + 2 } as CSSProperties}>
              <Link href={n.href} onClick={onNavigate} className="group flex min-h-[44px] items-center gap-3 rounded-[12px] px-2 text-sm font-medium transition-colors hover:bg-surface-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-accent-ink transition-colors group-hover:bg-accent group-hover:text-accent-on">
                  <NeedIcon name={n.icon} className="h-[18px] w-[18px]" />
                </span>
                <span className="flex-1">{n.label}</span>
                <span className="tabular text-xs text-ink-muted">{n.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {menu.featured && (
        <a href={`/properties/${menu.featured.slug}`} target="_blank" rel="noopener noreferrer" onClick={onNavigate} className="group relative block min-h-[260px] overflow-hidden rounded-slide bg-forest text-white">
          <FramedImage src={menu.featured.cover} alt="" sizes="360px" quality={55} className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <span className="absolute left-4 top-4 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold ring-1 ring-white/20">Featured project</span>
          <span className="absolute inset-x-0 bottom-0 p-5">
            <span className="block font-serif text-2xl leading-tight">{menu.featured.title}</span>
            <span className="mt-1 block text-xs text-white/75">{menu.featured.place}</span>
            <span className="mt-3 flex items-center justify-between">
              <span className="font-semibold">{menu.featured.price}*</span>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-forest transition-transform duration-base group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </span>
          </span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </div>
  );
}

export function SiteHeader({ phone, phoneDisplay, whatsapp, menu }: HeaderProps) {
  const pathname = usePathname();
  const [compact, setCompact] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [mega, setMega] = useState(false);
  const shortlist = shortlistStore.useValue();
  const topic = whatsAppTopicStore.useValue();
  const { user } = useAuth();
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>();
  const megaRef = useRef<HTMLDivElement>(null);
  const tel = `tel:${phone.replace(/[^0-9+]/g, '')}`;
  // On a project page this carries the project's enquiry; elsewhere a general hello.
  const waHref = whatsAppLink(topic ?? `Hi EstateNav, I'm browsing the site and have a question.`, whatsapp);
  const waLabel = topic ? 'Enquire about this project on WhatsApp' : 'Chat with EstateNav on WhatsApp';

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setCompact(window.scrollY > 80));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    setDrawer(false);
    setMega(false);
  }, [pathname]);

  useEffect(() => {
    if (!mega) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMega(false);
    const onDown = (e: PointerEvent) => !megaRef.current?.contains(e.target as Node) && setMega(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [mega]);

  if (pathname?.startsWith('/admin')) return null;

  const hover = (open: boolean) => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setMega(open), open ? 90 : 220);
  };
  const toSearch = () => {
    if (pathname !== '/') return;
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    window.setTimeout(() => document.getElementById('hero-search-input')?.focus({ preventScroll: true }), 450);
  };

  return (
    <header className="site-header sticky top-0 z-50 h-header" data-compact={compact}>
      <div aria-hidden="true" className="absolute inset-0 bg-bg transition-opacity duration-base" style={{ opacity: compact || mega ? 0 : 1 }} />
      <div aria-hidden="true" className={`site-header__chrome absolute inset-0 border-b border-line bg-bg/90 backdrop-blur-md ${mega ? '!opacity-100' : ''}`} />
      <div ref={megaRef} onPointerLeave={(e) => e.pointerType === 'mouse' && hover(false)}>
        <div className="site-header__inner relative mx-auto flex h-header max-w-container items-center gap-2 px-4 sm:px-6 lg:gap-4 lg:px-8">
          <Wordmark />

          <nav aria-label="Primary" className="hidden min-w-0 flex-1 items-center lg:flex">
            <button
              type="button"
              aria-expanded={mega}
              aria-controls="mega-menu"
              onClick={() => setMega((v) => !v)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && hover(true)}
              className={`group inline-flex h-11 items-center gap-1 rounded-full px-4 text-sm font-semibold transition-colors ${mega ? 'bg-ink text-bg' : 'text-ink hover:bg-surface-2'}`}
            >
              Explore
              <ChevronDown className={`h-4 w-4 transition-transform duration-slow ease-out ${mega ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onPointerEnter={() => hover(false)}
                className={`group relative h-11 items-center whitespace-nowrap rounded-full px-2.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink ${'widest' in item ? 'hidden min-[1360px]:inline-flex' : 'wide' in item ? 'hidden xl:inline-flex' : 'inline-flex'}`}
              >
                {item.label}
                <span aria-hidden="true" className="absolute inset-x-3 bottom-2 h-px origin-left scale-x-0 bg-ink transition-transform duration-slow ease-out group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1">
            {pathname === '/' ? (
              <button type="button" onClick={toSearch} className="hidden h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-2 sm:inline-flex" aria-label="Search homes">
                <Search className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
              </button>
            ) : (
              <Link href="/properties" className="hidden h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-2 sm:inline-flex" aria-label="Search homes">
                <Search className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
              </Link>
            )}
            <a href={waHref} target="_blank" rel="noopener noreferrer" data-track="cta" data-track-kind="whatsapp-header" aria-label={waLabel} title="WhatsApp" className="hidden h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-surface-2 sm:inline-flex">
              <WhatsAppGlyph size={24} />
            </a>
            <Link
              href="/shortlist"
              className="relative hidden h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-2 sm:inline-flex"
              aria-label={`Wishlist${shortlist.length ? `, ${shortlist.length} saved` : ''}`}
            >
              <Heart className={`h-[18px] w-[18px] ${user && shortlist.length ? 'fill-accent text-accent' : ''}`} strokeWidth={1.9} aria-hidden="true" />
              {shortlist.length > 0 && (
                <span
                  key={shortlist.length}
                  className="heart-pop absolute right-0.5 top-0.5 min-w-[18px] rounded-full bg-accent px-1 text-center text-[10px] font-bold leading-[18px] text-accent-on ring-2 ring-bg"
                >
                  {shortlist.length}
                </span>
              )}
            </Link>
            <ThemeToggle className="hidden !h-11 !w-11 !rounded-full sm:inline-flex" />
            <div className="ml-1 inline-flex max-sm:ml-1.5">
              <UserMenu compact />
            </div>
            <div className="ml-1 max-sm:order-first max-sm:ml-0">
              <ListPropertyButton whatsapp={whatsapp} />
            </div>
            <Link href="/contact?intent=site-visit" className="btn-primary ml-1 hidden min-h-[44px] px-4 xl:inline-flex">
              Book a site visit <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button type="button" onClick={() => setDrawer(true)} className="-mr-1.5 ml-0.5 inline-flex h-10 w-9 items-center justify-center rounded-full text-ink transition-transform active:scale-[0.94] sm:ml-1 sm:mr-0 sm:h-11 sm:w-11 sm:bg-ink sm:text-bg lg:hidden" aria-label="Open menu" aria-expanded={drawer}>
              <Menu className="h-[22px] w-[22px] sm:h-5 sm:w-5" strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        </div>

        {mega && (
          <div id="mega-menu" className="mega-in absolute inset-x-0 top-full hidden border-b border-line bg-bg shadow-[0_40px_80px_-40px_rgb(var(--shadow)/0.45)] lg:block">
            <MegaMenu menu={menu} onNavigate={() => setMega(false)} />
          </div>
        )}
      </div>
      <span data-scroll-progress aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-accent" style={{ transform: 'scaleX(0)' }} />

      <Sheet open={drawer} onOpenChange={setDrawer} direction="right" title="Menu" className="max-w-[440px]">
        {/* Any link closes the menu. Closing on a route change alone misses links that only change
            the query (North, Plots… while already on /properties), which left the menu covering the page. */}
        <div
          className="stagger space-y-6"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a[href]')) setDrawer(false);
          }}
        >
          {/* Account first: signed in shows who you are, otherwise one Login button. Then the
              two things people come back for: their wishlist and listing a property. */}
          <section style={{ '--i': 0 } as CSSProperties} className="space-y-2.5">
            <AccountPanel />
            <div className="grid grid-cols-2 gap-2">
              <Link href="/shortlist" className="flex min-h-[52px] items-center gap-2.5 rounded-[14px] border border-line bg-surface px-3 text-sm font-semibold">
                <Heart className={`h-[18px] w-[18px] shrink-0 ${shortlist.length ? 'fill-accent text-accent' : 'text-accent-ink'}`} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">Wishlist</span>
                {shortlist.length > 0 && <span className="rounded-full bg-accent px-1.5 text-xs font-semibold leading-5 text-accent-on">{shortlist.length}</span>}
              </Link>
              <Link href={LIST_PROPERTY_PATH} className="relative flex min-h-[52px] items-center gap-2.5 rounded-[14px] border border-line bg-surface px-3 text-sm font-semibold">
                <Building2 className="h-[18px] w-[18px] shrink-0 text-accent-ink" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">List property</span>
                <span className="absolute -top-2 right-2 rounded bg-brass px-1 text-[9px] font-bold uppercase leading-4 tracking-wide text-white ring-2 ring-bg">Free</span>
              </Link>
            </div>
          </section>
          <section style={{ '--i': 1 } as CSSProperties}>
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink-muted">Regions</p>
            {/* One sideways row: swipe for more regions. */}
            <ul className="no-scrollbar mt-2 flex snap-x gap-2 overflow-x-auto pb-1">
              {menu.zones.map((z) => (
                <li key={z.id} className="w-[44%] shrink-0 snap-start">
                  <Link href={`/properties?zone=${z.id}`} className="relative flex h-24 overflow-hidden rounded-[14px] bg-forest text-white">
                    {z.cover && <FramedImage src={z.cover} alt="" sizes="200px" quality={40} className="object-cover opacity-75" />}
                    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/10" />
                    <span className="relative mt-auto p-3">
                      <span className="block font-serif text-lg leading-tight">{z.short}</span>
                      <span className="block text-[11px] text-white/75">{z.count} {z.count === 1 ? 'project' : 'projects'}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section style={{ '--i': 2 } as CSSProperties}>
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink-muted">Browse</p>
            <ul className="mt-1 divide-y divide-line">
              {menu.needs.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} className="flex min-h-[52px] items-center gap-3 text-base font-medium">
                    <NeedIcon name={n.icon} className="h-5 w-5 text-accent-ink" />
                    <span className="flex-1">{n.label}</span>
                    <span className="text-xs text-ink-muted">{n.count}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/contact" className="flex min-h-[52px] items-center gap-3 text-base font-medium">
                  <MessageCircle className="h-5 w-5 text-accent-ink" aria-hidden="true" />
                  <span className="flex-1">Contact</span>
                </Link>
              </li>
            </ul>
          </section>
          <section style={{ '--i': 3 } as CSSProperties} className="space-y-2">
            <Link href="/contact?intent=site-visit" className="btn-primary w-full">
              Book a site visit <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <a href={whatsAppLink(`Hi EstateNav, I'm browsing the site and would like some advice.`, whatsapp)} target="_blank" rel="noopener noreferrer" className="btn-secondary px-3">
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
              </a>
              <a href={tel} className="btn-secondary px-3">
                <Phone className="h-4 w-4" aria-hidden="true" /> Call
              </a>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <p className="text-sm text-ink-muted">Theme</p>
              <ThemeToggle />
            </div>
            <p className="flex items-start gap-2 pt-1 text-xs leading-relaxed text-ink-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" aria-hidden="true" />
              <span>
                K-RERA registered agent · direct-developer pricing
              </span>
            </p>
          </section>
        </div>
      </Sheet>
    </header>
  );
}
