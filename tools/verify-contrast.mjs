#!/usr/bin/env node
/*
 * Verifies the token files against the gates in docs/SPEC.md. Exits non-zero
 * on any failure, so it can gate a release.
 *
 * It PARSES the CSS rather than generating it. The stylesheets are the source
 * of truth; this script is an independent check on them. A generator that
 * emitted both would only ever prove it agreed with itself.
 *
 * Zero dependencies on purpose — this repo has no build, and adding a
 * toolchain to check eight colors would cost more than it returns.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { oklchToSrgb, hexToRgb, rgbToHex, contrast, inGamut, srgbToOklab } from './color.mjs';

/*
 * Defaults to this repo. An optional path argument points it at another tree —
 * which is how `test/verify.test.mjs` proves the gates REJECT: it copies the
 * tokens to a temp dir, breaks one thing, and runs this against the copy.
 * Nothing else passes an argument, so normal use is unchanged.
 */
const root = process.argv[2]
  ? resolve(process.argv[2])
  : join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

/* ---- gates ---- */
const GATES = {
  textOnTint: 4.5, // AA normal text on its own categorical fill
  textOnSurface: 4.5, // the same fg used as a bare label on the page
  tintOnSurface: 1.2, // the fill has to be perceptible at all
  borderOnTint: 1.3, // the edge has to be visible against what it edges
  paritySpread: 0.25, // max-min WCAG contrast across the slots, per theme
  minDeltaOklab: 0.02, // adjacent tints must be tellable apart
  chromaCeiling: 0.091, // --teal-300; the scale may not out-shout the brand
  semanticText: 4.5, // base.css text pairs
};

/*
 * COMPLETENESS, as opposed to correctness. Every gate above checks a value it
 * finds; these declare what must BE there, and they exist because on
 * 2026-09-09 a review removed --data-8 and this script still reported "All
 * gates pass." It checked whichever slots it happened to parse.
 *
 * Three ways that failed silently, all now covered: a slot missing from both
 * themes, a slot missing from ONE theme (the worse case — light and dark are
 * authored together precisely because neither is derivable from the other),
 * and a role missing from a slot, which reached a crash instead of a verdict.
 *
 * A verifier that cannot fail is not a verifier. `npm test` breaks each of
 * these on purpose and asserts a non-zero exit.
 */
const CATEGORICAL_SLOTS = 8; // --data-1 … --data-8; SPEC.md §4
const ROLES = ['surface', 'fg', 'border'];
const THEMES = ['light', 'dark'];
const SEMANTIC_TOKENS = [
  'fg', 'fg-muted', 'accent', 'accent-hover', 'accent-fg',
  'surface', 'surface-card', 'surface-sunken',
];

/*
 * The status layer shares the categorical hue space on purpose (red danger at
 * 27 against --data-1 at 25, green success at 150 against --data-4 at 150) and
 * is separated from it by chroma instead. That separation is the whole reason
 * a status reads as urgent rather than as a category, so it is a gate rather
 * than a note: every status role must be authored at strictly higher chroma
 * than the categorical role of the same name, in the same theme.
 */
const STATUS_NAMES = ['danger', 'warning', 'success'];
const EXCLUDED_HUE_BANDS = [
  [178, 202, 'brand teal / --accent'],
  [238, 262, 'navy surface family'],
];

/* Each parser records its two regions here for the drift gate to re-read. */
const REGIONS = {};

/*
 * The light/dark split, in one place. Every parser below sliced on this string
 * independently, and a miss returned `slice(0, -1)` — the whole file minus its
 * last character as "light", one character as "dark". Nothing said so.
 */
const DARK_AT = '@media (prefers-color-scheme: dark)';
function splitThemes(file, css) {
  const i = css.indexOf(DARK_AT);
  if (i === -1) {
    console.error(`FAILED — ${file} has no \`${DARK_AT}\` block. Light and dark are`);
    console.error('  authored together (SPEC.md §4.5); a file with one register is incomplete.');
    process.exit(1);
  }
  return [css.slice(0, i), css.slice(i)];
}

/*
 * DRIFT BETWEEN DUPLICATE DECLARATIONS, which is the failure that looks most
 * like success — the same shape as the --data-8 case in §7.3, one level down.
 *
 * The parsers below build `token -> value` with a regex sweep, so a second
 * declaration of the same token in the same register silently overwrites the
 * first. Whichever copy is authored LAST is the only one any gate ever sees.
 * The other can hold a chroma five times the ceiling, out of sRGB entirely,
 * and this script reports "All gates pass".
 *
 * That is not hypothetical and it is not idle: a consumer with its own theme
 * toggle needs a selector to drive, so the shape in
 * docs/header-footer-design-system.md §4.1 implies a second dark block beside
 * the media query. Two copies of one register is a drift surface by
 * construction. This gate is what makes that shape safe to author — identical
 * copies pass, disagreeing copies fail by name.
 */
function checkDuplicates(file, regions, fail) {
  const DECL = /--([\w-]+):\s*([^;]+);/g;
  // Both files carry example declarations inside doc comments (the
  // --meal-breakfast layer-3 illustration). Those are prose, not authored
  // tokens, and two illustrations of one name would trip this gate for no
  // reason. Strip comments before scanning.
  const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [region, src] of Object.entries({ light: regions[0], dark: regions[1] })) {
    const seen = new Map();
    for (const m of strip(src).matchAll(DECL)) {
      const value = m[2].trim().replace(/\s+/g, ' ');
      const prior = seen.get(m[1]);
      if (prior === undefined) seen.set(m[1], value);
      else if (prior !== value)
        fail(`${file} ${region}: --${m[1]} is declared twice and the copies disagree — \`${prior}\` vs \`${value}\`. Duplicate blocks must stay identical.`);
    }
  }
}

/*
 * THE TWO DARK BLOCKS MUST MATCH — the gate that makes v0.6.0's shape safe.
 *
 * checkDuplicates above catches a token declared twice with different values.
 * It CANNOT catch a token declared in only one of the two blocks, because one
 * declaration has nothing to disagree with. That is the likelier drift: a slot
 * added to the explicit-choice block and forgotten in the media query gives
 * every toggle user a value that system-preference users never get.
 *
 * So compare the blocks as sets, not just as declarations, and require both
 * selectors to be present at all — otherwise deleting one block would simply
 * remove a capability with nothing to report it.
 */
const DARK_MEDIA_SELECTOR = ':root:not([data-theme="light"])';
const DARK_EXPLICIT_SELECTOR = ':root[data-theme="dark"]';

function darkBlockBodies(src) {
  const media = new RegExp(
    '@media \\(prefers-color-scheme: dark\\) \\{\\s*' +
      ':root:not\\(\\[data-theme="light"\\]\\) \\{([\\s\\S]*?)\\n  \\}\\n\\}'
  ).exec(src);
  // Several explicit-choice rules may exist (base.css adds one for
  // `color-scheme`, which declares no custom properties). Merge them.
  const explicit = [...src.matchAll(/:root\[data-theme="dark"\] \{([\s\S]*?)\n\}/g)]
    .map((m) => m[1])
    .join('\n');
  return [media?.[1] ?? null, explicit || null];
}

function checkDarkBlockParity(file, darkSrc, fail) {
  const [mediaBody, explicitBody] = darkBlockBodies(darkSrc);
  if (mediaBody === null)
    return fail(`${file}: no \`${DARK_MEDIA_SELECTOR}\` rule inside the dark media query — a consumer that follows system preference has lost its dark register`);
  if (explicitBody === null)
    return fail(`${file}: no \`${DARK_EXPLICIT_SELECTOR}\` rule — a consumer with its own theme toggle has nothing to drive (SPEC.md §9.1)`);

  const props = (body) =>
    new Map(
      [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim().replace(/\s+/g, ' ')])
    );
  const [a, b] = [props(mediaBody), props(explicitBody)];

  for (const k of a.keys())
    if (!b.has(k)) fail(`${file}: --${k} is in the media-query dark block but missing from ${DARK_EXPLICIT_SELECTOR} — toggle users would not get it`);
  for (const k of b.keys())
    if (!a.has(k)) fail(`${file}: --${k} is in ${DARK_EXPLICIT_SELECTOR} but missing from the media-query dark block — system-preference users would not get it`);
  for (const [k, v] of a)
    if (b.has(k) && b.get(k) !== v)
      fail(`${file}: --${k} differs between the two dark blocks — \`${v}\` vs \`${b.get(k)}\``);
}

/* ---- parse base.css: palette hex + semantic aliases, per theme ---- */
function parseBase() {
  const css = read('tokens/base.css');
  const [lightSrc, darkSrc] = splitThemes('base.css', css);
  REGIONS['base.css'] = [lightSrc, darkSrc];
  const hexes = Object.fromEntries(
    [...css.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]])
  );
  const aliases = (src) =>
    Object.fromEntries(
      [...src.matchAll(/--([\w-]+):\s*var\(--([\w-]+)\)\s*;/g)].map((m) => [m[1], m[2]])
    );
  const resolve = (src) => {
    const a = { ...aliases(lightSrc), ...(src === darkSrc ? aliases(darkSrc) : {}) };
    return Object.fromEntries(
      Object.entries(a)
        .map(([k, v]) => [k, hexes[v]])
        .filter(([, v]) => v)
    );
  };
  return { light: resolve(lightSrc), dark: resolve(darkSrc), hexes };
}

/* ---- parse categorical.css: slot -> {surface, fg, border} as [L,C,H] ---- */
function parseCategorical() {
  const css = read('tokens/categorical.css');
  const [lightSrc, darkSrc] = splitThemes('categorical.css', css);
  REGIONS['categorical.css'] = [lightSrc, darkSrc];
  const grab = (src) => {
    const out = {};
    for (const m of src.matchAll(
      /--data-(\d+)-(surface|fg|border):\s*oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)/g
    )) {
      (out[m[1]] ??= {})[m[2]] = [Number(m[3]) / 100, Number(m[4]), Number(m[5])];
    }
    return out;
  };
  return { light: grab(lightSrc), dark: grab(darkSrc) };
}

/* ---- parse status.css: name -> {surface, fg, border} as [L,C,H] ---- */
function parseStatus() {
  const css = read('tokens/status.css');
  const [lightSrc, darkSrc] = splitThemes('status.css', css);
  REGIONS['status.css'] = [lightSrc, darkSrc];
  const grab = (src) => {
    const out = {};
    for (const m of src.matchAll(
      /--(danger|warning|success)-(surface|fg|border):\s*oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)/g
    )) {
      (out[m[1]] ??= {})[m[2]] = [Number(m[3]) / 100, Number(m[4]), Number(m[5])];
    }
    return out;
  };
  return { light: grab(lightSrc), dark: grab(darkSrc) };
}

/* ---- run ---- */
const base = parseBase();
const cat = parseCategorical();
const status = parseStatus();
const failures = [];
const fail = (msg) => failures.push(msg);
const ok = (v, gate) => (v >= gate ? '' : ' ✗');

console.log('kwp design — token verification\n');

/*
 * ---- drift: duplicate declarations that disagree ----
 * Runs before completeness because a token the gates never see is worse than
 * one that is missing — missing gets reported, unseen gets a pass.
 */
for (const [file, regions] of Object.entries(REGIONS)) {
  checkDuplicates(file, regions, fail);
  checkDarkBlockParity(file, regions[1], fail);
}

/* ---- completeness: what must exist, before checking what it is ---- */
{
  const expected = Array.from({ length: CATEGORICAL_SLOTS }, (_, i) => String(i + 1));
  const seen = {};

  for (const theme of THEMES) {
    const slots = cat[theme] ?? {};
    seen[theme] = Object.keys(slots).sort((a, b) => Number(a) - Number(b));

    for (const id of expected) {
      if (!slots[id]) {
        fail(`${theme}: --data-${id}-* is missing — the scale is ${CATEGORICAL_SLOTS} slots`);
        continue;
      }
      for (const role of ROLES)
        if (!slots[id][role]) fail(`${theme} slot ${id}: --data-${id}-${role} is missing`);
    }

    const extra = seen[theme].filter((id) => !expected.includes(id));
    if (extra.length)
      fail(`${theme}: unexpected slot(s) --data-${extra.join(', --data-')} beyond ${CATEGORICAL_SLOTS} — bump CATEGORICAL_SLOTS and SPEC.md together`);

    for (const name of STATUS_NAMES) {
      const t = (status[theme] ?? {})[name];
      if (!t) { fail(`${theme}: --${name}-* is missing entirely`); continue; }
      for (const role of ROLES)
        if (!t[role]) fail(`${theme}: --${name}-${role} is missing`);
    }

    for (const tok of SEMANTIC_TOKENS)
      if (!base[theme]?.[tok]) fail(`${theme}: --${tok} is missing from base.css`);
  }

  // Light and dark are authored together because neither is derivable from the
  // other. A slot present in one register and absent from the other is the
  // failure that looks most like success.
  if (seen.light.join() !== seen.dark.join())
    fail(`light declares slots [${seen.light.join(', ')}] but dark declares [${seen.dark.join(', ')}] — both registers must carry the same scale`);

  console.log(
    `completeness: ${CATEGORICAL_SLOTS} categorical slots x ${ROLES.length} roles x ${THEMES.length} themes, ` +
      `${STATUS_NAMES.length} status names, ${SEMANTIC_TOKENS.length} semantic tokens; ` +
      `no disagreeing duplicates and both dark blocks matched across ${Object.keys(REGIONS).length} files\n`
  );
}

/*
 * Anything missing means the value gates below would read `undefined`, which
 * throws rather than reporting. Stop at the verdict instead of the stack trace.
 */
if (failures.length) {
  console.error(`FAILED — ${failures.length} completeness violation(s):`);
  for (const f of failures) console.error(`  \u00b7 ${f}`);
  process.exit(1);
}

/* base semantic pairs */
for (const theme of ['light', 'dark']) {
  const s = base[theme];
  console.log(`base.css — ${theme}`);
  for (const [fgTok, bgTok] of [
    ['fg', 'surface'],
    ['fg-muted', 'surface'],
    ['accent', 'surface'],
    ['fg', 'surface-card'],
    ['fg-muted', 'surface-card'],
    ['accent', 'surface-card'],
    ['fg', 'surface-sunken'],
    ['fg-muted', 'surface-sunken'],
    ['accent', 'surface-sunken'],
    // The label on an accent fill. --accent crosses the lightness midpoint
    // between themes, so this pair has to hold in both, hover included.
    ['accent-fg', 'accent'],
    ['accent-fg', 'accent-hover'],
  ]) {
    const c = contrast(hexToRgb(s[fgTok]), hexToRgb(s[bgTok]));
    console.log(`  --${fgTok} on --${bgTok}`.padEnd(34), c.toFixed(2).padStart(6), ok(c, GATES.semanticText));
    if (c < GATES.semanticText)
      fail(`base ${theme}: --${fgTok} on --${bgTok} is ${c.toFixed(2)}:1, gate ${GATES.semanticText}`);
  }

  // Recessed has to be VISIBLE against the card it sits in. The bar is the
  // system's own page/card step in the same theme, not an invented number:
  // WCAG ratios compress between near-identical surfaces. SPEC.md §3.1.
  const card = hexToRgb(s['surface-card']);
  const sunken = contrast(hexToRgb(s['surface-sunken']), card);
  const step = contrast(hexToRgb(s.surface), card);
  console.log('  --surface-sunken on --surface-card'.padEnd(34), sunken.toFixed(2).padStart(6), `(gate ≥${step.toFixed(2)})${ok(sunken, step)}`);
  if (sunken < step)
    fail(`base ${theme}: --surface-sunken on --surface-card is ${sunken.toFixed(2)}:1, below the --surface / --surface-card step of ${step.toFixed(2)}:1 — it would not read as recessed`);
  console.log();
}

/* categorical */
const THEME_BG = { light: 'surface', dark: 'surface' };
for (const theme of ['light', 'dark']) {
  const slots = cat[theme];
  const bgHex = base[theme][THEME_BG[theme]];
  const bg = hexToRgb(bgHex);
  const ids = Object.keys(slots).sort((a, b) => a - b);
  console.log(`categorical.css — ${theme} (on ${bgHex})`);
  console.log('  slot hue  surface   fg        border    t/bg  fg/t  fg/bg b/t   gamut');

  const tintContrasts = [];
  const tintLabs = [];
  let sharedL = null, sharedC = null;

  for (const id of ids) {
    const s = slots[id];
    if (!s.surface || !s.fg || !s.border) { fail(`${theme} slot ${id}: incomplete triple`); continue; }
    const [t, f, b] = [s.surface, s.fg, s.border].map(([L, C, H]) => oklchToSrgb(L, C, H));
    const hue = s.surface[2];

    // gamut
    const gam = [t, f, b].every(inGamut);
    if (!gam) fail(`${theme} slot ${id}: outside sRGB — clipping breaks lightness parity`);

    // chroma ceiling
    for (const [role, v] of Object.entries(s))
      if (v[1] > GATES.chromaCeiling)
        fail(`${theme} slot ${id} ${role}: chroma ${v[1]} exceeds ceiling ${GATES.chromaCeiling}`);

    // hue exclusion
    for (const [lo, hi, why] of EXCLUDED_HUE_BANDS)
      if (hue >= lo && hi >= hue) fail(`${theme} slot ${id}: hue ${hue} collides with ${why}`);

    // parity inputs — every slot in a theme must share L and C per role
    const sig = [s.surface[0], s.surface[1]].join('/');
    sharedL ??= sig;
    if (sig !== sharedL) fail(`${theme} slot ${id}: surface L/C ${sig} differs from ${sharedL}`);
    const fsig = [s.fg[0], s.fg[1]].join('/');
    sharedC ??= fsig;
    if (fsig !== sharedC) fail(`${theme} slot ${id}: fg L/C ${fsig} differs from ${sharedC}`);

    const tbg = contrast(t, bg), ft = contrast(f, t), fbg = contrast(f, bg), bt = contrast(b, t);
    tintContrasts.push(tbg);
    tintLabs.push(srgbToOklab(t));

    if (ft < GATES.textOnTint) fail(`${theme} slot ${id}: fg on tint ${ft.toFixed(2)}:1 < ${GATES.textOnTint}`);
    if (fbg < GATES.textOnSurface) fail(`${theme} slot ${id}: fg on surface ${fbg.toFixed(2)}:1 < ${GATES.textOnSurface}`);
    if (tbg < GATES.tintOnSurface) fail(`${theme} slot ${id}: tint on surface ${tbg.toFixed(2)}:1 < ${GATES.tintOnSurface}`);
    if (bt < GATES.borderOnTint) fail(`${theme} slot ${id}: border on tint ${bt.toFixed(2)}:1 < ${GATES.borderOnTint}`);

    console.log(
      `  ${id.padStart(4)} ${String(hue).padStart(3)}  ${rgbToHex(t)}   ${rgbToHex(f)}   ${rgbToHex(b)}  ` +
        `${tbg.toFixed(2).padStart(5)}${ok(tbg, GATES.tintOnSurface)}${ft.toFixed(2).padStart(6)}${ok(ft, GATES.textOnTint)}` +
        `${fbg.toFixed(2).padStart(6)}${ok(fbg, GATES.textOnSurface)}${bt.toFixed(2).padStart(6)}${ok(bt, GATES.borderOnTint)}  ${gam ? 'ok' : 'OUT'}`
    );
  }

  const spread = Math.max(...tintContrasts) - Math.min(...tintContrasts);
  if (spread > GATES.paritySpread)
    fail(`${theme}: tint contrast spread ${spread.toFixed(3)} > ${GATES.paritySpread} — slots do not read as peers`);

  let minD = Infinity;
  for (let i = 0; i < tintLabs.length; i++) {
    const a = tintLabs[i], b = tintLabs[(i + 1) % tintLabs.length];
    minD = Math.min(minD, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  if (minD < GATES.minDeltaOklab)
    fail(`${theme}: adjacent tints only ΔOKLab ${minD.toFixed(4)} apart, gate ${GATES.minDeltaOklab}`);

  console.log(
    `  parity: contrast spread ${spread.toFixed(3)} (gate ≤${GATES.paritySpread})` +
      `   adjacent ΔOKLab ${minD.toFixed(4)} (gate ≥${GATES.minDeltaOklab})\n`
  );
}

/* status */
for (const theme of ['light', 'dark']) {
  const s = status[theme];
  const bgHex = base[theme].surface;
  const bg = hexToRgb(bgHex);
  console.log(`status.css — ${theme} (on ${bgHex})`);
  console.log('  name     hue  surface   fg        border    s/bg  fg/s  fg/bg b/s   louder  gamut');

  const tintContrasts = [];
  let sharedReg = null;

  for (const name of STATUS_NAMES) {
    const t = s[name];
    if (!t || !t.surface || !t.fg || !t.border) { fail(`${theme}: --${name}-* incomplete`); continue; }
    const [srf, f, b] = [t.surface, t.fg, t.border].map(([L, C, H]) => oklchToSrgb(L, C, H));
    const hue = t.surface[2];
    const gam = [srf, f, b].every(inGamut);
    if (!gam) fail(`${theme} --${name}: outside sRGB — clipping breaks lightness parity`);

    for (const [role, v] of Object.entries(t))
      if (v[1] > GATES.chromaCeiling)
        fail(`${theme} --${name}-${role}: chroma ${v[1]} exceeds ceiling ${GATES.chromaCeiling}`);

    // THE GATE THAT KEEPS STATUS DISTINGUISHABLE FROM A CATEGORY.
    // Status shares categorical hues deliberately; chroma is what separates
    // them. If a status role ever stops out-chroma-ing its categorical
    // counterpart, an error state starts reading as an ordinary category.
    const catSlot = cat[theme]['1'];
    let louder = true;
    for (const role of ['surface', 'fg', 'border']) {
      if (!(t[role][1] > catSlot[role][1])) {
        louder = false;
        fail(
          `${theme} --${name}-${role}: chroma ${t[role][1]} is not above the categorical ` +
            `${role} chroma ${catSlot[role][1]} — status would not read as louder than a category`
        );
      }
    }

    // One register for all three: same L and C, differing only in hue.
    const reg = ['surface', 'fg', 'border'].map((r) => `${t[r][0]}/${t[r][1]}`).join(' ');
    sharedReg ??= reg;
    if (reg !== sharedReg) fail(`${theme} --${name}: register ${reg} differs from ${sharedReg}`);

    const sbg = contrast(srf, bg), fs = contrast(f, srf), fbg = contrast(f, bg), bs = contrast(b, srf);
    tintContrasts.push(sbg);

    if (fs < GATES.textOnTint) fail(`${theme} --${name}: fg on its surface ${fs.toFixed(2)}:1 < ${GATES.textOnTint}`);
    if (fbg < GATES.textOnSurface) fail(`${theme} --${name}: fg on page ${fbg.toFixed(2)}:1 < ${GATES.textOnSurface}`);
    if (sbg < GATES.tintOnSurface) fail(`${theme} --${name}: surface on page ${sbg.toFixed(2)}:1 < ${GATES.tintOnSurface}`);
    if (bs < GATES.borderOnTint) fail(`${theme} --${name}: border on surface ${bs.toFixed(2)}:1 < ${GATES.borderOnTint}`);

    console.log(
      `  ${name.padEnd(8)} ${String(hue).padStart(3)}  ${rgbToHex(srf)}   ${rgbToHex(f)}   ${rgbToHex(b)}  ` +
        `${sbg.toFixed(2).padStart(5)}${ok(sbg, GATES.tintOnSurface)}${fs.toFixed(2).padStart(6)}${ok(fs, GATES.textOnTint)}` +
        `${fbg.toFixed(2).padStart(6)}${ok(fbg, GATES.textOnSurface)}${bs.toFixed(2).padStart(6)}${ok(bs, GATES.borderOnTint)}` +
        `   ${louder ? 'yes' : ' NO'}    ${gam ? 'ok' : 'OUT'}`
    );
  }

  const spread = Math.max(...tintContrasts) - Math.min(...tintContrasts);
  if (spread > GATES.paritySpread)
    fail(`${theme}: status contrast spread ${spread.toFixed(3)} > ${GATES.paritySpread}`);
  console.log(`  parity: contrast spread ${spread.toFixed(3)} (gate ≤${GATES.paritySpread})\n`);
}

if (failures.length) {
  console.error(`FAILED — ${failures.length} gate violation(s):`);
  for (const f of failures) console.error(`  · ${f}`);
  process.exit(1);
}
console.log('All gates pass.');
