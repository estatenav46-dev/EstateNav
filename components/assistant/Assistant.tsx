'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BotMessageSquare, RotateCcw, SendHorizontal, X } from 'lucide-react';
import type { AssistantReply } from '@/lib/assistant/answer';
import { compareStore, shortlistStore } from '@/lib/ui/stores';

// "Ask EstateNav": a chat panel that answers from the published listings, blog and site
// settings (app/api/assistant). It sits above the WhatsApp button; the conversation survives
// page changes in this tab.

type Message = { from: 'you'; text: string } | { from: 'bot'; reply: AssistantReply };

const STARTERS = ['3 BHK under ₹1.5 Cr', 'Ready to move homes', 'New launches in North Bengaluru', 'Homes near Manyata Tech Park', 'Plots for sale', 'Is there any brokerage?', 'Talk to an advisor'];
const PROJECT_STARTERS = ['Price of this project', 'When is possession?', 'K-RERA number', 'Book a site visit'];
const STORE = 'estatenav:assistant';

const welcome = (project: boolean): Message => ({
  from: 'bot',
  reply: {
    text: project
      ? 'Hi! Ask me about this project, or search for others by budget, BHK, area or tech park.'
      : 'Hi! I can find projects by budget, BHK, area or tech park, and answer questions about any listing. Tap a question or type your own.',
    suggestions: project ? [...PROJECT_STARTERS, ...STARTERS.slice(0, 2)] : STARTERS,
  },
});

export function Assistant() {
  const pathname = usePathname() ?? '';
  const shortlist = shortlistStore.useValue();
  const compare = compareStore.useValue();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const project = /^\/properties\/[^/]+$/.test(pathname);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE);
      if (saved) setMessages(JSON.parse(saved));
    } catch {
      /* private mode */
    }
  }, []);
  useEffect(() => {
    try {
      if (messages.length) sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-30)));
    } catch {
      /* private mode */
    }
  }, [messages]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy, open]);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => field.current?.focus({ preventScroll: true }), 150);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    // Phones get the whole screen; stop the page behind from scrolling.
    const phone = window.matchMedia('(max-width: 639px)').matches;
    if (phone) document.documentElement.style.overflow = 'hidden';
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  }, [open]);
  // Following a link inside the panel closes it on phones, where it covers the page.
  useEffect(() => {
    if (window.matchMedia('(max-width: 639px)').matches) setOpen(false);
  }, [pathname]);

  if (pathname.startsWith('/admin')) return null;

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setInput('');
    setMessages((m) => [...(m.length ? m : [welcome(project)]), { from: 'you', text: q }]);
    setBusy(true);
    try {
      const res = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, page: pathname }) });
      const data = await res.json();
      const reply: AssistantReply = res.ok ? data : { text: data?.error ?? 'Something went wrong. Please try again.' };
      setMessages((m) => [...m, { from: 'bot', reply }]);
    } catch {
      setMessages((m) => [...m, { from: 'bot', reply: { text: "I couldn't reach the server. Check your connection and try again." } }]);
    } finally {
      setBusy(false);
    }
  }

  const shown = messages.length ? messages : [welcome(project)];
  const trayUp = (shortlist.length > 0 && pathname !== '/shortlist') || compare.length > 0;
  // Above the WhatsApp button (which phones don't show on project pages).
  const launcherBottom = project
    ? 'bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] lg:bottom-[6.25rem]'
    : trayUp
      ? 'bottom-[calc(env(safe-area-inset-bottom)+12.75rem)] md:bottom-[6.25rem]'
      : 'bottom-[calc(env(safe-area-inset-bottom)+8.25rem)] md:bottom-[6.25rem]';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ask EstateNav: chat with our assistant"
        aria-expanded={open}
        data-track="cta"
        data-track-kind="assistant-open"
        className={`group fixed right-3 z-40 flex items-center gap-3 transition-[bottom,transform,opacity] duration-base hover:-translate-y-0.5 md:right-6 ${launcherBottom} ${open ? 'pointer-events-none opacity-0' : ''}`}
      >
        <span className="pointer-events-none hidden whitespace-nowrap rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-bg opacity-0 shadow-lg transition-opacity duration-base group-hover:opacity-100 group-focus-visible:opacity-100 md:block">
          Ask EstateNav
        </span>
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-forest text-forest-on shadow-[0_10px_24px_-10px_rgb(0_0_0/0.55)] ring-1 ring-black/10 md:h-14 md:w-14">
          <BotMessageSquare className="h-5 w-5 md:h-6 md:w-6" strokeWidth={1.75} aria-hidden="true" />
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 md:h-3.5 md:w-3.5 rounded-full bg-brass ring-2 ring-bg" aria-hidden="true" />
        </span>
      </button>

      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Ask EstateNav"
          className="fixed inset-0 z-[70] flex flex-col bg-bg sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(680px,calc(100dvh-3rem))] sm:w-[400px] sm:overflow-hidden sm:rounded-card sm:border sm:border-line sm:shadow-[0_30px_70px_-20px_rgb(0_0_0/0.45)]"
        >
          <header className="flex items-center gap-3 border-b border-line bg-forest px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-forest-on sm:pt-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
              <BotMessageSquare className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-lg leading-tight">Ask EstateNav</p>
              <p className="truncate text-xs text-forest-on/70">Answers from our verified listings</p>
            </div>
            {messages.length > 1 && (
              <button type="button" onClick={() => { setMessages([]); sessionStorage.removeItem(STORE); }} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Start a new chat" title="New chat">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close chat">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          <div ref={list} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
            {shown.map((m, i) =>
              m.from === 'you' ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-ink px-3.5 py-2 text-sm text-bg">
                  {m.text}
                </p>
              ) : (
                <Reply key={i} reply={m.reply} onAsk={ask} last={i === shown.length - 1} />
              ),
            )}
            {busy && (
              <p className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-surface px-4 py-3 ring-1 ring-line" aria-label="Looking that up">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted" style={{ animationDelay: `${d * 120}ms` }} />
                ))}
              </p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-2 border-t border-line bg-surface px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3"
          >
            <label className="sr-only" htmlFor="assistant-input">Your question</label>
            <input
              id="assistant-input"
              ref={field}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={300}
              autoComplete="off"
              placeholder="e.g. 2 BHK in Whitefield under 1 Cr"
              className="field min-h-[48px] flex-1 rounded-full px-4 text-[16px] sm:text-sm"
            />
            <button type="submit" disabled={!input.trim() || busy} className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest text-forest-on transition-opacity disabled:opacity-40" aria-label="Send">
              <SendHorizontal className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

function Reply({ reply, onAsk, last }: { reply: AssistantReply; onAsk: (q: string) => void; last: boolean }) {
  return (
    <div className="max-w-[92%] space-y-2.5">
      <p className="w-fit rounded-2xl rounded-bl-md bg-surface px-3.5 py-2.5 text-sm leading-relaxed ring-1 ring-line">{reply.text}</p>

      {reply.facts && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 rounded-xl bg-surface px-3.5 py-3 text-[13px] ring-1 ring-line">
          {reply.facts.map((f) => (
            <div key={f.label} className="contents">
              <dt className="text-ink-muted">{f.label}</dt>
              <dd className="min-w-0 break-words font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {reply.cards && (
        <ul className="space-y-2">
          {reply.cards.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="flex gap-3 rounded-xl bg-surface p-2 ring-1 ring-line transition-shadow hover:ring-ink/30">
                <span className="relative h-[72px] w-[88px] shrink-0 overflow-hidden rounded-lg bg-surface-2">
                  {c.image && <Image src={c.image} alt="" fill sizes="88px" quality={50} className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1 py-0.5">
                  <span className="line-clamp-1 font-serif text-[15px] leading-snug">{c.title}</span>
                  <span className="block truncate text-xs text-ink-muted">{c.place}</span>
                  <span className="mt-0.5 block text-[13px] font-semibold">{c.price}</span>
                  {c.meta && <span className="block truncate text-xs text-ink-muted">{c.meta}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {reply.actions && reply.actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {reply.actions.map((a) =>
            a.external ? (
              <a key={a.label} href={a.href} target={a.href.startsWith('tel:') ? undefined : '_blank'} rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-forest px-3.5 text-[13px] font-semibold text-forest-on">
                {a.label} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <Link key={a.label} href={a.href} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ink/80 bg-bg px-3.5 text-left text-[13px] font-semibold leading-tight">
                {a.label}
              </Link>
            ),
          )}
        </div>
      )}

      {last && reply.suggestions && (
        <div className="flex flex-wrap gap-2 pt-1">
          {reply.suggestions.map((s) => (
            <button key={s} type="button" onClick={() => onAsk(s)} className="chip min-h-[40px] px-3.5 text-[13px] font-medium">
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
