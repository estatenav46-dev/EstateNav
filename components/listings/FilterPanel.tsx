'use client';

import { useState } from 'react';
import type { Corridor, Property } from '@/lib/data/types';
import { APPROVAL_OPTIONS, BHK_CHOICES, POSSESSION_OPTIONS, PSF_CHOICES, psfOf, PURPOSES, purposeOf, SORT_OPTIONS, STATUS_OPTIONS, type ListingState } from '@/lib/listingFilters';
import { bhkLabel } from '@/lib/property';
import { TYPE_CHIPS } from '@/lib/categories';
import { BudgetRange } from '@/components/search/BudgetRange';
import { PROPERTY_TYPE_LABEL } from '@/lib/listingMeta';
import { DEFAULT_RADIUS, RADIUS_CHOICES, parksWithHomes } from '@/lib/techParks';

// All filters, laid out like a food-delivery app's filter sheet: the groups down the left, the
// chosen group's options on the right. Changes apply as they're made; the footer (in
// PropertyResults) shows the count and closes the sheet.

type Props = {
  state: ListingState;
  update: (patch: Partial<ListingState>) => void;
  corridors: Corridor[];
  properties: Property[];
  idPrefix: string;
};

type TabId = 'sort' | 'type' | 'budget' | 'psf' | 'bhk' | 'purpose' | 'area' | 'park' | 'possession' | 'size' | 'builder' | 'amenities' | 'approvals';

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

function Heading({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 mt-1 text-2xs font-semibold uppercase tracking-[0.16em] text-ink-muted first:mt-0">{children}</p>;
}

function Radio({ name, checked, onChange, label, hint }: { name: string; checked: boolean; onChange: () => void; label: string; hint?: string | number }) {
  return (
    <label className="flex min-h-[48px] cursor-pointer items-center gap-3 text-[15px]">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[rgb(var(--accent-ink))] ${checked ? 'border-accent-ink' : 'border-line-strong'}`}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-accent-ink" />}
      </span>
      <span className={`flex-1 ${checked ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{label}</span>
      {hint !== undefined && <span className="tabular text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

function Check({ checked, onChange, label, hint }: { checked: boolean; onChange: () => void; label: string; hint?: string | number }) {
  return (
    <label className="flex min-h-[48px] cursor-pointer items-center gap-3 text-[15px]">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-5 w-5 shrink-0 rounded accent-[rgb(var(--accent))]" />
      <span className={`flex-1 ${checked ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{label}</span>
      {hint !== undefined && <span className="tabular text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

export function FilterPanel({ state, update, corridors, properties, idPrefix }: Props) {
  const [tab, setTab] = useState<TabId>('sort');
  const amenities = Array.from(new Set(properties.flatMap((p) => p.amenities))).sort();
  const types = Array.from(new Set(properties.map((p) => p.propertyType))).map((t) => [t, properties.filter((p) => p.propertyType === t).length] as const);
  const builders = Array.from(new Map(properties.map((p) => [p.developerId, p.developerName])).entries())
    .map(([id, name]) => [id, name, properties.filter((p) => p.developerId === id).length] as const)
    .sort((a, b) => a[1].localeCompare(b[1]));
  const parks = parksWithHomes(properties, state.parkKm);
  const rent = state.seg === 'rent' || state.seg === 'commercial';
  const showBhk = state.seg === '' || state.seg === 'residential';
  const hasHomeRentals = properties.some((p) => p.transaction === 'rent' && p.segment !== 'commercial');
  const segments = TYPE_CHIPS.filter((t) => t.seg !== 'rent' || hasHomeRentals);
  const purpose = purposeOf(state.lens);

  const tabs: { id: TabId; label: string; active: boolean }[] = [
    { id: 'sort', label: 'Sort', active: state.sort !== 'relevance' },
    { id: 'type', label: 'Property type', active: Boolean(state.seg) || state.ptype.length > 0 },
    { id: 'budget', label: 'Budget', active: state.min != null || state.max != null },
    { id: 'psf', label: 'Price per sq.ft', active: state.psfMin != null || state.psfMax != null },
    ...(showBhk ? [{ id: 'bhk' as const, label: 'BHK', active: state.bhk.length > 0 }] : []),
    { id: 'purpose', label: 'Buying for', active: state.lens.length > 0 },
    { id: 'area', label: 'Area', active: state.corridors.length > 0 || Boolean(state.q) },
    { id: 'park', label: 'Near a tech park', active: Boolean(state.park) },
    { id: 'possession', label: 'Possession', active: Boolean(state.possession) || state.status.length > 0 },
    { id: 'size', label: 'Size', active: state.sizeMin != null || state.sizeMax != null },
    ...(builders.length > 1 ? [{ id: 'builder' as const, label: 'Builder', active: state.dev.length > 0 }] : []),
    ...(amenities.length ? [{ id: 'amenities' as const, label: 'Amenities', active: state.amenities.length > 0 }] : []),
    { id: 'approvals', label: 'Approvals', active: state.approvals.length > 0 || state.verified },
  ];
  const current = tabs.some((t) => t.id === tab) ? tab : 'sort';

  return (
    <div className="flex h-full min-h-0 w-full">
      <div role="tablist" aria-orientation="vertical" aria-label="Filter groups" className="no-scrollbar w-[40%] max-w-[190px] shrink-0 overflow-y-auto overscroll-contain border-r border-line bg-surface-2/60">
        {tabs.map((t) => {
          const on = t.id === current;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${t.id}`}
              aria-selected={on}
              aria-controls={`${idPrefix}-pane`}
              onClick={() => setTab(t.id)}
              className={`relative flex min-h-[56px] w-full items-center gap-2 px-4 py-3 text-left text-sm leading-snug transition-colors ${
                on ? 'bg-surface font-semibold text-accent-ink before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-accent' : 'text-ink hover:bg-surface/60'
              }`}
            >
              <span className="flex-1">{t.label}</span>
              {t.active && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="(set)" />}
            </button>
          );
        })}
      </div>

      <div key={current} id={`${idPrefix}-pane`} role="tabpanel" aria-labelledby={`${idPrefix}-tab-${current}`} className="min-w-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
        {current === 'sort' && (
          <>
            <Heading>Sort by</Heading>
            {SORT_OPTIONS.map((o) => (
              <Radio key={o.value} name={`${idPrefix}-sort`} checked={state.sort === o.value} onChange={() => update({ sort: o.value })} label={o.value === 'relevance' ? 'Featured first (default)' : o.label} />
            ))}
          </>
        )}

        {current === 'type' && (
          <>
            <Heading>Looking for</Heading>
            {segments.map((t) => (
              <Radio
                key={t.label}
                name={`${idPrefix}-seg`}
                checked={state.seg === t.seg}
                onChange={() => update({ seg: t.seg, bhk: t.seg === 'residential' || t.seg === '' ? state.bhk : [] })}
                label={t.label}
              />
            ))}
            {types.length > 1 && (
              <>
                <div className="my-4 border-t border-line" />
                <Heading>Home type</Heading>
                {types.map(([type, count]) => (
                  <Check key={type} checked={state.ptype.includes(type)} onChange={() => update({ ptype: toggle(state.ptype, type) })} label={PROPERTY_TYPE_LABEL[type]} hint={count} />
                ))}
              </>
            )}
          </>
        )}

        {current === 'budget' && (
          <>
            <Heading>{rent ? 'Monthly budget' : 'Budget'}</Heading>
            <BudgetRange idPrefix={`${idPrefix}-budget`} rent={rent} min={state.min} max={state.max} onChange={(min, max) => update({ min, max })} />
          </>
        )}

        {current === 'psf' && (
          <>
            <Heading>Price per sq.ft</Heading>
            <Radio name={`${idPrefix}-psf`} checked={state.psfMin == null && state.psfMax == null} onChange={() => update({ psfMin: null, psfMax: null })} label="Any" />
            {PSF_CHOICES.map((c) => (
              <Radio
                key={c.id}
                name={`${idPrefix}-psf`}
                checked={state.psfMin === c.min && state.psfMax === c.max}
                onChange={() => update({ psfMin: c.min, psfMax: c.max })}
                label={c.label}
                hint={properties.filter((p) => {
                  const v = psfOf(p);
                  return v != null && (c.min == null || v >= c.min) && (c.max == null || v <= c.max);
                }).length}
              />
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="text-xs text-ink-muted">
                From ₹
                <input type="number" inputMode="numeric" min={0} step={500} value={state.psfMin ?? ''} onChange={(e) => update({ psfMin: e.target.value ? Number(e.target.value) : null })} placeholder="Any" className="field mt-1 font-mono" />
              </label>
              <label className="text-xs text-ink-muted">
                To ₹
                <input type="number" inputMode="numeric" min={0} step={500} value={state.psfMax ?? ''} onChange={(e) => update({ psfMax: e.target.value ? Number(e.target.value) : null })} placeholder="Any" className="field mt-1 font-mono" />
              </label>
            </div>
            <p className="mt-3 text-xs text-ink-muted">Only projects with a published per-sq.ft price are counted.</p>
          </>
        )}

        {current === 'bhk' && (
          <>
            <Heading>Bedrooms</Heading>
            {BHK_CHOICES.map((b) => (
              <Check key={b} checked={state.bhk.includes(b)} onChange={() => update({ bhk: toggle(state.bhk, b).sort((x, y) => x - y) })} label={bhkLabel(b)} />
            ))}
          </>
        )}

        {current === 'purpose' && (
          <>
            <Heading>Buying for</Heading>
            <Radio name={`${idPrefix}-purpose`} checked={!state.lens.length} onChange={() => update({ lens: [] })} label="All" />
            {PURPOSES.map((p) => (
              <Radio key={p.id} name={`${idPrefix}-purpose`} checked={purpose === p.id} onChange={() => update({ lens: p.lenses })} label={p.label} hint={properties.filter((x) => p.lenses.some((l) => x.lenses.includes(l))).length} />
            ))}
          </>
        )}

        {current === 'area' && (
          <>
            <Heading>Search</Heading>
            <label htmlFor={`${idPrefix}-q`} className="sr-only">Locality, project or developer</label>
            <input id={`${idPrefix}-q`} value={state.q} onChange={(e) => update({ q: e.target.value })} placeholder="Locality, project or builder" className="field mb-4" />
            <Heading>Areas</Heading>
            {corridors.map((c) => (
              <Check key={c.id} checked={state.corridors.includes(c.id)} onChange={() => update({ corridors: toggle(state.corridors, c.id) })} label={c.name} hint={properties.filter((p) => p.corridorId === c.id).length} />
            ))}
          </>
        )}

        {current === 'park' && (
          <>
            <Heading>Tech park</Heading>
            <Radio name={`${idPrefix}-park`} checked={!state.park} onChange={() => update({ park: '', parkKm: DEFAULT_RADIUS })} label="Any" />
            {parks.map(({ park, count }) => (
              <Radio key={park.id} name={`${idPrefix}-park`} checked={state.park === park.id} onChange={() => update({ park: park.id })} label={park.name} hint={count} />
            ))}
            {state.park && (
              <>
                <div className="my-4 border-t border-line" />
                <Heading>Within</Heading>
                {RADIUS_CHOICES.map((km) => (
                  <Radio key={km} name={`${idPrefix}-km`} checked={state.parkKm === km} onChange={() => update({ parkKm: km })} label={`${km} km`} />
                ))}
              </>
            )}
          </>
        )}

        {current === 'possession' && (
          <>
            <Heading>Possession</Heading>
            <Radio name={`${idPrefix}-pos`} checked={!state.possession} onChange={() => update({ possession: '' })} label="Any time" />
            {POSSESSION_OPTIONS.map((o) => (
              <Radio key={o.value} name={`${idPrefix}-pos`} checked={state.possession === o.value} onChange={() => update({ possession: o.value })} label={o.label} />
            ))}
            <div className="my-4 border-t border-line" />
            <Heading>Project status</Heading>
            {STATUS_OPTIONS.map((o) => (
              <Check key={o.value} checked={state.status.includes(o.value)} onChange={() => update({ status: toggle(state.status, o.value) })} label={o.label} />
            ))}
          </>
        )}

        {current === 'size' && (
          <>
            <Heading>Size (sq.ft)</Heading>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-ink-muted">
                From
                <input type="number" inputMode="numeric" min={0} step={100} value={state.sizeMin ?? ''} onChange={(e) => update({ sizeMin: e.target.value ? Number(e.target.value) : null })} placeholder="Any" className="field mt-1 font-mono" />
              </label>
              <label className="text-xs text-ink-muted">
                To
                <input type="number" inputMode="numeric" min={0} step={100} value={state.sizeMax ?? ''} onChange={(e) => update({ sizeMax: e.target.value ? Number(e.target.value) : null })} placeholder="Any" className="field mt-1 font-mono" />
              </label>
            </div>
          </>
        )}

        {current === 'builder' && (
          <>
            <Heading>Builder</Heading>
            {builders.map(([id, name, count]) => (
              <Check key={id} checked={state.dev.includes(id)} onChange={() => update({ dev: toggle(state.dev, id) })} label={name} hint={count} />
            ))}
          </>
        )}

        {current === 'amenities' && (
          <>
            <Heading>Must have</Heading>
            {amenities.map((a) => (
              <Check key={a} checked={state.amenities.includes(a)} onChange={() => update({ amenities: toggle(state.amenities, a) })} label={a} />
            ))}
          </>
        )}

        {current === 'approvals' && (
          <>
            <Heading>RERA audit checklist</Heading>
            {APPROVAL_OPTIONS.map((o) => (
              <Check key={o.value} checked={state.approvals.includes(o.value)} onChange={() => update({ approvals: toggle(state.approvals, o.value) })} label={o.label} />
            ))}
            <Check checked={state.verified} onChange={() => update({ verified: !state.verified })} label="K-RERA number shown" />
          </>
        )}
      </div>
    </div>
  );
}
