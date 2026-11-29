'use client';

import { useState } from 'react';
import type { Bundle } from '@/lib/repo';
import { addComponent, addFromTemplate, moveComponent, orderedParts, removeComponent, resetComponents, saveComponent, useFlavors } from '@/lib/repo';
import { componentGaps } from '@/lib/plan';
import { KIND_LABEL, componentTemplates } from '@/lib/templates';
import type { Component, ComponentKind, Flavor, Project } from '@/lib/types';
import { Button, Card, FieldLabel, H1, H2, Input, NextRow, Note, Select, Tag } from '@/components/ui';
import { CrossSection } from '@/components/recipe';
import { closestCakeColor } from '@/lib/cakeColors';
import type { StepProps } from './ProjectFlow';

const TAG = { base: 'Base', suggested: 'Suggested ✦', 'from-request': 'From request', optional: 'Optional', mine: 'Yours' } as const;
const DAYS = [[-3, '3 days before'], [-2, '2 days before'], [-1, 'Day before'], [0, 'Serving day']] as const;

function flavorNames(p: Project, flavors: Flavor[]) {
  const byId = new Map(flavors.map((f) => [f.id, f.name]));
  const custom = [...p.flavors.custom];
  const primary = (p.flavors.primary && byId.get(p.flavors.primary)) || custom.shift() || '';
  const pairing = (p.flavors.pairings[0] && byId.get(p.flavors.pairings[0])) || custom[0] || '';
  return { primary, pairing };
}

/** The selected layer's settings: name, kind, make-ahead day, on/off, and parts it also goes into. */
function SelectedPart({ c, comps, onRemove }: { c: Component; comps: Component[]; onRemove: () => void }) {
  const set = (patch: Partial<Component>) => saveComponent({ ...c, ...patch });
  const others = comps.filter((o) => o.id !== c.id && o.included);
  const toggleFeed = (target: string) => {
    const has = c.feeds.some((f) => f.componentId === target);
    set({ feeds: has ? c.feeds.filter((f) => f.componentId !== target) : [...c.feeds, { componentId: target, grams: 100 }] });
  };
  return (
    <Card tape="pistachio" label="Selected part" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span aria-hidden className="h-7 w-3 shrink-0 rounded-pill shadow-[inset_0_0_0_1px_rgba(74,52,44,.15)]" style={{ background: `var(--${closestCakeColor(c.name, c.kind)})` }} />
        <Input value={c.name} onChange={(e) => set({ name: e.target.value })} aria-label="Part name" className="min-w-0 flex-1 font-bold" />
      </div>
      <p className="flex flex-wrap items-center gap-2 text-sm text-espresso-muted"><Tag tone={c.tag === 'base' ? 'pistachio' : c.tag === 'optional' ? 'butter' : 'rose'}>{TAG[c.tag]}</Tag>{c.why}</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-xs font-bold">Kind
          <Select value={c.kind} onChange={(e) => set({ kind: e.target.value as ComponentKind })}>
            {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold">Make it
          <Select value={c.makeAheadDay} onChange={(e) => set({ makeAheadDay: Number(e.target.value) })}>
            {DAYS.map(([d, l]) => <option key={d} value={d}>{l}</option>)}
          </Select>
        </label>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" className="h-5 w-5 accent-ribbon" checked={c.included} onChange={() => set({ included: !c.included })} />
        In the cake
      </label>
      {c.included && others.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Also used in another part{c.feeds.length ? ` (${c.feeds.length})` : ''}</summary>
          <div className="mt-2 flex flex-col gap-2">
            {others.map((o) => {
              const feed = c.feeds.find((f) => f.componentId === o.id);
              return (
                <div key={o.id} className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-ribbon" checked={!!feed} onChange={() => toggleFeed(o.id)} />{o.name}</label>
                  {feed && (
                    <label className="flex items-center gap-1 text-sm">
                      <Input type="number" min={1} className="w-24" value={feed.grams} onChange={(e) => set({ feeds: c.feeds.map((f) => (f.componentId === o.id ? { ...f, grams: Number(e.target.value) } : f)) })} />
                      g extra
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        </details>
      )}
      <div><Button small onClick={onRemove}>Remove from cake</Button></div>
    </Card>
  );
}

/**
 * Step 5: the 2D cross-section builder. Tap a layer (or a row) to select it; the Selected part panel matches.
 * Suggested parts carry ✦. Empty cakes get "Popular starters"; otherwise "Goes with what's in your cake".
 */
export function PartsBuilder({ bundle }: { bundle: Bundle }) {
  const p = bundle.project;
  const flavors = useFlavors() ?? [];
  const comps = orderedParts(bundle.components);
  const [sel, setSel] = useState<string | null>(null);
  const [name, setName] = useState('');
  const selected = comps.find((c) => c.id === sel) ?? comps.find((c) => c.included) ?? comps[0];
  const { primary, pairing } = flavorNames(p, flavors);
  const have = new Set(comps.map((c) => `${c.kind}|${c.name.toLowerCase()}`));
  const ideas = componentTemplates(p.dessertType, primary || (comps.length ? '' : 'Vanilla'), pairing || (comps.length ? '' : 'Raspberry'), p.variant)
    .filter((t) => !have.has(`${t.kind}|${t.name.toLowerCase()}`) && !comps.some((c) => c.kind === t.kind && c.kind !== 'filling' && c.kind !== 'topping'));

  const remove = async (id: string) => {
    await removeComponent(id);
    setSel(null);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_minmax(0,20rem)]">
      <Card tape="rose" label="Cross-section" className="self-start">
        {comps.some((c) => c.included) ? (
          <CrossSection components={comps} size={p.size} highlight={selected?.id} onSelect={setSel} />
        ) : (
          <p className="text-espresso-muted">Empty cake. Add a part to start the first layer.</p>
        )}
      </Card>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-2">
          <H2>Layers, top to bottom</H2>
          {comps.length === 0 && <p className="text-sm text-espresso-muted">Nothing here yet.</p>}
          <ul className="flex flex-col gap-2">
            {comps.map((c, i) => (
              <li key={c.id} className={`flex items-center gap-2 rounded-md bg-paper py-1 pl-2 pr-1 shadow-sticker ${selected?.id === c.id ? 'outline-2 outline-ribbon' : ''} ${c.included ? '' : 'opacity-60'}`}>
                <span aria-hidden className="h-6 w-2.5 shrink-0 rounded-pill" style={{ background: `var(--${closestCakeColor(c.name, c.kind)})` }} />
                <button type="button" className="min-h-11 min-w-0 flex-1 truncate text-left font-bold" onClick={() => setSel(c.id)} aria-pressed={selected?.id === c.id}>
                  {c.name}{c.tag === 'suggested' || c.tag === 'from-request' ? ' ✦' : ''}
                  <span className="block text-xs font-normal text-espresso-muted">{KIND_LABEL[c.kind]}{c.included ? '' : ' · off'}</span>
                </button>
                <Button quiet small aria-label={`Move ${c.name} up`} disabled={i === 0} onClick={() => moveComponent(bundle.components, c.id, -1)}>↑</Button>
                <Button quiet small aria-label={`Move ${c.name} down`} disabled={i === comps.length - 1} onClick={() => moveComponent(bundle.components, c.id, 1)}>↓</Button>
              </li>
            ))}
          </ul>
        </div>

        <Card tape="latte" label={comps.length ? 'Goes with what’s in your cake ✦' : 'Popular starters'} className="flex flex-col gap-3">
          {ideas.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {ideas.map((t) => (
                <li key={`${t.kind}${t.name}`} className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-latte pb-2">
                  <span className="min-w-0"><b>{t.name}</b><span className="block text-xs text-espresso-muted">{KIND_LABEL[t.kind]} · {t.why}</span></span>
                  <Button small onClick={() => addFromTemplate(p.id, t, comps.length)}>+ Add</Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-espresso-muted">Your cake has the usual parts. Add your own below.</p>
          )}
          <FieldLabel>Add your own</FieldLabel>
          <div className="flex gap-2">
            <Input className="min-w-0 flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Feuilletine crunch" aria-label="New part" onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) { addComponent(p.id, name.trim()); setName(''); } }} />
            <Button onClick={() => { if (name.trim()) { addComponent(p.id, name.trim()); setName(''); } }}>Add</Button>
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-3">
        {selected ? <SelectedPart key={selected.id} c={selected} comps={comps} onRemove={() => remove(selected.id)} /> : <Card label="Selected part"><p className="text-sm text-espresso-muted">Select a layer to edit it.</p></Card>}
        {componentGaps(p, comps).map((g) => <Note key={g} tone="warn">{g}</Note>)}
      </div>
    </div>
  );
}

export default function ComponentsStep({ bundle, next }: { bundle: Bundle } & StepProps) {
  const p = bundle.project;
  const flavors = useFlavors() ?? [];
  const on = bundle.components.filter((c) => c.included).length;
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <H1>What goes inside</H1>
        <p className="text-espresso-muted">Suggested from your flavors (✦). Tap a layer to change it, reorder, or add parts.</p>
      </div>
      <PartsBuilder bundle={bundle} />
      <NextRow hint={`${on} parts in the cake · Next: your build, recipes and timeline.`}>
        <Button onClick={() => resetComponents(p, flavors)}>Reset to suggested</Button>
        <Button primary onClick={next} disabled={on === 0}>See your build →</Button>
      </NextRow>
    </section>
  );
}
