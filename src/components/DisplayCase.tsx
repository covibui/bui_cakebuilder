'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CrossSection, IsoPreview } from '@/components/recipe';
import { cx } from '@/components/ui';
import { firstStep } from '@/lib/flows';
import { sectionForm } from '@/lib/styles';
import type { Component, Project, ProjectStatus } from '@/lib/types';

/** Your cakes as a bakery display case: wood fascia sign, pistachio awning, glass shelves, a selected-cake bar. */

const STATUS: Record<ProjectStatus, string> = { planning: 'Planning', baking: 'Baking', baked: 'Baked' };
const TAG: Record<ProjectStatus, string> = { planning: 'bg-rose', baking: 'bg-butter', baked: 'bg-pistachio' };
const FILTERS: ['all' | ProjectStatus, string][] = [['all', 'All'], ['baked', 'Baked'], ['planning', 'Planning'], ['baking', 'Baking']];

const WOOD = 'repeating-linear-gradient(100deg,rgba(255,255,255,.06) 0 3px,transparent 3px 9px),repeating-linear-gradient(0deg,transparent 0 22px,rgba(74,52,44,.18) 22px 23.5px),#C9A07A';
const POST: CSSProperties = { background: 'linear-gradient(90deg,var(--latte),var(--latte-light) 50%,var(--latte))' };
const GLASS = 'linear-gradient(110deg,transparent 0 6%,rgba(255,255,255,.45) 6% 9%,transparent 9% 12%,rgba(255,255,255,.3) 12% 13%,transparent 13% 87%,rgba(255,255,255,.35) 87% 89%,transparent 89%)';
const GLASS_SHELF = 'linear-gradient(180deg,rgba(255,255,255,.9) 0 2px,rgba(203,217,188,.55) 2px 70%,rgba(126,150,123,.55) 70%)';
const WOOD_SHELF = 'linear-gradient(180deg,var(--latte) 0 70%,var(--border-control) 70%)';
const LIGHTS = [2, 8, 12, 8];

/** Cards per shelf: 2 on phones, 3 on tablets, 4 on desktop. Two shelves a page. */
function usePerShelf() {
  const [n, setN] = useState(4);
  useEffect(() => {
    const sm = window.matchMedia('(max-width: 639px)');
    const md = window.matchMedia('(max-width: 1023px)');
    const set = () => setN(sm.matches ? 2 : md.matches ? 3 : 4);
    set();
    sm.addEventListener('change', set);
    md.addEventListener('change', set);
    return () => {
      sm.removeEventListener('change', set);
      md.removeEventListener('change', set);
    };
  }, []);
  return n;
}

const fresh = (p: Project) => p.status === 'planning' && p.title.startsWith('New');
const buildHref = (p: Project) => `/project?id=${p.id}&step=${fresh(p) ? firstStep(p.buildMode) : 'build'}`;
const meta = (p: Project) => [p.request.forWho ? `for ${p.request.forWho}` : p.request.occasion, p.request.date].filter(Boolean).join(' · ');

function Cake({ p, parts }: { p: Project; parts?: Component[] }) {
  // A cake with no parts yet shows the sample cake.
  if (!parts?.length) return <IsoPreview />;
  return <CrossSection components={parts} size={p.size} form={sectionForm(p)} bare />;
}

export function DisplayCase({ projects, parts }: { projects: Project[]; parts: Map<string, Component[]> }) {
  const per = usePerShelf();
  const [filter, setFilter] = useState<'all' | ProjectStatus>('all');
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | undefined>(projects[0]?.id);

  const shown = useMemo(() => (filter === 'all' ? projects : projects.filter((p) => p.status === filter)), [projects, filter]);
  // The "New cake" tile takes the last spot of the last page.
  const size = per * 2;
  const pages = Math.max(1, Math.ceil((shown.length + 1) / size));
  const at = Math.min(page, pages - 1);
  const slots: (Project | 'new')[] = [...shown, 'new' as const].slice(at * size, at * size + size);
  const shelves = [slots.slice(0, per), slots.slice(per)].filter((s) => s.length);
  const selected = projects.find((p) => p.id === selectedId) ?? shown[0];

  return (
    <section aria-label="Your cakes" className="relative mx-auto w-full max-w-[1180px] overflow-hidden rounded-[18px] border-[3px] border-espresso bg-latte-light shadow-[0_10px_24px_rgba(74,52,44,.18)] sm:rounded-[18px]">
      {/* Fascia, awning, scallops */}
      <div className="relative z-[2]">
        <div className="relative h-[74px] border-b-[3px] border-espresso sm:h-24" style={{ background: WOOD }}>
          <h1 className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-[50%] border-[3px] border-espresso bg-rose-light px-6 py-1.5 font-display text-[22px] font-bold leading-[1.3] text-ribbon shadow-[inset_0_0_0_5px_#fff,inset_0_0_0_8px_var(--rose),0_3px_0_rgba(74,52,44,.25)] sm:top-3.5 sm:px-[42px] sm:py-2 sm:text-[32px]">
            Your Cakes
          </h1>
        </div>
        <div className="relative h-[50px] sm:h-[70px]" style={{ background: 'repeating-linear-gradient(90deg,var(--pistachio) 0 60px,#fff 60px 120px)' }}>
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,.3),transparent_70%)]" />
        </div>
        {/* Half circles with an espresso stroke */}
        <div
          aria-hidden
          className="-mt-px h-[31px]"
          style={{ background: 'radial-gradient(circle at 30px 0,var(--pistachio) 0 28px,var(--espresso) 28px 30px,transparent 30.5px) 0 0/120px 100% repeat-x,radial-gradient(circle at 90px 0,#fff 0 28px,var(--espresso) 28px 30px,transparent 30.5px) 0 0/120px 100% repeat-x' }}
        />
      </div>

      {/* Inside the case */}
      <div className="relative bg-[linear-gradient(180deg,var(--rose-light)_0,var(--latte-light)_100%)] px-[18px] py-1.5 sm:px-10 sm:py-2">
        <div aria-hidden className="absolute inset-y-0 left-0 z-[3] w-3 border-r-2 border-[rgba(156,127,107,.5)] sm:w-[22px]" style={POST} />
        <div aria-hidden className="absolute inset-y-0 right-0 z-[3] w-3 border-l-2 border-[rgba(156,127,107,.5)] sm:w-[22px]" style={POST} />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[2]" style={{ background: GLASS }} />

        {/* String lights */}
        <div aria-hidden className="relative mx-[18px] flex h-[22px] items-start justify-between">
          <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute inset-0 h-[18px] w-full">
            <path d="M0 1 Q6 9 12.5 4 T25 4 T37.5 4 T50 4 T62.5 4 T75 4 T87.5 4 T100 1" fill="none" stroke="var(--border-control)" strokeWidth=".4" />
          </svg>
          {Array.from({ length: per === 2 ? 8 : 16 }, (_, i) => (
            <span key={i} className="h-2 w-2 rounded-full bg-butter shadow-[0_0_8px_3px_rgba(246,227,180,.95)]" style={{ marginTop: LIGHTS[i % 4] }} />
          ))}
        </div>

        <div role="group" aria-label="Show" className="relative z-[1] mb-5 mt-2.5 flex flex-wrap justify-center gap-2 sm:mb-[26px] sm:mt-3">
          {FILTERS.map(([f, label]) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                setPage(0);
              }}
              className={cx('inline-flex min-h-10 items-center rounded-full px-5 text-[15px] font-extrabold', filter === f ? 'bg-rose text-ribbon shadow-[inset_0_-3px_0_rgba(169,80,95,.25)]' : 'bg-latte text-espresso')}
            >
              {label}
            </button>
          ))}
        </div>

        {shelves.map((shelf, si) => (
          <div key={si}>
            <ul className="relative z-[1] flex items-stretch justify-center gap-3 px-1.5 sm:gap-[22px] sm:px-5">
              {shelf.map((s) =>
                s === 'new' ? (
                  <li key="new" className="flex w-[150px] flex-none sm:w-[172px]">
                    <Link href="/#start" className="flex w-full flex-col items-center justify-center gap-0.5 rounded-sm border-2 border-dashed border-border-control bg-white/45 py-10 font-display text-[15px] font-bold text-espresso-muted">
                      <span className="text-3xl leading-none">+</span>New cake
                    </Link>
                  </li>
                ) : (
                  <li key={s.id} className="flex w-[150px] flex-none sm:w-[172px]">
                    <button
                      type="button"
                      aria-pressed={selected?.id === s.id}
                      aria-label={`Select ${s.title}`}
                      onClick={() => setSelectedId(s.id)}
                      className={cx('relative flex w-full flex-col items-center gap-0.5 rounded-sm bg-paper px-2.5 pb-3 pt-3.5 text-center shadow-paper', selected?.id === s.id && 'outline outline-2 outline-offset-2 outline-ribbon')}
                    >
                      <span className={cx('absolute right-2 top-2 rounded-full px-[7px] py-px font-accent text-[11px] font-medium tracking-[.04em]', TAG[s.status])}>{STATUS[s.status]}</span>
                      <div className="case-photo"><Cake p={s} parts={parts.get(s.id)} /></div>
                      <b className="font-display text-[15px] font-bold leading-[1.25]">{s.title}</b>
                      {meta(s) && <span className="text-xs leading-[1.3] text-espresso-muted">{meta(s)}</span>}
                    </button>
                  </li>
                ),
              )}
            </ul>
            <div aria-hidden className="relative -mx-1.5 -mt-2 h-4 [clip-path:polygon(1.5%_0,98.5%_0,100%_100%,0_100%)]" style={{ background: si === shelves.length - 1 ? WOOD_SHELF : GLASS_SHELF, boxShadow: si === shelves.length - 1 ? '0 6px 8px rgba(74,52,44,.15)' : undefined }} />
            <div className="h-[26px] sm:h-[34px]" />
          </div>
        ))}

        <nav aria-label="Pages" className="mb-[22px] mt-1.5 flex items-center justify-center gap-1.5">
          <button type="button" aria-label="Previous page" disabled={at === 0} onClick={() => setPage(at - 1)} className={cx('inline-flex h-10 w-10 items-center justify-center rounded-full bg-latte font-extrabold', at === 0 ? 'text-border-control' : 'text-espresso')}>‹</button>
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-current={i === at ? 'page' : undefined}
              onClick={() => setPage(i)}
              className={cx('inline-flex h-10 min-w-10 items-center justify-center rounded-full font-accent text-[15px] font-medium', i === at ? 'bg-ribbon text-white' : 'bg-paper text-espresso shadow-[0_1px_4px_rgba(74,52,44,.22)]')}
            >
              {i + 1}
            </button>
          ))}
          <button type="button" aria-label="Next page" disabled={at === pages - 1} onClick={() => setPage(at + 1)} className={cx('inline-flex h-10 w-10 items-center justify-center rounded-full bg-latte font-extrabold', at === pages - 1 ? 'text-border-control' : 'text-espresso')}>›</button>
          <span className="ml-2 font-accent text-[13px] font-medium text-espresso-muted">Page {at + 1} of {pages}</span>
        </nav>
      </div>

      {/* Selected cake */}
      {selected && (
        <div className="relative z-[3] -mx-[3px] -mb-[3px] flex flex-wrap items-center gap-x-[22px] gap-y-3.5 rounded-[18px_18px_16px_16px] border-[3px] border-rose bg-rose-light px-3.5 pb-4 pt-3.5 shadow-[0_-4px_12px_rgba(74,52,44,.10)] sm:px-[34px] sm:py-[18px]">
          <div className="case-photo case-photo-lg m-0 flex-none"><Cake p={selected} parts={parts.get(selected.id)} /></div>
          <div className="min-w-0 flex-[1_1_200px]">
            <p className="font-accent text-xs font-medium uppercase tracking-[.12em] text-ribbon">Selected</p>
            <p className="font-display text-[22px] font-bold leading-[1.25]">{selected.title}</p>
            {/* Notes are optional and never forced right after baking (the hardest part of testing). */}
            {selected.status === 'baked' && (
              <Link href={`/project?id=${selected.id}&step=log`} className="text-[13px] font-bold text-espresso-muted underline underline-offset-[3px]">How did it go? Add notes, whenever you like</Link>
            )}
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            {!fresh(selected) && <Link href={`/project?id=${selected.id}&step=cook`} className="inline-flex min-h-[46px] flex-auto items-center justify-center rounded-full border-2 border-rose bg-paper px-5 font-extrabold">Bake again</Link>}
            <Link href={buildHref(selected)} className="inline-flex min-h-[46px] flex-auto items-center justify-center rounded-full bg-ribbon px-[34px] font-extrabold text-white shadow-[inset_0_-3px_0_rgba(0,0,0,.15)]">{fresh(selected) ? 'Keep planning' : 'Open build'}</Link>
            {!fresh(selected) && <Link href={`/project?id=${selected.id}&step=${selected.buildMode === 'blank' ? 'blank' : 'comp'}`} className="inline-flex min-h-[46px] flex-auto items-center justify-center rounded-full border-2 border-rose bg-paper px-5 font-extrabold">✎ Edit</Link>}
          </div>
        </div>
      )}
    </section>
  );
}
