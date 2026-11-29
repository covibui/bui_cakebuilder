'use client';

import { useEffect, useState } from 'react';
import type { Bundle } from '@/lib/repo';
import { bakeTimeline, componentGaps, planComponents, shoppingList, squeezedParts } from '@/lib/plan';
import { saveProject, setHaveIt, useKitchen } from '@/lib/repo';
import { equipmentFor, type EquipmentItem } from '@/lib/equipment';
import { Sticker } from './TypeStep';
import { displayAmount } from '@/lib/units';
import { DESSERT_LABEL } from '@/lib/templates';
import { processTips } from '@/lib/processRules';
import { Button, Card, FieldLabel, H1, H2, NextRow, Note, Segmented } from '@/components/ui';
import { closestCakeColor } from '@/lib/cakeColors';
import type { Component } from '@/lib/types';
import { sectionForm } from '@/lib/styles';
import { CitationKey, CitationProvider, CitedText, CrossSection, Mark, UnitToggle, useUnitPref } from '@/components/recipe';
import { HandoffPanel, RecipeSource } from '@/components/sources';
import type { StepProps } from './ProjectFlow';

/** Built from a request: a small pink envelope with their words sticking out. */
function RequestEnvelope({ who, words }: { who: string; words: string }) {
  return (
    <div role="img" aria-label={`${who || 'Their'} original request: ${words}`} className="absolute -bottom-8 -right-3 z-[3] h-[124px] w-[124px] rotate-[7deg] scale-[.85] sm:-left-16 sm:bottom-6 sm:right-auto sm:-rotate-[8deg] sm:scale-100">
      <div className="absolute inset-x-2.5 top-0 h-[90px] -rotate-[4deg] overflow-hidden border border-latte bg-paper px-2 py-1.5 font-hand text-base font-semibold leading-[17px] shadow-sm">
        {who ? `${who}: ` : ''}“{words}”
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[66px] rounded bg-rose shadow-[0_4px_8px_rgba(74,52,44,.2)] [background:linear-gradient(to_top_right,#EBB2BC_50%,transparent_50.5%)_left/50%_100%_no-repeat,linear-gradient(to_top_left,#EBB2BC_50%,transparent_50.5%)_right/50%_100%_no-repeat,var(--rose)]" />
      <span aria-hidden className="absolute bottom-5 left-1/2 -ml-[9px] h-[18px] w-[18px] rounded-full bg-ribbon text-center text-[10px] leading-[18px] text-white">♥</span>
    </div>
  );
}

/** Supplies: equipment first (a missing springform stops the bake; groceries don't), then ingredients. */
function Supplies({ equipment, kitchen, children }: { equipment: EquipmentItem[]; kitchen: Set<string>; children: React.ReactNode }) {
  const must = equipment.filter((e) => e.need === 'must');
  const helps = equipment.filter((e) => e.need === 'helps');
  const missing = must.filter((e) => !kitchen.has(e.id));
  const row = (e: EquipmentItem, i: number) => {
    const have = kitchen.has(e.id);
    return (
      <li key={e.id} className="flex gap-3 py-1.5">
        <input type="checkbox" id={`have-${e.id}`} className="mt-1.5 h-5 w-5 shrink-0 accent-ribbon" style={{ rotate: `${[-2, 1.5, -1, 2][i % 4]}deg` }} checked={have} onChange={() => setHaveIt(e.id, e.name, !have)} />
        <label htmlFor={`have-${e.id}`} className="min-w-0 flex-1">
          <span className={`block font-hand text-2xl font-semibold leading-7 ${have ? 'line-through decoration-2 opacity-55' : ''}`}>{e.name}{e.qty && e.qty > 1 ? ` × ${e.qty}` : ''}</span>
          <span className="block text-[13px] leading-[18px] text-espresso-muted">{e.why}</span>
          {e.swap && !have && <span className="block font-hand text-lg leading-[22px] text-ribbon">Don’t have it? {e.swap}</span>}
        </label>
      </li>
    );
  };
  return (
    <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-2">
      <section aria-labelledby="eq-h" className="min-w-0">
        <h3 id="eq-h" className="font-hand text-4xl font-bold leading-10">Equipment</h3>
        <p className="mb-2 text-sm text-espresso-muted">
          {missing.length ? `${missing.length} to get before you bake.` : 'You have every must-have tool.'} Tick what you own. It’s remembered for your next cake.
        </p>
        <ul>{must.map(row)}</ul>
        {helps.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer font-hand text-[22px] leading-[26px]">makes it easier ({helps.length})</summary>
            <ul>{helps.map(row)}</ul>
          </details>
        )}
      </section>
      <section aria-labelledby="ing-h" className="min-w-0 rotate-[.6deg] drop-shadow-[0_6px_10px_rgba(74,52,44,.18)]">
        <div className="legal-pad py-8 pl-[52px] pr-5">
          <h3 id="ing-h" className="mb-2 font-display text-xl font-bold">Ingredients</h3>
          {children}
        </div>
      </section>
    </div>
  );
}

type Tab = 'recipe' | 'section' | 'shop' | 'time';

/** Loading: the cake sticker, a flash, then the polaroid of the cut cake. Once per project per session. */
function useBakeIntro(id: string) {
  // BuildStep only mounts in the browser (the project loads from IndexedDB), so storage is safe here.
  const [on, setOn] = useState(() => {
    try {
      const key = `intro:${id}`;
      const seen = sessionStorage.getItem(key) === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      sessionStorage.setItem(key, '1');
      return !seen;
    } catch {
      return false; // storage off: skip the intro
    }
  });
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => setOn(false), 1600);
    return () => clearTimeout(t);
  }, [on]);
  return on;
}

export default function BuildStep({ bundle, go }: { bundle: Bundle } & StepProps) {
  const p = bundle.project;
  const intro = useBakeIntro(p.id);
  const [tab, setTab] = useState<Tab>('recipe');
  const [editing, setEditing] = useState<string | null>(null);
  const [pref, setPref] = useUnitPref();
  const plans = planComponents(p, bundle.components, bundle.recipes);
  const included = bundle.components.filter((c) => c.included).sort((a, b) => a.makeAheadDay - b.makeAheadDay);
  const gaps = componentGaps(p, bundle.components);
  const shop = shoppingList(plans);
  const days = bakeTimeline(p, bundle.components);
  const missing = included.filter((c) => !c.recipeId);
  const squeezed = squeezedParts(p, bundle.components);
  const gear = equipmentFor(p, bundle.components);
  const kitchen = useKitchen() ?? new Set<string>();
  const tips = processTips(p);
  const pans = p.size.shape === 'sheet' ? '9×13 in sheet' : p.size.shape === 'jelly-roll' ? '10×15 in jelly roll pan' : p.size.shape === 'bundt' || p.size.shape === 'tube' ? `${p.size.tiers[0]?.sizeIn ?? 10} in ${p.size.shape} pan` : p.size.tiers.map((t) => (p.size.shape === 'cupcake' ? `${t.sizeIn} cupcakes` : `${t.sizeIn} in ${p.size.shape} × ${t.layers}`)).join(' + ');

  const dayLabel = (c: Component) => days.find((d) => d.offset === c.makeAheadDay)?.label;

  const editingComp = included.find((c) => c.id === editing);
  if (editingComp) {
    const plan = plans.find((x) => x.component.id === editingComp.id);
    return (
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <div><Button quiet small onClick={() => setEditing(null)}>← Back to your build</Button></div>
        <div className="flex flex-col gap-1">
          <H1>Change the {editingComp.name.toLowerCase()} recipe</H1>
          <p className="text-espresso-muted">Paste a link, ask AI, or type your own. Amounts rescale to your pans.</p>
        </div>
        <Card tape="gingham"><RecipeSource component={editingComp} recipe={plan?.recipe} onDone={() => setEditing(null)} /></Card>
      </section>
    );
  }

  if (intro) {
    return (
      <div role="status" aria-label="Building your cake" className="grid min-h-[60vh] place-items-center">
        <div className="bake-intro relative">
          <Sticker name="round" size={120} className="bake-intro-cake" />
          <span aria-hidden className="bake-intro-flash" />
          <figure className="bake-intro-polaroid polaroid absolute inset-0 m-auto h-fit w-56 -rotate-2 shadow-polaroid">
            <div className="polaroid-photo"><CrossSection components={bundle.components} size={p.size} form={sectionForm(p)} bare /></div>
            <figcaption className="polaroid-caption">your cake ♡</figcaption>
          </figure>
        </div>
      </div>
    );
  }

  return (
    <CitationProvider>
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <H1>{p.title}</H1>
            <p className="font-accent text-sm font-medium text-espresso-muted">
              {DESSERT_LABEL[p.dessertType]} for {p.request.forWho || 'someone'} · {p.request.servings ?? '?'} servings · {pans}
              {p.request.date && ` · ${p.request.date}`}
            </p>
          </div>
          <UnitToggle pref={pref} setPref={setPref} />
        </header>

        <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3">
          <figure className="polaroid w-full -rotate-1 shadow-polaroid">
            <div className="polaroid-photo"><CrossSection components={bundle.components} size={p.size} form={sectionForm(p)} bare /></div>
            <figcaption className="polaroid-caption">{p.request.forWho ? `for ${p.request.forWho} ♡` : 'your cake ♡'}</figcaption>
            {p.request.words && <RequestEnvelope who={p.request.forWho} words={p.request.words} />}
          </figure>
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
            {included.map((c) => <li key={c.id} className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-xs" style={{ background: `var(--${closestCakeColor(c.name, c.kind)})` }} />{c.name}</li>)}
          </ul>
          <Button small onClick={() => go(p.buildMode === 'blank' ? 'blank' : 'comp')}>✎ Edit cake</Button>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
            <Segmented label="View" value={tab} onChange={setTab} options={[['recipe', 'Written recipe'], ['section', '2D cross-section'], ['shop', 'Supplies'], ['time', 'Bake timeline']]} />

            {gaps.map((g) => <Note key={g} tone="warn">{g}</Note>)}
            {tips.length > 0 && (
              <Card label="Before you start">
                <ul className="flex flex-col gap-1.5">
                  {tips.map((t) => (
                    <li key={t.text}>
                      {t.text} <a className="text-sm text-espresso-muted underline" href={t.source.url} target="_blank" rel="noreferrer">source</a><Mark kind="source" />
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {plans.flatMap((x) => x.warnings).map((w) => <Note key={w} tone="warn">{w}</Note>)}

            {tab === 'recipe' && (
              <div className="flex flex-col gap-6">
                {missing.length > 0 && <HandoffPanel bundle={bundle} />}
                <CitationKey />
                {included.map((c, i) => {
                  const plan = plans.find((x) => x.component.id === c.id);
                  const isEditing = editing === c.id;
                  return (
                    <Card key={c.id} tape={i === 0 ? 'gingham' : undefined} className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span aria-hidden className="h-8 w-3 shrink-0 rounded-pill shadow-[inset_0_0_0_1px_rgba(74,52,44,.15)]" style={{ background: `var(--${closestCakeColor(c.name, c.kind)})` }} />
                          <div>
                            <H2>{c.name}</H2>
                            <p className="font-accent text-xs font-medium uppercase tracking-[.12em] text-espresso-muted">{dayLabel(c)}</p>
                          </div>
                        </div>
                        {/* Round 8 fix: changing a recipe is a labeled action in the card, not hidden. */}
                        {plan && !isEditing && <Button small onClick={() => setEditing(c.id)}>✎ Change recipe</Button>}
                      </div>
                      {plan && !isEditing ? (
                        <>
                          <FieldLabel>Ingredients · scaled for your pans</FieldLabel>
                          <ul className="grid gap-x-8 sm:grid-cols-2">
                            {plan.ingredients.map((ing) => (
                              <li key={ing.name} className="flex justify-between gap-3 border-b border-dashed border-latte py-1.5">
                                <span>{ing.name}</span>
                                <span className="font-accent font-medium">{displayAmount(ing, ing.scaled, pref)}</span>
                              </li>
                            ))}
                          </ul>
                          <FieldLabel>Method</FieldLabel>
                          <ol className="flex list-decimal flex-col gap-1 pl-5 leading-7">
                            {plan.recipe.steps.map((st, k) => (
                              <li key={k}><CitedText text={st.text} recipeId={plan.recipe.id} citations={bundle.citations} /></li>
                            ))}
                          </ol>
                          {/* Round 8 fix: feedback sits where problems are noticed. */}
                          <p className="flex flex-wrap items-center gap-1 self-start rounded-pill bg-butter py-1 pl-3 pr-1 text-xs font-bold">
                            Something off in this recipe?
                            <Button quiet small className="min-h-7 text-[13px]" onClick={() => setEditing(c.id)}>Fix it</Button>
                          </p>
                        </>
                      ) : (
                        <RecipeSource component={c} recipe={plan?.recipe} onDone={() => setEditing(null)} />
                      )}
                    </Card>
                  );
                })}
                {missing.length === 0 && included.length > 0 && <HandoffPanel bundle={bundle} />}
              </div>
            )}

            {tab === 'section' && (
              <Card tape="rose" label="2D cross-section" className="flex flex-col items-center gap-3">
                <CrossSection components={bundle.components} size={p.size} form={sectionForm(p) === 'swirl' ? 'swirl' : 'stack'} scale={1.8} />
                <ul className="flex w-full flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
                  {included.map((c) => <li key={c.id} className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-full" style={{ background: `var(--${closestCakeColor(c.name, c.kind)})` }} />{c.name}</li>)}
                </ul>
              </Card>
            )}

            {tab === 'shop' && (
              <Supplies equipment={gear} kitchen={kitchen}>
                {shop.length === 0 ? (
                  <p className="text-sm text-espresso-muted">Add recipes to list the ingredients.</p>
                ) : (
                  <ul>
                    {shop.map((it) => (
                      <li key={`${it.name}|${it.unit}`} className="flex justify-between gap-3 py-2">
                        <span className="min-w-0">
                          <b>{it.name}</b>
                          <span className="block text-xs text-espresso-muted">{it.usedBy.join(', ')}</span>
                        </span>
                        <span className="font-accent font-medium">{displayAmount({ name: it.name, amount: it.total, unit: it.unit, needsScale: it.needsScale }, it.total, pref)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Supplies>
            )}

            {tab === 'time' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <FieldLabel>Bake over</FieldLabel>
                  <Segmented label="Bake days" value={p.bakeDays ? String(p.bakeDays) as '1' | '2' | '3' : undefined} onChange={(v) => saveProject({ ...p, bakeDays: Number(v) as 1 | 2 | 3 })} options={[['1', '1 day'], ['2', '2 days'], ['3', '3 days']]} />
                </div>
                {squeezed.length > 0 && (
                  <Note tone="warn">Tight: {squeezed.map((c) => c.name.toLowerCase()).join(', ')} usually {squeezed.length > 1 ? 'need' : 'needs'} more lead time to chill or set. Moved to the first bake day.</Note>
                )}
              <ol className="flex flex-col gap-5">
                {days.map((d, i) => (
                  <li key={d.offset}>
                    <Card tape={(['pistachio', 'latte', 'rose'] as const)[i % 3]} label={d.label}>
                      <ul className="flex flex-col gap-1.5">
                        {d.tasks.map((t) => (
                          <li key={t.text} className="flex gap-2">
                            <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ribbon" />
                            <span>
                              {t.text}
                              {t.sourceUrl && <> <a className="text-sm text-espresso-muted underline" href={t.sourceUrl} target="_blank" rel="noreferrer">source</a><Mark kind="source" /></>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </li>
                ))}
              </ol>
              </div>
            )}

            <NextRow hint={plans.length === 0 ? 'Add recipes to start baking.' : `Next: cook mode, step by step${days[0] ? `, starting ${days[0].label.toLowerCase()}` : ''}.`}>
              <Button primary onClick={() => go('cook')} disabled={plans.length === 0}>Start baking →</Button>
            </NextRow>
        </div>
      </section>
    </CitationProvider>
  );
}
