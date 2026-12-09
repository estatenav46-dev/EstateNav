'use client';

import { useState } from 'react';
import { Check, Facebook, Link2, Linkedin } from 'lucide-react';
import { WhatsAppGlyph } from '@/components/contact/WhatsAppGlyph';
import { XLogo } from '@/components/ui/XLogo';

const btn =
  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink-muted transition-[color,border-color,transform] hover:-translate-y-px hover:border-accent hover:text-accent-ink active:scale-[0.96]';

/** Share a blog post on WhatsApp, LinkedIn, Facebook or X, or copy its link. */
export function ShareBar({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const targets = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`, icon: <WhatsAppGlyph size={18} /> },
    { label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icon: <Linkedin className="h-[18px] w-[18px]" aria-hidden="true" /> },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icon: <Facebook className="h-[18px] w-[18px]" aria-hidden="true" /> },
    { label: 'X', href: `https://x.com/intent/post?text=${t}&url=${u}`, icon: <XLogo className="h-[15px] w-[15px]" /> },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('Copy this link', url);
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-sm font-semibold text-ink-muted">Share</span>
      <ul className="flex items-center gap-2">
        {targets.map((s) => (
          <li key={s.label}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${s.label}`} title={`Share on ${s.label}`} className={btn}>
              {s.icon}
            </a>
          </li>
        ))}
        <li>
          <button type="button" onClick={copy} aria-label={copied ? 'Link copied' : 'Copy link'} title={copied ? 'Link copied' : 'Copy link'} className={btn}>
            {copied ? <Check className="h-[18px] w-[18px] text-accent-ink" aria-hidden="true" /> : <Link2 className="h-[18px] w-[18px]" aria-hidden="true" />}
          </button>
        </li>
      </ul>
      <span role="status" className="sr-only">{copied ? 'Link copied' : ''}</span>
    </div>
  );
}
