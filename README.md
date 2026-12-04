# Cake Builder

A personal PWA for planning ambitious cakes, cheesecakes, tarts and ice cream cakes. You pick the type, size, flavors and what goes inside (or build it layer by layer). The app gives you scaled recipes with cited sources, a shopping list and a bake timeline.

## v1 decisions
- **PWA**: Next.js (App Router) + Tailwind, hosted on Vercel free tier.
- **Storage**: device only (IndexedDB via Dexie), built so sync can be added later.
- **AI**: copy-prompt handoff. The app writes the prompt, you paste it into Claude and paste the JSON reply back. A built-in API key can replace this later without a rewrite.
- **Units**: cups by default with a grams toggle, grams always when a scale is needed, °F always.

The full data model lives in the "Cake Builder — Data Model v1" doc.

## Flows (hi-fi design)
Home offers three ways to start. All three end on a short baking animation, then Your build.

| Start | Steps |
| --- | --- |
| Inspire me | Request (5 questions) → Type → Size & servings → Flavors → Inside |
| I know what I want | Type → Size & servings → Flavors → Inside (steps 2–5; no Request) |
| Blank builder | One screen: shape, size, servings and tiers, then stack parts in a 2D cross-section |

- **Inside (step 5)** is a 2D cross-section builder. Parts suggested from the chosen flavors carry the ✦ star; users add from the library, reorder, remove, and edit the selected layer.
- **Blank builder** shows "Popular starters" (no star) on an empty cake, then "Goes with what's in your cake ✦" once parts are added.
- **The cake render is the reward**: it appears only on Your build, after the wizard.
- **Your build** is a vertical journal: build page on top, recipe page below with a fixed height; extra recipe cards fold out as panels. Views: written recipe, supplies (equipment + ingredients), bake timeline (1, 2 or 3 bake days), plus a 2D cross-section tab.
- Sample cake across all screens: Layer cake for Sam, 24 servings, 2 tiers (6 in on 8 in).
- **After baking:** cook mode has ✎ Edit on every step (saves to the recipe). Done baking goes to Your cakes, not a survey. Each saved cake offers Open build · Bake again · Edit, plus an optional "How did it go?" link to bake notes.
- **In the app:** all three ways in, the Type step, the tier diagram, the step 5 builder, the blank builder, the loading animation, Edit cake, the 2D tab, bake days and the torn shopping list match the screens. Not yet: the fixed-height recipe page with fold-out panels (the app shows one long column).
- Type and shape icons are Bri's own sticker art in `public/stickers/`, cropped, not redrawn.
- Screens, site map and drafts: the "Cake Builder — Hi-fi Screens" design canvas (desktop 1280, tablet 768, phone 390).

## Code map
| File | What it does |
| --- | --- |
| `src/lib/types.ts` | Data model v1 types |
| `src/lib/db.ts` | IndexedDB tables; seeds the flavor library |
| `src/lib/scaling.ts` | Pan area scaling, rounding, tier suggestions |
| `src/lib/units.ts` | Cups/grams display, °F |
| `src/lib/plan.ts` | Scaled components (incl. foundation feeds), shopping list, timeline, gaps |
| `src/lib/citations.ts` | `{A1\|text}` citation marks; assumption → tested |
| `src/lib/handoff.ts` | Copy-prompt builder and reply validator |
| `src/lib/recipeLink.ts` + `src/app/api/recipe-from-link` | Reads schema.org recipe data from pasted links |
| `src/lib/balance.ts` | Taste-profile warnings |
| `src/lib/processRules.ts` | Cheesecake (baked, no-bake, Basque) and ice cream cake timing rules, each with a source |
| `src/lib/flavors.ts` | 25-flavor seed library |
| `src/lib/templates.ts`, `stack.ts` | Starting components per dessert type; cross-section bands |
| `src/lib/ingredientLine.ts` | Reads "1 ½ cups sugar" lines from links and manual entry |
| `src/lib/bakeLog.ts` | Bake log → your note leads the recipe, guesses become tested |
| `src/lib/repo.ts` | Database operations and live-query hooks |
| `src/lib/equipment.ts` | Equipment for Supplies, worked out from the cake (pans per tier, springform, mixer, boards and dowels…); owned tools live in the `kitchen` table |
| `src/lib/flows.ts` | The three ways in: step order per start, step numbering, old-link redirects |
| `src/components/flow/*` | The story: request → type → size → flavors → inside → build → cook → your cakes (notes optional) |
| `public/sw.js` | Offline: saved cakes and cook mode open with no connection |

## Run
```bash
npm install
npm run dev   # http://localhost:3000
npm test      # logic tests
```
