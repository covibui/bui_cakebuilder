import { describe, expect, it } from 'vitest';
import { WIZARD, firstStep, nextStep, resolveStep } from '../flows';
import { bakeTimeline, clampDay, squeezedParts } from '../plan';
import { blankProject } from '../repo';
import type { Component } from '../types';

describe('plan flows', () => {
  it('orders Inspire me as request → type → size → flavors → inside → build', () => {
    expect(WIZARD.inspire.map(([s]) => s)).toEqual(['request', 'type', 'size', 'flavor', 'comp', 'build']);
  });
  it('skips the request for I know what I want', () => {
    expect(firstStep('know')).toBe('type');
    expect(WIZARD.know.some(([s]) => s === 'request')).toBe(false);
    expect(nextStep('know', 'size')).toBe('flavor');
  });
  it('sends the blank builder to one screen', () => {
    expect(firstStep('blank')).toBe('blank');
    expect(nextStep('blank', 'blank')).toBe('build');
    expect(resolveStep('blank', 'comp')).toBe('blank');
  });
  it('redirects the old fork step', () => {
    expect(resolveStep('inspire', 'fork')).toBe('type');
    expect(resolveStep('know', 'request')).toBe('type');
  });
  it('creates a project in the chosen mode', () => {
    expect(blankProject('inspire').buildMode).toBe('inspire');
  });
});

const c = (o: Partial<Component>): Component => ({ id: o.name ?? 'x', projectId: 'p', kind: 'sponge', name: 'x', why: '', tag: 'base', included: true, makeAheadDay: 0, recipeId: null, feeds: [], ...o });

describe('bake days', () => {
  const parts = [c({ name: 'Sponge', makeAheadDay: -1 }), c({ name: 'Curd', kind: 'filling', makeAheadDay: -2 })];
  it('folds earlier days into the first bake day', () => {
    expect(clampDay({ bakeDays: 2 }, -2)).toBe(-1);
    expect(clampDay({ bakeDays: 1 }, -2)).toBe(0);
    expect(clampDay({}, -3)).toBe(-3);
  });
  it('puts everything on one day and flags what got squeezed', () => {
    const p = { ...blankProject(), bakeDays: 1 as const };
    expect(bakeTimeline(p, parts).map((d) => d.offset)).toEqual([0]);
    expect(squeezedParts(p, parts).map((x) => x.name)).toEqual(['Sponge', 'Curd']);
  });
});
