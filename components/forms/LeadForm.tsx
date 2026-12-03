'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import { submitEnquiry } from '@/app/actions/enquiries';
import { leadFieldsSchema } from '@/lib/data/schemas';
import type { EnquiryIntent, EnquirySource } from '@/lib/data/types';
import { reportEnquiryConversion } from '@/lib/googleAds';
import { whatsAppLink } from '@/lib/contact';
import { INTENT_LABEL } from '@/lib/property';
import { Stamp } from './Stamp';

export type ConsentInfo = { text: string; version: string; privacyNote: string };

type Props = {
  consent: ConsentInfo;
  source: EnquirySource;
  whatsapp: string;
  advisorName: string;
  property?: { slug: string; title: string } | null;
  intent?: EnquiryIntent;
  intentChoices?: EnquiryIntent[];
  variant?: 'full' | 'compact' | 'inline';
  submitLabel?: string;
  messagePlaceholder?: string;
  defaultMessage?: string;
};

type Fields = z.input<typeof leadFieldsSchema>;


function readUtm() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fresh = { source: params.get('utm_source'), medium: params.get('utm_medium'), campaign: params.get('utm_campaign') };
    if (fresh.source || fresh.medium || fresh.campaign) {
      sessionStorage.setItem('estatenav:utm', JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(sessionStorage.getItem('estatenav:utm') || 'null') ?? { source: null, medium: null, campaign: null };
  } catch {
    return { source: null, medium: null, campaign: null };
  }
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink">
        {label}
        {hint && <span className="ml-1 font-normal text-ink-muted">{hint}</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function LeadForm({ consent, source, whatsapp, advisorName, property, intent = 'site-visit', intentChoices, variant = 'full', submitLabel, messagePlaceholder, defaultMessage = '' }: Props) {
  const uid = useId().replace(/:/g, '');
  const [done, setDone] = useState<{ name: string; intent: EnquiryIntent } | null>(null);
  const [serverError, setServerError] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Fields>({
    resolver: zodResolver(leadFieldsSchema),
    mode: 'onTouched',
    defaultValues: { name: '', phone: '', email: '', intent, preferredDate: '', message: defaultMessage, website: '' },
  });
  const chosen = watch('intent');
  useEffect(() => setValue('intent', intent), [intent, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    setServerError('');
    const result = await submitEnquiry({
      ...values,
      email: values.email || undefined,
      preferredDate: values.preferredDate || undefined,
      phone: values.phone,
      propertySlug: property?.slug ?? null,
      source,
      consentVersion: consent.version,
      utm: readUtm(),
    });
    if (result.ok) {
      if (!values.website) reportEnquiryConversion(result.id);
      setDone({ name: String(values.name).split(' ')[0], intent: values.intent as EnquiryIntent });
      return;
    }
    setServerError(result.message);
    for (const [field, message] of Object.entries(result.fieldErrors)) {
      if (message && field in values) setError(field as keyof Fields, { message });
    }
  });

  if (done) {
    const text = `Hi EstateNav, I've just registered a ${INTENT_LABEL[done.intent].toLowerCase()} request on EstateNav${property ? ` for ${property.title}` : ''}. My name is ${done.name}.`;
    return (
      <div role="status" className="flex flex-col items-center gap-4 py-4 text-center">
        <Stamp />
        <div>
          <p className="font-serif text-2xl">Request registered</p>
          <p className="mt-1 text-sm text-ink-muted">Our advisor will call you back. For a quicker reply, continue the conversation on WhatsApp.</p>
        </div>
        <a href={whatsAppLink(text, whatsapp)} target="_blank" rel="noopener noreferrer" className="btn-primary">
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> Continue on WhatsApp
        </a>
      </div>
    );
  }

  const describe = (name: keyof Fields) => (errors[name] ? `${uid}-${name}-error` : undefined);
  const full = variant === 'full';

  return (
    <form onSubmit={onSubmit} noValidate className={variant === 'inline' ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-start' : 'space-y-4'}>
      {intentChoices && intentChoices.length > 1 && (
        <fieldset className={variant === 'inline' ? 'sm:col-span-2 lg:col-span-4' : ''}>
          <legend className="mb-2 text-[13px] font-semibold">What do you need?</legend>
          <div className="flex flex-wrap gap-1.5" role="radiogroup">
            {intentChoices.map((choice) => (
              <button key={choice} type="button" role="radio" aria-checked={chosen === choice} onClick={() => setValue('intent', choice, { shouldDirty: true })} className="chip min-h-[40px] px-3.5 text-[13px]">
                {INTENT_LABEL[choice]}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <Field id={`${uid}-name`} label="Name" error={errors.name?.message}>
        <input id={`${uid}-name`} className="field min-h-[48px] text-sm" autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={describe('name')} {...register('name')} />
      </Field>

      <Field id={`${uid}-phone`} label="Mobile" error={errors.phone?.message}>
        <div className="flex">
          <span className="inline-flex min-h-[48px] items-center rounded-l-[var(--radius)] border border-r-0 border-line-strong/70 bg-surface-2 px-3 text-sm font-medium text-ink-muted">+91</span>
          <input id={`${uid}-phone`} type="tel" inputMode="numeric" autoComplete="tel-national" className="field min-h-[48px] rounded-l-none text-sm focus-visible:rounded-l-none" aria-invalid={Boolean(errors.phone)} aria-describedby={describe('phone')} {...register('phone')} />
        </div>
      </Field>

      {(full || variant === 'inline') && (
        <Field id={`${uid}-email`} label="Email" hint="(optional)" error={errors.email?.message}>
          <input id={`${uid}-email`} type="email" autoComplete="email" spellCheck={false} className="field min-h-[48px] text-sm" aria-invalid={Boolean(errors.email)} aria-describedby={describe('email')} {...register('email')} />
        </Field>
      )}

      {full && chosen === 'site-visit' && (
        <Field id={`${uid}-date`} label="Preferred visit date" hint="(optional)" error={errors.preferredDate?.message}>
          <input id={`${uid}-date`} type="date" min={today} className="field min-h-[48px] text-sm" aria-describedby={describe('preferredDate')} {...register('preferredDate')} />
        </Field>
      )}

      {full && (
        <Field id={`${uid}-message`} label="Message" hint="(optional)" error={errors.message?.message}>
          <textarea id={`${uid}-message`} rows={3} className="field min-h-[84px] py-3 text-sm" placeholder={messagePlaceholder ?? (property ? `Questions about ${property.title}…` : 'Budget, preferred corridor, timeline…')} {...register('message')} />
        </Field>
      )}

      <div className="hidden" aria-hidden="true">
        <label>
          Website <input tabIndex={-1} autoComplete="off" {...register('website')} />
        </label>
      </div>

      <div className={variant === 'inline' ? 'lg:pt-[30px]' : 'pt-1'}>
        <div className={`mb-1.5 ${variant === 'inline' ? 'sr-only' : ''}`}>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-ink">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Zero-spam privacy shield
          </p>
          <p className="mt-1 text-2xs leading-relaxed text-ink-muted">{consent.privacyNote}</p>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary mt-1 min-h-[48px] w-full text-sm disabled:opacity-60">
          {isSubmitting ? 'Sending…' : submitLabel ?? (chosen === 'price-sheet' ? 'Unlock direct developer pricing sheet' : chosen === 'site-visit' ? 'Schedule guided VIP site visit' : 'Send request')}
        </button>
      </div>
      {serverError && <p role="alert" className={`text-sm text-danger ${variant === 'inline' ? 'sm:col-span-2 lg:col-span-4' : ''}`}>{serverError}</p>}
      <p className={`text-2xs leading-relaxed text-ink-muted ${variant === 'inline' ? 'sm:col-span-2 lg:col-span-4' : ''}`}>
        {variant === 'inline' && <span className="mr-1 text-ink">{consent.privacyNote}</span>}
        {consent.text} <a href="/privacy" target="_blank" className="underline underline-offset-2">Privacy policy</a>
      </p>
    </form>
  );
}
