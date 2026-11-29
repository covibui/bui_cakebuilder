'use client';

import type { Bundle } from '@/lib/repo';
import { saveProject } from '@/lib/repo';
import { suggestTiers } from '@/lib/scaling';
import type { Project, Shape, Size } from '@/lib/types';
import { isSinglePan } from '@/lib/styles';
import { Button, Card, Field, H1, H2, Input, NextRow, Segmented } from '@/components/ui';
import { Sticker } from './TypeStep';
import type { StepProps } from './ProjectFlow';

const SHAPES: [Shape, string][] = [
  ['round', 'Round'], ['square', 'Square'], ['sheet', 'Sheet (9×13)'], ['oval', 'Oval'], ['dome', 'Dome'], ['cupcake', 'Cupcakes'],
  ['ring', 'Entremet ring'], ['bundt', 'Bundt'], ['tube', 'Tube'], ['jelly-roll', 'Jelly roll (10×15)'],
];
const SHAPE_STICKER: Partial<Record<Shape, string>> = { round: 'round', square: 'square', sheet: 'sheet', oval: 'oval', dome: 'dome', cupcake: 'cupcake', ring: 'entremet', bundt: 'bundt', 'jelly-roll': 'roll' };

const SINGLE: Partial<Record<Shape, { sizeIn: number; layers: number }>> = {
  sheet: { sizeIn: 13, layers: 1 }, 'jelly-roll': { sizeIn: 15, layers: 1 }, bundt: { sizeIn: 10, layers: 1 }, tube: { sizeIn: 10, layers: 1 },
};

/** Tiers drawn to scale with the shape's sticker on top, top tier first. */
export function TierDiagram({ size }: { size: Size }) {
  const max = Math.max(...size.tiers.map((t) => t.sizeIn), 1);
  const sticker = SHAPE_STICKER[size.shape];
  if (size.shape === 'cupcake' || isSinglePan(size.shape)) {
    return <figure className="flex flex-col items-center gap-1">{sticker && <Sticker name={sticker} size={96} />}<figcaption className="text-xs text-espresso-muted">{size.tiers[0]?.sizeIn ?? ''}{size.shape === 'cupcake' ? ' cupcakes' : ' in pan'}</figcaption></figure>;
  }
  return (
    <figure className="flex flex-col items-center" aria-label="Tiers, top to bottom">
      {sticker && <Sticker name={sticker} size={40} className="-mb-1" />}
      {size.tiers.map((t, i) => (
        <div key={i} className="flex flex-col items-center">
          <div className="flex flex-col gap-[2px] rounded-t-sm border-[1.5px] border-latte bg-cake-buttercream p-[2px]" style={{ width: `${Math.round((t.sizeIn / max) * 160)}px` }}>
            {Array.from({ length: t.layers }).map((_, k) => <span key={k} className="h-3 rounded-[1px] bg-cake-vanilla" />)}
          </div>
          <span className="text-[11px] font-bold text-espresso-muted">{t.sizeIn} in · {t.layers} layers</span>
        </div>
      ))}
    </figure>
  );
}

/** Servings, shape, pans and tiers. Used on the Size step and in the blank builder. */
export function SizeFields({ p, compact = false }: { p: Project; compact?: boolean }) {
  const setSize = (size: Partial<Size>) => saveProject({ ...p, size: { ...p.size, ...size } });
  const setServings = (n: number | null) => saveProject({ ...p, request: { ...p.request, servings: n } });
  const tiers = p.size.tiers;
  const cupcake = p.size.shape === 'cupcake';
  return (
    <div className="flex flex-col gap-5">
      <Field label="Servings" hint="Pans are suggested from this, then you can change them.">
        <div className="flex flex-wrap gap-2">
          <Input type="number" min={1} className="w-28" value={p.request.servings ?? ''} onChange={(e) => setServings(e.target.value ? Number(e.target.value) : null)} placeholder="24" />
          <Button onClick={() => setSize({ tiers: suggestTiers(p.request.servings ?? 12) })}>✦ Suggest a pan size</Button>
        </div>
      </Field>

      <div className="flex flex-col gap-2">
        <H2>Shape</H2>
        <Segmented label="Shape" value={p.size.shape} options={compact ? SHAPES.slice(0, 6) : SHAPES} onChange={(s) => setSize({ shape: s, tiers: SINGLE[s] ? [SINGLE[s]!] : s === 'cupcake' ? [{ sizeIn: p.request.servings ?? 12, layers: 1 }] : s === 'ring' ? [{ sizeIn: 7, layers: 1 }] : tiers })} />
      </div>

      {isSinglePan(p.size.shape) && p.size.shape !== 'sheet' && p.size.shape !== 'jelly-roll' && (
        <Field label="Pan diameter (in)">
          <Input type="number" min={6} className="w-24" value={tiers[0]?.sizeIn ?? 10} onChange={(e) => setSize({ tiers: [{ sizeIn: Number(e.target.value), layers: 1 }] })} />
        </Field>
      )}

      {!isSinglePan(p.size.shape) && (
        <div className="flex flex-col gap-2">
          <H2>{cupcake ? 'How many' : `Tiers, top to bottom · ${tiers.length}`}</H2>
          {tiers.map((t, i) => (
            <Card key={i} className="flex flex-wrap items-end gap-3">
              <Field label={cupcake ? 'Cupcakes' : 'Pan size (in)'}>
                <Input type="number" min={1} className="w-24" value={t.sizeIn} onChange={(e) => setSize({ tiers: tiers.map((x, k) => (k === i ? { ...x, sizeIn: Number(e.target.value) } : x)) })} />
              </Field>
              {!cupcake && (
                <Field label="Layers">
                  <Input type="number" min={1} className="w-20" value={t.layers} onChange={(e) => setSize({ tiers: tiers.map((x, k) => (k === i ? { ...x, layers: Number(e.target.value) } : x)) })} />
                </Field>
              )}
              {tiers.length > 1 && <Button onClick={() => setSize({ tiers: tiers.filter((_, k) => k !== i) })}>Remove tier</Button>}
            </Card>
          ))}
          {!cupcake && <div><Button onClick={() => setSize({ tiers: [{ sizeIn: Math.max(4, (tiers.at(-1)?.sizeIn ?? 8) - 2), layers: 3 }, ...tiers] })}>+ Add a tier on top</Button></div>}
        </div>
      )}

      {!compact && (
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-ribbon" checked={p.size.justEnough} onChange={() => setSize({ justEnough: !p.size.justEnough })} />
          <span>
            <b>Just enough</b>
            <span className="block text-espresso-muted">{p.size.justEnough ? 'Leftover: about one slice’s worth.' : 'Adds about 10% extra for safety.'}</span>
          </span>
        </label>
      )}
    </div>
  );
}

export default function SizeStep({ bundle, next }: { bundle: Bundle } & StepProps) {
  const p = bundle.project;
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <H1>Size and servings</H1>
        <p className="text-espresso-muted">Pans are suggested from servings. Flavors come next.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_14rem]">
        <SizeFields p={p} />
        <Card tape="rose" label="Your tiers" className="self-start">
          <TierDiagram size={p.size} />
        </Card>
      </div>
      <NextRow hint="Next: flavors.">
        <Button primary onClick={next}>Next: flavors →</Button>
      </NextRow>
    </section>
  );
}
