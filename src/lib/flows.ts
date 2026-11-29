import type { BuildMode } from './types';

/** Plan steps, then build, cook and log. 'fork' is the old "How to build" step, kept as a redirect. */
export type Step = 'request' | 'type' | 'size' | 'flavor' | 'comp' | 'blank' | 'build' | 'cook' | 'log' | 'done' | 'fork';

/** One wizard per way in (hi-fi plan flows): Inspire me, I know what I want, Blank builder. */
export const WIZARD: Record<BuildMode, [Step, string][]> = {
  inspire: [['request', 'Request'], ['type', 'Type'], ['size', 'Size & servings'], ['flavor', 'Flavors'], ['comp', 'Inside'], ['build', 'Your build']],
  // No Request tab; numbering starts at 2 so the steps line up with Inspire me.
  know: [['type', 'Type'], ['size', 'Size & servings'], ['flavor', 'Flavors'], ['comp', 'Inside'], ['build', 'Your build']],
  blank: [['blank', 'Build it'], ['build', 'Your build']],
};

export const STEP_START: Record<BuildMode, number> = { inspire: 1, know: 2, blank: 1 };

export function firstStep(mode: BuildMode): Step {
  return WIZARD[mode][0][0];
}

/** The step after this one in the mode's wizard; build is the end of planning. */
export function nextStep(mode: BuildMode, step: Step): Step {
  const w = WIZARD[mode];
  const i = w.findIndex(([s]) => s === step);
  return i >= 0 && i < w.length - 1 ? w[i + 1][0] : 'build';
}

/** Old links and steps that don't belong to the mode land on the closest one. */
export function resolveStep(mode: BuildMode, step: Step | null): Step {
  if (!step) return firstStep(mode);
  if (step === 'fork') return mode === 'blank' ? 'blank' : 'type';
  if (mode === 'blank' && ['request', 'type', 'size', 'flavor', 'comp'].includes(step)) return 'blank';
  if (mode !== 'blank' && step === 'blank') return 'comp';
  if (mode === 'know' && step === 'request') return 'type';
  return step;
}

export const START_OPTIONS: { mode: BuildMode; title: string; text: string; then: string; tape: 'rose' | 'pistachio' | 'latte' }[] = [
  { mode: 'know', title: 'I know what I want', text: 'Pick the type, size and flavors yourself.', then: 'Next: choose the type.', tape: 'rose' },
  { mode: 'inspire', title: 'Inspire me', text: 'Ideas from their words and popular pairings.', then: 'Next: who it’s for and what they asked for.', tape: 'pistachio' },
  { mode: 'blank', title: 'Blank builder', text: 'Start empty and add every part yourself.', then: 'Next: the empty cake, ready for layers.', tape: 'latte' },
];
