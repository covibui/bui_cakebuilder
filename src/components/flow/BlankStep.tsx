'use client';

import type { Bundle } from '@/lib/repo';
import { Button, Card, H1, NextRow } from '@/components/ui';
import { TypePicker } from './TypeStep';
import { SizeFields, TierDiagram } from './SizeStep';
import { PartsBuilder } from './ComponentsStep';
import type { StepProps } from './ProjectFlow';

/** Blank builder: type, size and every part on one screen, starting empty. */
export default function BlankStep({ bundle, next }: { bundle: Bundle } & StepProps) {
  const p = bundle.project;
  const on = bundle.components.filter((c) => c.included).length;
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <H1>Blank builder</H1>
        <p className="text-espresso-muted">Start empty. Add every part yourself; suggestions are marked ✦.</p>
      </div>
      <Card label="Type">
        <TypePicker p={p} compact />
      </Card>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_14rem]">
        <Card label="Size and servings"><SizeFields p={p} compact /></Card>
        <Card tape="rose" label="Your tiers" className="self-start"><TierDiagram size={p.size} /></Card>
      </div>
      <PartsBuilder bundle={bundle} />
      <NextRow hint={on ? `${on} parts in the cake · Next: your build.` : 'Add a part to see your build.'}>
        <Button primary onClick={next} disabled={on === 0}>See your build →</Button>
      </NextRow>
    </section>
  );
}
