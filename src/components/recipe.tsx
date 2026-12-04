'use client';

import { createContext, useContext, useId, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Citation, Component, Size } from '@/lib/types';
import { parseMarks } from '@/lib/citations';
import { crossSection, rollSpiral } from '@/lib/stack';
import { CAKE_COLORS, cakeColorStyle } from '@/lib/cakeColors';
import { buildIsoCake, isoCakeInner, type IsoBand, type IsoCake, type IsoPattern } from '@/lib/isoCake';
import type { Band } from '@/lib/stack';
import type { UnitPref } from '@/lib/units';
import { Button } from './ui';

// ---------- unit preference (per device) ----------

const KEY = 'cake-builder:units';

const listeners = new Set<() => void>();
const readPref = (): UnitPref => {
  try {
    return localStorage.getItem(KEY) === 'grams' ? 'grams' : 'cups';
  } catch {
    return 'cups';
  }
};

export function useUnitPref(): [UnitPref, (u: UnitPref) => void] {
  const pref = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    readPref,
    () => 'cups' as UnitPref,
  );
  const set = (u: UnitPref) => {
    try {
      localStorage.setItem(KEY, u);
    } catch {}
    listeners.forEach((l) => l());
  };
  return [pref, set];
}

export function UnitToggle({ pref, setPref }: { pref: UnitPref; setPref: (u: UnitPref) => void }) {
  return (
    <div className="inline-flex gap-1 rounded-pill bg-paper p-1 shadow-sticker" role="group" aria-label="Units">
      {(['cups', 'grams'] as const).map((u) => (
        <button key={u} type="button" aria-pressed={pref === u} onClick={() => setPref(u)}
          className={`h-8 rounded-pill px-3.5 text-[13px] font-extrabold capitalize text-espresso ${pref === u ? 'bg-rose' : ''}`}>{u}</button>
      ))}
    </div>
  );
}

// ---------- citations ----------

const CiteCtx = createContext<{ open: (c: Citation | null, id: string) => void }>({ open: () => {} });

export function CitationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ c: Citation | null; id: string } | null>(null);
  return (
    <CiteCtx.Provider value={{ open: (c, id) => setState({ c, id }) }}>
      {children}
      {state && <CitationPanel citation={state.c} id={state.id} onClose={() => setState(null)} />}
    </CiteCtx.Provider>
  );
}

const MARK = { source: '✓', assumption: '?', tested: '★' } as const;
const LABEL = { source: 'from a source', assumption: 'assumption', tested: 'tested by you' } as const;

function CitationPanel({ citation, id, onClose }: { citation: Citation | null; id: string; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Citation" className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/30 p-4 sm:items-center" onClick={onClose}>
      <div className="relative w-full max-w-md rounded-sm bg-paper p-6 pt-7 shadow-polaroid" onClick={(e) => e.stopPropagation()}>
        <span aria-hidden className="absolute -top-[11px] left-1/2 -ml-12 block h-[22px] w-24 -rotate-3 [background:repeating-linear-gradient(90deg,rgba(255,255,255,.4)_0_5px,transparent_5px_10px),var(--latte)]" />
        {citation ? (
          <>
            <p className="flex items-center gap-2 text-sm font-semibold"><Mark kind={citation.kind} id={id} /> {LABEL[citation.kind]}</p>
            <p className="mt-2 font-display text-xl font-bold leading-[30px]">{citation.title}</p>
            <p className="mt-2">{citation.detail}</p>
            {citation.why && <p className="mt-2 text-espresso-muted"><b>Why:</b> {citation.why}</p>}
            {citation.refs.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm text-espresso-muted">{citation.refs.map((r) => <li key={r}>{r}</li>)}</ul>
            )}
            {citation.url && <a className="mt-2 block underline" href={citation.url} target="_blank" rel="noreferrer">Open the source</a>}
          </>
        ) : (
          <p>No citation found for mark {id}. Treat this as an assumption.</p>
        )}
        <Button className="mt-5" onClick={onClose}>Close</Button>
      </div>
    </div>
  );
}

/** Step text with tappable citation marks. */
export function CitedText({ text, recipeId, citations }: { text: string; recipeId: string; citations: Map<string, Citation> }) {
  const { open } = useContext(CiteCtx);
  return (
    <>
      {parseMarks(text).map((s, i) => {
        if (s.plain) return <span key={i}>{s.text}</span>;
        const c = citations.get(`${recipeId}|${s.citationId}`) ?? null;
        const kind = c?.kind ?? 'assumption';
        return (
          <button
            key={i}
            type="button"
            onClick={() => open(c, s.citationId)}
            className={`mx-0.5 rounded-xs underline decoration-[1.5px] underline-offset-4 ${kind === 'assumption' ? 'decoration-ribbon decoration-dashed' : 'decoration-stem'}`}
            aria-label={`${s.text}, ${LABEL[kind]}, ${s.citationId}`}
          >
            {s.text}
            <Mark kind={kind} id={s.citationId} />
          </button>
        );
      })}
    </>
  );
}

/** Citation mark: solid pistachio = proven source, dashed ribbon = assumption, butter star = tested by you. */
export function Mark({ kind, id }: { kind: keyof typeof MARK; id?: string }) {
  const cls = kind === 'assumption' ? 'border-[1.5px] border-dashed border-ribbon text-ribbon leading-[13px]' : kind === 'tested' ? 'bg-butter leading-[15px]' : 'bg-pistachio leading-[15px]';
  return <sup className={`ml-0.5 inline-block rounded-pill px-1.5 align-super font-body text-[10px] font-extrabold text-espresso ${cls}`}>{MARK[kind]}{id}</sup>;
}

export function CitationKey() {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-espresso-muted">
      <span><Mark kind="source" /> from a recipe a person wrote</span>
      <span><Mark kind="assumption" /> an assumption, tap to see why</span>
      <span><Mark kind="tested" /> tested by you</span>
    </p>
  );
}

// ---------- cross-section ----------

/** Roll cake cross-section: the sponge is one spiral; each filling runs alongside it, between the turns. */
function Swirl({ components, highlight, scale }: { components: Component[]; highlight?: string; scale: number }) {
  const bands = rollSpiral(components);
  if (!bands.length) return <p className="text-espresso-muted">Turn on a sponge to see the swirl.</p>;
  const size = 220 * scale;
  const c = size / 2;
  const total = 3 * 2 * Math.PI; // three turns
  const pitch = (c - 14) / 3.4; // radial gap between turns
  const b = pitch / (2 * Math.PI);
  const parts = [...new Map(bands.map((x) => [x.componentId, x])).values()]; // sponge first, then fillings
  const fills = parts.length - 1;
  const spiral = (offset: number) => {
    const steps = 240;
    return Array.from({ length: steps + 1 }, (_, k) => {
      const th = (total * k) / steps;
      const r = 4 + b * th + offset;
      return `${k ? 'L' : 'M'}${(c + r * Math.cos(th)).toFixed(1)},${(c + r * Math.sin(th)).toFixed(1)}`;
    }).join(' ');
  };
  const segs = parts.map((part, i) => {
    const w = i === 0 ? pitch * 0.62 : (pitch * 0.32) / fills;
    const offset = i === 0 ? 0 : pitch * 0.31 + (pitch * 0.34 * (i - 0.5)) / fills;
    return <path key={part.componentId} d={spiral(offset)} fill="none" stroke={part.componentId === highlight ? 'var(--ribbon)' : `var(--${part.color})`} strokeWidth={w} strokeLinecap="round" />;
  });
  const legend = [...new Map(bands.map((x) => [x.componentId, x])).values()];
  return (
    <figure className="w-full max-w-xs" aria-label="Cross-section of the roll, a swirl">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full rounded-full border-2 border-ribbon bg-paper-warm">
        {segs}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {legend.map((x) => (
          <li key={x.componentId} className={`flex items-center gap-1 ${x.componentId === highlight ? 'font-bold' : ''}`}>
            <span className="inline-block h-3 w-3 border border-border-control" style={{ background: `var(--${x.color})` }} />
            {x.label}
          </li>
        ))}
      </ul>
      <figcaption className="mt-1 text-sm text-espresso-muted">Cross-section of the roll</figcaption>
    </figure>
  );
}

function IsoSvg({ cake, title }: { cake: IsoCake; title: string }) {
  const prefix = 'iso' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const w = cake.width + (cake.labels.length ? 60 : 0);
  return (
    <svg viewBox={`0 0 ${w} ${cake.height}`} className="h-auto w-full" role="img" aria-label={title}
      dangerouslySetInnerHTML={{ __html: isoCakeInner(cake, prefix) }} />
  );
}

/** Café Scrapbook pattern per layer (cake builder set): sponge stripes, cream chevron, fruit and crust dots; frosting and thin layers solid. */
function patternFor(b: Band, i: number): IsoPattern {
  if (b.height < 8 || (i === 0 && b.kind === 'frosting') || b.kind === 'frosting' || b.kind === 'glaze') return 'none';
  if (b.kind === 'sponge') return 'stripes';
  if (b.kind === 'crust' || b.kind === 'crunch') return 'dots';
  const group = CAKE_COLORS[b.color].group;
  return group === 'fruit' || group === 'crust' ? 'dots' : group === 'sponge' ? 'stripes' : 'chevron';
}

/** A sample cut cake, for the empty state. */
export function IsoPreview() {
  const v = (c: string) => `var(--${c})`;
  const bands: IsoBand[] = [{ id: 'f', label: 'Buttercream', height: 12, fill: v('cake-strawberry'), isFrosting: true }];
  for (let i = 0; i < 3; i++) {
    bands.push({ id: 's', label: 'Sponge', height: 40, fill: v('cake-vanilla'), pattern: 'stripes' });
    if (i < 2) bands.push({ id: 'j', label: 'Jam', height: 10, fill: v('cake-raspberry'), pattern: 'dots' }, { id: 'c', label: 'Custard', height: 14, fill: v('cake-custard'), pattern: 'chevron' });
  }
  return <IsoSvg cake={buildIsoCake(bands, { labels: false })} title="A layer cake with a quarter cut away" />;
}

/** Round cake in 3D with the front quarter cut away, or one slice. Layers carry their cake colors. */
function IsoCrossSection({ components, size, highlight, labels, bare = false }: { components: Component[]; size: Size; highlight?: string; labels: boolean; bare?: boolean }) {
  // The cut cake only; the flat 2D cross-section is its own tab on the build (replaces the old Slice view).
  const bands = crossSection(components, size);
  if (!bands.length) return <p className="text-espresso-muted">Turn on a component to see the cross-section.</p>;
  const iso: IsoBand[] = bands.map((b, i) => ({
    id: b.componentId, label: b.label, height: b.height, fill: `var(--${b.color})`, isFrosting: i === 0 && b.kind === 'frosting', pattern: patternFor(b, i),
  }));
  const cake = buildIsoCake(iso, { labels, highlight, board: 'var(--latte-light)' });
  const legend = [...new Map(bands.map((x) => [x.componentId, x])).values()];
  if (bare) return <IsoSvg cake={cake} title="Cake with a quarter cut away, showing the layers" />;
  return (
    <figure className="w-full">
      <IsoSvg cake={cake} title="Cake with a quarter cut away, showing the layers" />
      {!labels && (
        <ul className="mt-2 flex flex-col gap-1 text-xs">
          {legend.map((x) => (
            <li key={x.componentId} className={`flex items-center gap-2 ${x.componentId === highlight ? 'font-bold' : ''}`}>
              <span className="inline-block h-3 w-3 rounded-xs" style={{ background: `var(--${x.color})`, boxShadow: 'inset 0 0 0 1px rgba(74,52,44,.2)' }} />
              {x.label}
            </li>
          ))}
        </ul>
      )}
      <figcaption className="mt-1 text-sm text-espresso-muted">Top tier, {size.tiers[0]?.sizeIn ?? 8} in round</figcaption>
    </figure>
  );
}

export function CrossSection({ components, size, highlight, scale = 1.4, form = 'stack', labels = false, onSelect, bare = false }: { components: Component[]; size: Size; highlight?: string; scale?: number; form?: 'stack' | 'swirl' | 'iso'; labels?: boolean; onSelect?: (componentId: string) => void; /** Just the picture (for polaroids): no legend or caption. */ bare?: boolean }) {
  if (form === 'swirl') return <Swirl components={components} highlight={highlight} scale={Math.min(scale, 1.4) / 1.4} />;
  if (form === 'iso') return <IsoCrossSection components={components} size={size} highlight={highlight} labels={labels} bare={bare} />;
  const bands = crossSection(components, size);
  if (!bands.length) return <p className="text-espresso-muted">Turn on a component to see the cross-section.</p>;
  return (
    <figure className="w-full max-w-xs" aria-label="Cross-section, top to bottom">
      <div className="overflow-hidden rounded-t-xl border-2 border-ribbon">
        {bands.map((b, i) => (
          <div
            key={i}
            role={onSelect ? 'button' : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={onSelect ? `Select ${b.label}` : undefined}
            onClick={onSelect ? () => onSelect(b.componentId) : undefined}
            onKeyDown={onSelect ? (e) => (e.key === 'Enter' || e.key === ' ') && onSelect(b.componentId) : undefined}
            style={{ height: Math.round(b.height * scale), ...cakeColorStyle(b.color) }}
            className={`flex items-center justify-center border-b border-border-control text-xs ${onSelect ? 'cursor-pointer' : ''} ${b.componentId === highlight ? 'font-bold outline-3 outline-offset-[-3px] outline-ribbon' : ''}`}
          >
            {b.height * scale >= 14 ? b.label : ''}
          </div>
        ))}
      </div>
      <figcaption className="mt-1 text-sm text-espresso-muted">Cross-section, top tier{onSelect ? ' · tap a layer to select it' : ''}</figcaption>
    </figure>
  );
}
