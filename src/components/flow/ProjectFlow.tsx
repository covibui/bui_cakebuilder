'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useProject } from '@/lib/repo';
import RequestStep from './RequestStep';
import TypeStep from './TypeStep';
import BlankStep from './BlankStep';
import { STEP_START, WIZARD, nextStep, resolveStep, type Step } from '@/lib/flows';
import FlavorStep from './FlavorStep';
import ComponentsStep from './ComponentsStep';
import SizeStep from './SizeStep';
import BuildStep from './BuildStep';
import CookStep from './CookStep';
import LogStep from './LogStep';
import { AppBar, Button, ButtonLink, Card, H2, NextRow, Page, StepTabs } from '@/components/ui';

export type { Step };

export interface StepProps {
  go: (s: Step) => void;
  /** The next step in this project's flow (depends on how they started). */
  next: () => void;
}

export default function ProjectFlow() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get('id');
  const asked = params.get('step') as Step | null;
  const bundle = useProject(id);
  const [summary, setSummary] = useState<string[]>([]);

  const go = (s: Step) => {
    router.push(`/project?id=${id}&step=${s}`);
    window.scrollTo(0, 0);
  };

  if (bundle === undefined) return null;
  if (bundle === null) {
    return (
      <>
        <AppBar />
        <Page>
          <Card label="Not found">
            <p>That cake isn&apos;t on this device.</p>
            <div className="mt-3"><ButtonLink href="/" primary>Back to your cakes</ButtonLink></div>
          </Card>
        </Page>
      </>
    );
  }

  const mode = bundle.project.buildMode;
  const step = resolveStep(mode, asked);
  const wizard = WIZARD[mode];
  const ci = wizard.findIndex(([s]) => s === step);
  const next = () => go(nextStep(mode, step));
  const props = { bundle, go, next };

  return (
    <>
      <AppBar title={bundle.project.title} saved>
        <ButtonLink href="/" small>Your cakes</ButtonLink>
      </AppBar>
      <Page>
        {ci >= 0 && <StepTabs steps={wizard} current={ci} onGo={go} start={STEP_START[mode]} />}

        {step === 'request' && <RequestStep {...props} />}
        {step === 'type' && <TypeStep {...props} />}
        {step === 'size' && <SizeStep {...props} />}
        {step === 'flavor' && <FlavorStep {...props} />}
        {step === 'comp' && <ComponentsStep {...props} />}
        {step === 'blank' && <BlankStep {...props} />}
        {step === 'build' && <BuildStep {...props} />}
        {step === 'cook' && <CookStep {...props} />}
        {step === 'log' && <LogStep {...props} onSaved={setSummary} />}
        {step === 'done' && (
          <section className="mx-auto flex w-full max-w-xl flex-col gap-4">
            <Card tape="pistachio" label="Logged">
              <p className="font-display text-[33px] font-medium leading-[45px] tracking-[-.16px]">Next time starts smarter.</p>
              <H2 className="mt-4">What changed in your recipes</H2>
              {summary.length ? (
                <ul className="mt-1 list-disc pl-6">{summary.map((s) => <li key={s}>{s}</li>)}</ul>
              ) : (
                <p className="text-espresso-muted">No changes recorded this time.</p>
              )}
              <NextRow hint="Your notes now lead the next bake.">
                <Button onClick={() => go('build')}>See the updated recipe</Button>
                <ButtonLink href="/" primary>Back to your cakes</ButtonLink>
              </NextRow>
            </Card>
          </section>
        )}
      </Page>
    </>
  );
}
