# Changelog — kwpledger-design

Newest first. Each version lists what it added, one line per item; the PR has
the detail. Format: [BACKLOG-FORMAT](BACKLOG-FORMAT.md).

Unlike the other repos, this one was tagged from its first release, so every
version below is real, not reconstructed. Dates are GitHub's release dates
(UTC). Each tag was cut by `.github/workflows/release.yml` on the merge that
bumped `package.json`.


## v0.18.0 — 2027-01-01

- [x] Two new semantic tokens, both themes: `--surface-sunken`, a surface recessed inside a card (progress tracks, chips, row hover), and `--accent-fg`, the text on an accent fill. Kevin decided on 2026-11-25 that they belong in the shared system; `meal-planner` had defined both locally, and PlankVoice hit the on-accent gap on 2026-10-22. Values and derivations are `meal-planner`'s, re-measured here. SPEC §3.1.
- [x] Two new palette values behind `--surface-sunken`: `--sand-100` `#e5e3dd` and `--navy-700` `#182b3c`.
- [x] `npm run verify` gates them: `--accent-fg` on the accent and its hover, text on the recessed surface, and the recess at least as visible against the card as the page is. `--accent-hover` joins the tokens that must exist. Each has a failure case in `npm test`.

A minor: tokens were added and no existing value moved, so a consumer that only bumps the pin sees no change. A consumer that defined either token locally should delete its copy, and one that hard-codes white on `--accent` should switch to `--accent-fg`, because white fails AA on the dark accent (2.23:1).

## v0.17.0 — 2026-12-10

- [x] SPEC §8.1 settles two points left open in v0.16.0. A subdomain's landing page or title screen is held to the site form of the color rule, with the app latitude starting inside it. Status is not exempt in apps and games: §5.7 applies in full.
- [x] The short statements of the rule in `AGENTS.md`, `README.md`, `PALETTE.md` and the Claude design system's README carry both points.

A minor, not a patch: a rule was clarified, though no token, font or gate moved. `npm run verify` reports identical values. Consumers bump the pin and have nothing to re-apply.

## v0.16.0 — 2026-12-09

- [x] SPEC §8 now says where the color rule is strict. Every color-coded axis carrying a text label is the rule on kwpledger.com and its page formats; web apps and games get more room (§8.1). Color may tell kinds apart (ring colors, one color per tile type); it may not alone carry a state or outcome, and the test is whether a reader who could not see the hue would still know what is happening (§8.2). §8.3 records that "carrying meaning" is loosely defined and Kevin expects to revise it.
- [x] The one-line statements of the rule in `AGENTS.md`, `README.md`, `PALETTE.md` and the Claude design system's README now carry the scope.

A minor, not a patch: a rule moved, though no token, font or gate did. `npm run verify` reports identical values. Consumers bump the pin and have nothing to re-apply.

## v0.15.0 — 2026-11-20

- [x] New consumer: the Swiss deck, a PowerPoint template in one typeface (Hanken Grotesk, Plex Mono labels) on a 12-column grid, with 18 layouts on one Slide Master. The band, a live slide number and the grid guides sit on the master. `office/swiss-deck/Swiss-Deck-Template.potx` is the built file, and `office/swiss-deck/` has its generator (its own `package.json`, so the root stays dependency-free). Colours are read from `tokens/base.css` at build time, and the theme slots are `office/theme-colors/kwp-design.xml`, unchanged. Spec: [swiss-deck-design-system.md](swiss-deck-design-system.md).

A minor, not a patch: the package ships a new consumer file, though no token, font, gate or rule moved. `npm run verify` reports identical values. Consumers bump the pin and have nothing to re-apply.

## v0.14.0 — 2026-11-13

- [x] An app's own screens are outside the header rule (Kevin, 2026-11-13). Sign-in and home screens carry no lockup; the mark lives on the app's About screen. SPEC §10.1 says so, and the header rule's §5 Base44 row now covers web pages only.
- [x] New consumer spec, [about-screen-design-system.md](about-screen-design-system.md): the About screen for the Base44 apps and their native iPhone apps. It sets the seven parts in fixed order (mark, name and version, a line about the app with the link to kwpledger.com, the app's own privacy note, `hello@kwpledger.com`, `©`, font licences), where About lives, what a privacy note covers, and how web and SwiftUI each build it.

A minor, not a patch: a rule moved, though no token, font or gate did. `npm run verify` reports identical values. Consumers bump the pin and have nothing to re-apply; an app follows the new spec when it builds its About screen.

## v0.13.0 — 2026-10-26

- [x] kwp Handwriting is the system's fourth face, with a new `--font-hand` token beside `--font-mono`. It is Kevin's own handwriting made into a font, for the very rare case where hand-drawn is the point, such as the arrows on the infographic format. Two static files, Regular 400 (~153KB) and Bold 700 (~77KB), `fonts/kwp-handwriting-regular.woff2` and `kwp-handwriting-bold.woff2`. Shipped unsubset on purpose, so the Regular's contextual alternates survive. Fetched only when text is set in `--font-hand`. Declared as `kwp Handwriting`, lowercase like the initials. Not an OFL font; the provenance note is in `OFL-NOTICE.txt`. Fallback stack: Segoe Print, Bradley Hand, `cursive`. Guidance and open items: [handwriting-font.md](handwriting-font.md).
- [x] The infographic spec names it as the one exception to "two families"; §5.5/§5.6 arrow geometry is unchanged, so whether arrows become glyphs or stay SVG paths is still open.

Nothing changes on a surface that never sets text in `--font-hand`. No color token changed: `npm run verify` reports identical values.

## v0.12.1 — 2026-10-25

- [x] Docs fix: the infographic generator prompt (`infographic-design-system.md` §8.4) now says "no italics anywhere" and names Lora 600 only, instead of "no italics in headings". It states the default and does not list what §3.4 allows; a graphic that wants an italic edits the prompt, uploads the italic file and adds the `@font-face` (§8.2, §8.3). The decision and its reasoning: [infographic-prompt-decision.md](infographic-prompt-decision.md). No token, font or gate changed: `npm run verify` reports identical values.

## v0.12.0 — 2026-10-24

- [x] IBM Plex Mono is the system's monospace face, with a new `--font-mono` token beside `--font-display` and `--font-body`. The face was Kevin's choice after trying the candidates (2026-10-22), and so was its shape: **Regular 400 only, no italic**, because no front-facing app, game or site needs a bold or italic monospace. Plex Mono is static, so that is one file, `fonts/ibm-plex-mono-latin.woff2` (14.7KB, latin subset, from `@fontsource/ibm-plex-mono` 5.3.0), with its licence added to `OFL-NOTICE.txt`. Fallback stack: `ui-monospace`, SF Mono, Menlo, Consolas, Liberation Mono, `monospace`. Prompted by PlankVoice, whose timers fell back to the system monospace.

**A consumer using a heavier mono weight should drop to 400 when it takes this**, or the browser fakes the weight from the Regular. Nothing changes on a surface that never sets text in `--font-mono`; the file is fetched only when one does. No color token changed: `npm run verify` reports identical values.

## v0.11.0 — 2026-10-16

- [x] Lora is now a variable font, 400–700, upright plus a new italic (`fonts/lora-latin-italic.woff2`), replacing the static SemiBold. "600 only" was never a design decision. The KWP-8 session self-hosted a static SemiBold in 2026-08 without recording why, and every later doc repeated what that file could do as if it were a rule. The YouTube lockups the pairing came from set the name in Lora 700. `--fw-display` stays 600 as the default heading weight, so this is a visual no-op until a heading opts into another weight. The roman file keeps its name, so consumer preloads still resolve. Kevin's call, 2026-10-16.
- [x] Italics, Kevin's call 2026-10-16: **discouraged in Lora titles, not forbidden** (an exception needs a reason), and **allowed in Hanken Grotesk subtitles and body text**. Both have real italic files now: `lora-latin-italic.woff2` and the new `hanken-grotesk-latin-italic.woff2` (variable 100–900, 35.6KB, same Hanken 3.013 as the upright). Neither is preloaded, so each costs nothing on a page that doesn't use it.
- [x] Office theme heading font is plain `Lora` instead of `Lora SemiBold`, with the static four installed so B and I map to real faces.
- [x] Ring colors assigned to all eight aspects (Kevin, 2026-10-09): teal default, olive builds, copper writing, dusty rose speaking, plum MPSAS, muted violet KPLS, slate blue fiction, ocean blue voice acting. `logo-usage.md` §4 is the register; 28 ring-only recolors added to `logos/` and listed in PROVENANCE. No token, font or vendored file changed. **No version bump for this** (Kevin, 2026-10-09): it records a decision, and the bump comes when the rings are first applied to something. Until then the new files sit on `main` and ship with the next release.

Size: the upright faces are ~73KB, up from ~56KB. The italics add ~41KB (Lora) and ~36KB (Hanken), each only on pages that use it. No color token changed: `npm run verify` reports identical values.

## v0.10.0 — 2026-09-29

- [x] The MPSAS handwritten wordmark vendored into `logos/`: eight `wordmark_*.svg` files (one, two and three lines, and `MPSAS`, each with an inverted register), checksummed in `logos/PROVENANCE.md`. PR #61.

**v0.9.0 is skipped, at Kevin's direction (2026-09-29).** v0.8.1 recorded v0.9.0 as reserved for the filled-out footer tag library. This release is numbered v0.10.0 instead of taking that slot. A later release can't be tagged lower than an earlier one, so the tag library will ship as a minor after v0.10.0.

No token or font changed, and the existing `logo_*.svg` files are byte-identical to v0.8.1.

## v0.8.1 — 2026-09-28

- [x] Infographic spec §2.3 and §2.4 corrected to measured figures. The old budget gave the footer 80px against the 161px the mark lockup measures, so its fixed 833px body never existed. The body now runs 751–880px depending on headline and subhead wrapping, and each module count states which internals fit. §5.2, §5.6 and Part 6 follow. PR #56.
- [x] `infographic-footer-tags.md`: a library of footer tags by surface and topic, replacing a single "what you help with" line, so a YouTube or Substack graphic is not stamped with the LinkedIn specialty line. §5.8 points to it. PR #56.

**The footer tag library shipped here early.** Kevin intended it for v0.9.0, as a minor change. It merged into this patch release through a misread approval. It ships as a three-tag seed. v0.9.0 is where it becomes the actual minor release, once it has been filled out.

A docs correction: no token, font or logo changed.

## v0.8.0 — 2026-09-24

- [x] `BACKLOG-FORMAT.md`, the backlog and changelog standard every kwpledger repo follows, moved here from `kwpledger-site` as the hub for cross-repo standards. The package ships `docs/`, so every consumer carries its pinned copy. PR #49.
- [x] Footer rule: an optional privacy link beneath the copyright (`header-footer-design-system.md` §6.3). PR #47.
- [x] This repo's backlog converted to that standard, and this changelog added, with every tagged version back to v0.1.0. PR #48.
- [x] `actions/checkout` v4 → v7 in `release.yml`, part of the sweep across all four repos (kwpledger-site KWP-21). PR #46.
- [x] The consumer checklist ran on a real release for the first time: v0.7.0 opened #45 with all nine roster entries. The three pinned consumers took v0.7.0 the same day (kwpledger-site#57, meal-planner#42, runbox-mcp#67), and each one's drift issue closed itself.

No token, font or logo changed: `tokens/`, `fonts/` and `logos/` are byte-identical to v0.7.0.

## v0.7.0 — 2026-09-23

- [x] Chrome rule §4.4, the theme toggle, released. It settled narrower than proposed. PR #44.
- [x] `smartalarm-pro` added to the consumer roster. PR #38.
- [x] The one release path that had never run, recorded. PR #40.
- [x] Social card spec names the platforms Kevin actually uses; in-vs-about Lane 2 states observation, not ownership. PRs #42, #43.
- [x] Docs: stop asserting why a repo is private; `AGENTS.md` trimmed from 1,832 to 1,532 words. PRs #39, #41.

## v0.6.1 — 2026-09-22

- [x] `logos/` exported from the package, so consumers import the marks by path. PR #37.
- [x] Office theme colours and fonts for Word, PowerPoint and Excel. PR #36.

## v0.6.0 — 2026-09-21

- [x] The light/dark toggle capability (Option A): each dark register authored under both the guarded media query and `:root[data-theme="dark"]`, gated for drift and set-parity. SPEC §9.1. PR #35.
- [x] The four-rule length convention adopted; `AGENTS.md` length hook in warn-only mode. PRs #33, #34.

## v0.5.1 — 2026-09-11

- [x] `AGENTS.md` stops carrying a tag count, and says why it doesn't. PR #32.

## v0.5.0 — 2026-09-11

- [x] The site-line gap closed: *authorized is not acting*. PR #31.

## v0.4.0 — 2026-09-10

- [x] KWP-16 §6: the footer's identity block moves right, on every surface. PR #30.
- [x] The site-line test defined, and the tag note stopped from going stale. PRs #28, #29.

## v0.3.1 — 2026-09-09

- [x] KWP-16: the shared header and footer rule. PR #26.
- [x] Gates check completeness, and `npm test` proves the gates reject broken tokens. PR #27.
- [x] The ring settled: the ringed mark is the default, teal the unassigned case; channel ring hexes corrected. PRs #24, #25.
- [x] LinkedIn banner format, the Claude Design card bundle, and illustration and infographic refinements. PRs #17–#23.

## v0.3.0 — 2026-08-30

- [x] The reworked vector marks folded into the design system; the glyph colour is fixed and only the ring varies. PRs #13, #16.
- [x] Signature marks moved into `logos/`; the footer spec revised around them. PR #5.
- [x] Infographic spec components and the first worked examples, including letter PDFs that print clean. PRs #6, #7, #10–#12, #14, #15.
- [x] Substack and repo ownership recorded; the 2013 date taken into custody. PRs #8, #9.

## v0.2.0 — 2026-08-15

- [x] The status layer: `--success`, `--warning`, `--danger`. PR #4.
- [x] Prose normalised to American spelling. PR #3.

## v0.1.0 — 2026-08-15

- [x] The system extracted from kwpledger.com: SPEC, ported tokens, the 8-slot categorical scale, the contrast verifier, and releases tagged from CI. PRs #1, #2.
