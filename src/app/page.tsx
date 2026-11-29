'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppBar, Button, ButtonLink, Card, H1, Page, Tag } from '@/components/ui';
import { IsoPreview } from '@/components/recipe';
import { createProject, useFlavors, useProjects } from '@/lib/repo';
import { DESSERT_LABEL } from '@/lib/templates';
import type { BuildMode, Flavor, Project } from '@/lib/types';
import { START_OPTIONS, firstStep } from '@/lib/flows';

const STATUS = { planning: 'Planning', baking: 'Baking', baked: 'Baked' } as const;
const TAPES = ['gingham', 'rose', 'pistachio', 'latte'] as const;

function SavedCake({ p, flavor, i }: { p: Project; flavor?: Flavor; i: number }) {
  const fresh = p.status === 'planning' && p.title.startsWith('New');
  const build = `/project?id=${p.id}&step=${fresh ? firstStep(p.buildMode) : 'build'}`;
  const color = flavor ? `var(--${flavor.color})` : 'var(--cake-vanilla)';
  return (
    <Card tape={TAPES[i % TAPES.length]} className="flex h-full flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        {p.request.occasion ? <Tag tone="soft">{p.request.occasion}</Tag> : <span />}
        <Tag tone={p.status === 'baked' ? 'pistachio' : p.status === 'baking' ? 'butter' : 'rose'}>{STATUS[p.status]}</Tag>
      </div>
      {/* A saved cake leads back to its build (I23). */}
      <Link href={build} className="font-display text-xl font-bold leading-[30px] tracking-[-.22px] hover:underline">{p.title}</Link>
      <p className="text-xs text-espresso-muted">
        {[DESSERT_LABEL[p.dessertType], p.request.servings ? `${p.request.servings} servings` : null, p.request.forWho ? `for ${p.request.forWho}` : null, p.request.date].filter(Boolean).join(' · ')}
      </p>
      <div aria-hidden className="my-3 flex flex-col gap-[2px]">
        <span className="h-2 rounded-[2px] bg-cake-buttercream shadow-[inset_0_0_0_1px_var(--latte)]" />
        <span className="h-3.5 rounded-[2px]" style={{ background: color }} />
        <span className="h-2 rounded-[2px] bg-cake-raspberry/80" />
        <span className="h-3.5 rounded-[2px]" style={{ background: color }} />
      </div>
      <div className="mt-auto flex flex-wrap gap-2">
        <ButtonLink href={build} primary small>{fresh ? 'Keep planning' : 'Open build'}</ButtonLink>
        {!fresh && <ButtonLink href={`/project?id=${p.id}&step=cook`} small>Bake again</ButtonLink>}
        {!fresh && <ButtonLink href={`/project?id=${p.id}&step=${p.buildMode === 'blank' ? 'blank' : 'comp'}`} small>✎ Edit</ButtonLink>}
      </div>
      {/* Notes are optional and never forced right after baking (the hardest part of testing). */}
      {p.status === 'baked' && <Link href={`/project?id=${p.id}&step=log`} className="mt-1 text-[13px] font-bold text-espresso-muted underline underline-offset-2">How did it go? Add notes, whenever you like</Link>}
    </Card>
  );
}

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
  const flavors = useFlavors() ?? [];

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
            {/* Your cakes first: finishing a bake lands here. */}
            <H1 className="self-start rounded-md bg-milk/90 px-3 py-1 backdrop-blur-sm">Your cakes</H1>
            <ul className="grid gap-6 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p, i) => (
                <li key={p.id}>
                  <SavedCake p={p} i={i} flavor={flavors.find((f) => f.id === p.flavors.primary)} />
                </li>
              ))}
            </ul>
            <H1 className="mt-4 self-start rounded-md bg-milk/90 px-3 py-1 backdrop-blur-sm">Start a new cake</H1>
            <StartOptions />
          </>
        )}
      </Page>
    </>
  );
}
