'use client';

import type { Bundle } from '@/lib/repo';
import { deriveTitle, saveProject, useFlavors } from '@/lib/repo';
import type { CakeStyle, DessertType, Project, Variant } from '@/lib/types';
import { STYLES, defaultSize, styleOf } from '@/lib/styles';
import { Button, Card, Chip, FieldLabel, H1, NextRow } from '@/components/ui';
import type { StepProps } from './ProjectFlow';

/** Type options with Bri's sticker art (public/stickers, cropped from her sheet, not redrawn). */
export const TYPES: { type: DessertType; variant?: Variant; label: string; sticker: string }[] = [
  { type: 'cake', variant: 'layer', label: 'Layer cake', sticker: 'layer' },
  { type: 'cake', variant: 'cupcake', label: 'Cupcakes', sticker: 'cupcake' },
  { type: 'cake', variant: 'entremet', label: 'Entremet', sticker: 'entremet' },
  { type: 'cheesecake', label: 'Cheesecake', sticker: 'cheesecake' },
  { type: 'tart', label: 'Tart', sticker: 'tart' },
  { type: 'cake', variant: 'bundt', label: 'Bundt', sticker: 'bundt' },
  { type: 'cake', variant: 'roll', label: 'Roll cake', sticker: 'roll' },
];

export function Sticker({ name, size = 64, className }: { name: string; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/stickers/${name}.png`} alt="" width={size} height={size} style={{ width: size, height: size }} className={`object-contain drop-shadow-[0_2px_2px_rgba(74,52,44,.22)] ${className ?? ''}`} />;
}

/** Type tiles + style chips. Used on the Type step and in the blank builder. */
export function TypePicker({ p, compact = false }: { p: Project; compact?: boolean }) {
  const flavors = useFlavors() ?? [];
  const withPan = (next: Project): Project =>
    next.dessertType === 'cake' ? { ...next, size: { ...next.size, ...defaultSize(styleOf(next) as CakeStyle, next.request.servings) } } : next;
  const save = (next: Project) => saveProject({ ...next, title: p.titleIsCustom ? p.title : deriveTitle(next, flavors) });
  const pick = (type: DessertType, variant?: Variant) => save(withPan({ ...p, dessertType: type, variant }));
  const on = (t: (typeof TYPES)[number]) => p.dessertType === t.type && (!t.variant || styleOf(p) === t.variant);
  const current = TYPES.find(on);
  const more = (STYLES[p.dessertType] ?? []).filter(([v]) => !TYPES.some((t) => t.type === p.dessertType && t.variant === v && t !== current));

  return (
    <div className="flex flex-col gap-4">
      <div className={compact ? 'flex flex-wrap gap-2' : 'grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7'} role="group" aria-label="Type">
        {TYPES.map((t) => (
          <button
            key={t.label}
            type="button"
            aria-pressed={on(t)}
            onClick={() => pick(t.type, t.variant)}
            className={compact
              ? `flex min-h-11 items-center gap-2 rounded-md border-[1.5px] px-2 pr-3 text-[13px] font-extrabold ${on(t) ? 'border-ribbon bg-rose' : 'border-dashed border-latte bg-milk hover:bg-paper'}`
              : `flex flex-col items-center gap-2 rounded-sm bg-paper p-3 text-sm font-extrabold shadow-sticker ${on(t) ? 'outline-2 outline-offset-2 outline-ribbon' : 'hover:bg-paper-warm'}`}
          >
            <Sticker name={t.sticker} size={compact ? 32 : 64} />
            {t.label}
          </button>
        ))}
      </div>
      {more.length > 1 && (
        <div className="flex flex-col gap-2">
          <FieldLabel>Style</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {more.map(([v, l]) => <Chip key={v} on={styleOf(p) === v} onClick={() => save(withPan({ ...p, variant: v }))}>{l}</Chip>)}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TypeStep({ bundle, next }: { bundle: Bundle } & StepProps) {
  const p = bundle.project;
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <H1>What are you making?</H1>
        <p className="text-espresso-muted">Shape first, flavor next.</p>
      </div>
      <Card label="Type">
        <TypePicker p={p} />
      </Card>
      <NextRow hint="Next: size and servings.">
        <Button primary onClick={next}>Next: size and servings →</Button>
      </NextRow>
    </section>
  );
}
