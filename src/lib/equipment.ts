import type { Component, Project, Shape } from './types';
import { styleOf } from './styles';

/**
 * Equipment for the Supplies list. Derived from the cake (type, pans, tiers, parts), never stored per project.
 * Only what the baker already owns is saved (kitchen table), so "Have it" carries over to the next cake.
 */
export type EquipmentGroup = 'pans' | 'tools' | 'assembly';

export interface EquipmentItem {
  id: string; // stable, used as the kitchen key (e.g. "pan-round-8")
  name: string;
  qty?: number;
  group: EquipmentGroup;
  /** must = the bake fails or stalls without it; helps = easier, cleaner or faster. */
  need: 'must' | 'helps';
  why: string;
  /** What to use if you don't have it. */
  swap?: string;
  usedBy: string[];
}

const SHAPE_PAN: Partial<Record<Shape, string>> = { round: 'round pan', square: 'square pan', oval: 'oval pan', ring: 'entremet ring', dome: 'dome mold' };

/** Every piece of equipment this cake needs, pans first. */
export function equipmentFor(p: Project, components: Component[]): EquipmentItem[] {
  const parts = components.filter((c) => c.included);
  const has = (k: Component['kind']) => parts.filter((c) => c.kind === k).map((c) => c.name);
  const items = new Map<string, EquipmentItem>();
  const add = (it: Omit<EquipmentItem, 'usedBy'> & { usedBy?: string[] }) => {
    const prev = items.get(it.id);
    if (prev) {
      prev.usedBy = [...new Set([...prev.usedBy, ...(it.usedBy ?? [])])];
      if (it.need === 'must') prev.need = 'must';
      if (it.qty) prev.qty = Math.max(prev.qty ?? 0, it.qty);
      return;
    }
    items.set(it.id, { usedBy: [], ...it });
  };
  const style = styleOf(p);
  const { shape, tiers } = p.size;

  // Pans
  if (p.dessertType === 'cheesecake' || p.dessertType === 'ice-cream-cake') {
    const d = tiers[0]?.sizeIn ?? 9;
    add({ id: `pan-springform-${d}`, name: `${d} in springform pan`, group: 'pans', need: 'must', why: 'The side unlatches, so a soft cheesecake comes out without flipping it.', swap: 'A regular cake pan lined with a parchment sling, but the edges may stick.' });
    if (p.dessertType === 'cheesecake' && style === 'baked') {
      add({ id: 'roasting-pan', name: 'Roasting pan (for a water bath)', group: 'pans', need: 'helps', why: 'Hot water around the pan bakes the filling gently, which helps stop cracks.', swap: 'A pan of water on the rack below.' });
      add({ id: 'foil-heavy', name: 'Heavy-duty foil', group: 'tools', need: 'helps', why: 'Wraps the springform so the water bath can’t leak in.' });
    }
    if (style === 'basque') add({ id: 'parchment', name: 'Parchment paper', group: 'tools', need: 'must', why: 'Basque cheesecake bakes in crumpled parchment that stands above the pan.' });
  } else if (p.dessertType === 'tart') {
    const d = tiers[0]?.sizeIn ?? 9;
    add({ id: `pan-tart-${d}`, name: `${d} in tart pan, removable bottom`, group: 'pans', need: 'must', why: 'The bottom pushes up, so the crust comes out whole.' });
    add({ id: 'rolling-pin', name: 'Rolling pin', group: 'tools', need: 'must', why: 'Rolls the crust even so it bakes evenly.', swap: 'A smooth bottle.' });
    if (style === 'baked') add({ id: 'pie-weights', name: 'Pie weights', group: 'tools', need: 'helps', why: 'Keeps the crust flat while it blind-bakes.', swap: 'Dry beans or rice on parchment.' });
  } else if (shape === 'cupcake') {
    const n = tiers[0]?.sizeIn ?? 12;
    add({ id: 'pan-muffin-12', name: '12-cup muffin tin', qty: Math.ceil(n / 12), group: 'pans', need: 'must', why: `${n} cupcakes at 12 a tin.`, swap: 'One tin, baked in batches.' });
    add({ id: 'liners', name: 'Cupcake liners', qty: n, group: 'tools', need: 'helps', why: 'Easy release and easy carrying.' });
  } else if (shape === 'sheet') {
    add({ id: 'pan-sheet-9x13', name: '9×13 in pan', group: 'pans', need: 'must', why: 'The size the amounts are scaled to.' });
  } else if (shape === 'jelly-roll') {
    add({ id: 'pan-jelly-roll', name: '10×15 in rimmed jelly roll pan', group: 'pans', need: 'must', why: 'A thin, even sheet of sponge rolls without cracking.' });
    add({ id: 'parchment', name: 'Parchment paper', group: 'tools', need: 'must', why: 'Lines the pan so the thin sponge peels off.' });
    add({ id: 'towel', name: 'Clean kitchen towel', group: 'tools', need: 'must', why: 'Roll the warm sponge in it so it sets in shape.' });
  } else if (shape === 'bundt') {
    add({ id: `pan-bundt-${tiers[0]?.sizeIn ?? 10}`, name: `${tiers[0]?.sizeIn ?? 10} in bundt pan`, group: 'pans', need: 'must', why: 'The fluted tube shape.' });
  } else if (shape === 'tube') {
    add({ id: `pan-tube-${tiers[0]?.sizeIn ?? 10}`, name: `${tiers[0]?.sizeIn ?? 10} in tube pan, ungreased`, group: 'pans', need: 'must', why: 'Chiffon and angel food climb the bare sides. A greased or nonstick pan makes them collapse.' });
    add({ id: 'bottle', name: 'Bottle to cool it upside down', group: 'tools', need: 'helps', why: 'Hanging upside down keeps the cake tall while it cools.' });
  } else {
    const pan = SHAPE_PAN[shape] ?? `${shape} pan`;
    for (const t of tiers) {
      add({
        id: `pan-${shape}-${t.sizeIn}`, name: `${t.sizeIn} in ${pan}`, qty: Math.min(t.layers, 3), group: 'pans', need: 'must',
        why: t.layers > 1 ? `One per layer bakes them all at once (${t.layers} layers).` : 'The size the amounts are scaled to.',
        swap: t.layers > 1 ? 'Fewer pans, baked in batches. Keep the rest of the batter at room temperature.' : undefined,
      });
    }
  }
  if (['round', 'square', 'oval', 'sheet'].includes(shape) && p.dessertType === 'cake') {
    add({ id: 'parchment', name: 'Parchment paper', group: 'tools', need: 'helps', why: 'Rounds in the pan bottoms mean layers never stick.' });
  }

  // Tools from the parts
  const sponge = has('sponge');
  const frosting = has('frosting');
  if (sponge.length || frosting.length || has('mousse').length) {
    add({ id: 'mixer', name: 'Hand or stand mixer', group: 'tools', need: 'must', usedBy: [...sponge, ...frosting, ...has('mousse')], why: 'Creaming butter and whipping buttercream or cream by hand takes a long time and tires your arm.', swap: 'A whisk and patience, about 15–20 minutes of beating.' });
  }
  if (sponge.length) add({ id: 'wire-rack', name: 'Wire cooling rack', group: 'tools', need: 'helps', usedBy: sponge, why: 'Layers cool faster and don’t steam on the bottom.' });
  if (has('soak').length) add({ id: 'pastry-brush', name: 'Pastry brush', group: 'tools', need: 'helps', usedBy: has('soak'), why: 'Spreads the syrup evenly without soaking one spot.', swap: 'A spoon, drizzled slowly.' });
  const cooked = [...has('filling'), ...has('insert'), ...has('soak'), ...has('glaze')];
  if (cooked.length) add({ id: 'saucepan', name: 'Small saucepan', group: 'tools', need: 'must', usedBy: cooked, why: 'Cooks the syrup, curd, jam or glaze.' });
  if (has('glaze').length) add({ id: 'thermometer', name: 'Instant-read thermometer', group: 'tools', need: 'helps', usedBy: has('glaze'), why: 'Glazes and ganache pour best at a set temperature.' });
  if (has('mousse').length || has('insert').length || style === 'entremet') {
    add({ id: 'acetate', name: 'Acetate strips', group: 'assembly', need: 'helps', usedBy: [...has('mousse'), ...has('insert')], why: 'Gives mousse and set layers clean, straight sides.' });
  }
  if (has('crust').length) add({ id: 'food-processor', name: 'Food processor', group: 'tools', need: 'helps', usedBy: has('crust'), why: 'Crushes crumbs for the crust in seconds.', swap: 'A zip bag and a rolling pin.' });

  // Assembly
  if (frosting.length && p.dessertType === 'cake' && !['cupcake', 'bundt', 'tube', 'jelly-roll'].includes(shape)) {
    add({ id: 'offset-spatula', name: 'Offset spatula', group: 'assembly', need: 'must', usedBy: frosting, why: 'Spreads frosting flat without your knuckles dragging through it.', swap: 'A butter knife, slower and messier.' });
    add({ id: 'bench-scraper', name: 'Bench scraper', group: 'assembly', need: 'helps', usedBy: frosting, why: 'Smooths the sides straight.' });
    add({ id: 'turntable', name: 'Cake turntable', group: 'assembly', need: 'helps', usedBy: frosting, why: 'Spin instead of walking around the cake.', swap: 'A plate on an upturned bowl.' });
  }
  if (has('filling').length && frosting.length) add({ id: 'piping-bag', name: 'Piping bag', group: 'assembly', need: 'helps', usedBy: has('filling'), why: 'Pipes a frosting ring (a dam) so soft filling stays inside the layers.', swap: 'A zip bag with a corner cut off.' });
  if (tiers.length > 1 && !['cupcake', 'sheet', 'jelly-roll', 'bundt', 'tube'].includes(shape)) {
    add({ id: 'cake-boards', name: 'Cake boards, one per tier', qty: tiers.length, group: 'assembly', need: 'must', why: 'Each tier sits on its own board so it can be stacked and moved.' });
    add({ id: 'dowels', name: 'Dowels or thick straws', qty: (tiers.length - 1) * 4, group: 'assembly', need: 'must', why: 'About 4 under every upper tier carry its weight, so the bottom tier doesn’t sink.' });
  }

  // Basics every bake uses
  add({ id: 'scale', name: 'Kitchen scale', group: 'tools', need: 'helps', why: 'Grams are more accurate than cups, and every amount here can show in grams.', swap: 'Measuring cups and spoons.' });
  add({ id: 'bowls', name: 'Mixing bowls and a rubber spatula', group: 'tools', need: 'must', why: 'For mixing every part.' });

  const order: Record<EquipmentGroup, number> = { pans: 0, tools: 1, assembly: 2 };
  return [...items.values()].sort((a, b) => order[a.group] - order[b.group] || (a.need === b.need ? 0 : a.need === 'must' ? -1 : 1));
}

export const GROUP_LABEL: Record<EquipmentGroup, string> = { pans: 'Pans', tools: 'Tools', assembly: 'Assembly' };
