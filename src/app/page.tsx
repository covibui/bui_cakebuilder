'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppBar, Button, ButtonLink, Card, H1, Page } from '@/components/ui';
import { DisplayCase } from '@/components/DisplayCase';
import { IsoPreview } from '@/components/recipe';
import { createProject, useAllComponents, useProjects } from '@/lib/repo';
import type { BuildMode } from '@/lib/types';
import { START_OPTIONS, firstStep } from '@/lib/flows';

/** Three ways in. The chosen card's Start is the primary button; buttons sit centered. */
function StartOptions() {
  const router = useRouter();
  const [mode, setMode] = useState<BuildMode>('know');
  const start = async (m: BuildMode) => {
    const id = await createProject(m);
    router.push(`/project?id=${id}&step=${firstStep(m)}`);
  };
  return (
    <ul id="start" className="grid scroll-mt-24 gap-6 pt-2 sm:grid-cols-3">
      {START_OPTIONS.map((o) => (
        <li key={o.mode}>
          <Card tape={o.tape} selected={mode === o.mode} className="flex h-full flex-col gap-2">
            <button type="button" className="flex flex-col gap-2 text-left" onClick={() => setMode(o.mode)} aria-pressed={mode === o.mode}>
              <span className="font-display text-xl font-bold leading-[30px] tracking-[-.22px]">{o.title}</span>
              <span className="text-sm">{o.text}</span>
              <span className="text-xs text-espresso-muted">{o.then}</span>
            </button>
            <div className="mt-auto flex justify-center pt-2">
              <Button primary={mode === o.mode} onClick={() => start(o.mode)}>Start</Button>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  const projects = useProjects();
  const parts = useAllComponents();

  return (
    <>
      <AppBar>
        <ButtonLink href="/logs" small>Bake log</ButtonLink>
        <ButtonLink href="/#start" primary small>+ New cake</ButtonLink>
      </AppBar>
      {/* Home background: the kitchen illustration, table and cake journal anchored to the bottom. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-milk bg-[url(/kitchen.jpg)] bg-cover bg-bottom" />
      <Page>
        {projects === undefined ? null : projects.length === 0 ? (
          <>
          <section className="grid items-center gap-8 py-6 md:grid-cols-[1fr_minmax(0,22rem)]">
            <div className="flex flex-col gap-3 self-center rounded-lg bg-milk/85 p-5 backdrop-blur-sm">
              <p className="font-display text-[50px] font-bold leading-[57px] tracking-[-.16px]">Let&apos;s build a cake</p>
              <p className="max-w-md text-espresso-muted">Shape first, flavor next. Every amount shows where it came from. Pick how you want to start.</p>
            </div>
            <figure className="polaroid mx-auto w-full max-w-xs -rotate-2 shadow-polaroid">
              <div className="polaroid-photo"><IsoPreview /></div>
              <figcaption className="polaroid-caption">your next cake</figcaption>
              <span aria-hidden className="absolute -left-3 -top-2 block h-5 w-20 -rotate-12 [background:repeating-linear-gradient(90deg,rgba(255,255,255,.4)_0_5px,transparent_5px_10px),var(--pistachio)]" />
              <span aria-hidden className="absolute -right-3 -top-2 block h-5 w-20 rotate-12 [background:repeating-linear-gradient(90deg,rgba(255,255,255,.4)_0_5px,transparent_5px_10px),var(--rose)]" />
            </figure>
          </section>
          <StartOptions />
          </>
        ) : (
          <>
            {/* Your cakes first, in the bakery display case: finishing a bake lands here. */}
            <DisplayCase projects={projects} parts={parts ?? new Map()} />
            <H1 className="mt-4 self-start rounded-md bg-milk/90 px-3 py-1 backdrop-blur-sm">Start a new cake</H1>
            <StartOptions />
          </>
        )}
      </Page>
    </>
  );
}
