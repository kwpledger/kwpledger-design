# These things need to be done in kwpledger-design v1.0 #

Current release: **v0.18.0** (2027-01-01). Format: [BACKLOG-FORMAT](BACKLOG-FORMAT.md).

**This repo's addition to the format: open decisions only.** [SPEC.md](SPEC.md)
is the contract and [AGENTS.md](../AGENTS.md) the working agreement; this file
holds only what is not yet settled. An item earns a place by being a decision
someone has to make, not an idea someone had. SPEC §11 already says which
changes need a conversation with Kevin; this is where a specific one waits for
it. The version in the title is a milestone, not a claim about the next
number: Kevin owns `x.` and `x.y` here (AGENTS.md, "Who may move which digit").

**TickTick mirrors this file** (Kevin, 2026-11-22): he reads the board there
more easily than in GitHub. An open decision gets a task under the
"kwpledger/kwpledger-design Backlog" super task in TickTick's *Coding, Apps, and
Games* list, never top-level, and the task is completed when the decision is
made. Do both in the same session when the TickTick connector is reachable.
When it is not, say so in the hand-off so Kevin can do it, and never report a
task as updated that was not. TickTick is a view; this file wins any
disagreement.

No ID scheme yet; if the file grows past a handful of items, add one then.
Released work is in [CHANGELOG.md](CHANGELOG.md).


## To Do (consumers) ##

- [ ] **1.** Consumers take v0.18.0. `meal-planner` drops its local `--surface-sunken` and `--accent-fg` blocks from `src/index.css`; the names and values are the same, so its `@theme` bridge and its components do not change. `plankvoice` maps the template's `--primary-foreground` onto `--accent-fg`, and can point its local `--surface-tint` at `--surface-sunken` (a slightly different value, so look at it). `kwpledger-site` sets two on-accent labels (the theme toggle's selected option and the `.entry__jump` link) from `--surface` because this token did not exist; it can use `--accent-fg`. `smartalarm-pro` is on the same template as `plankvoice`, so check its `--primary-foreground` too.

**Completed Items**

- [x] Told the convention-only consumers what moved. The Office theme-fonts file was re-applied on Kevin's machine: the heading font is plain Lora, with the static four installed so bold and italic map to real faces. The PALETTE.md wording needed no edit: the Base44 section and type table have named SemiBold 600 as the default since v0.11.0, the pasteable prompt states only the default as the infographic prompt decision requires, and the Substack settings never mention weight. 2026-12-01.
- [x] The remaining pinned consumers took v0.15.0 (meal-planner#77, runbox-mcp#120), which carries the v0.11.0 font changes and v0.12.0's `ibm-plex-mono-latin.woff2` with it. Recorded in kwpledger-site's KWP-47. 2026-11-22.
- [x] `smartalarm-pro` took the package at v0.13.0 (smartalarm-pro#4) and moved from hands-on to pinned in CONSUMERS.md. The second Base44 consumer, set up like `plankvoice`. 2026-11-04.
- [x] `kwpledger-site` took v0.11.0 (kwpledger-site#110): pin moved, both italic files copied into `public/fonts/`. No visible change: the built CSS differs only in its `@font-face` blocks, and screenshots of all 13 pages differ only in anti-aliasing on Lora letter edges. 2026-10-16.
- [x] Hands-on boxes on #45 (v0.7.0) and #51 (v0.8.0) ticked as acknowledged, nothing to re-apply, and both issues closed. Kevin's call. 2026-09-24.
- [x] The three pinned consumers took v0.8.0 (kwpledger-site#59, meal-planner#43, runbox-mcp#68) and now carry `BACKLOG-FORMAT.md` in `node_modules`; their format links point here. 2026-09-24.


## To Do (tokens) ##

(none)

**Completed Items**

- [x] IBM Plex Mono added as `--font-mono`, Regular 400 only, no italic, one static file. Kevin chose the face and its shape on 2026-10-22 and the minor bump on 2026-10-24. Released as v0.12.0. Consumers using heavier mono weights (PlankVoice's timers ask for semibold and bold) drop to 400 when they take it. For the record: Hanken Grotesk has no `tnum` feature, but its default digits already share one width (560 units), so a Hanken timer would not jitter either; Plex Mono is a style choice, not a fix. 2026-10-24.


## To Do (tooling) ##

(none)

**Completed Items**

(none)


## To Do (specs) ##

(none)

**Completed Items**

(none)


## To Do (polish — lower priority, non-blocking) ##

- [ ] **1.** Decide whether to host the `design-system/` cards at a subdomain (for example `design.kwpledger.com`) with one index page, so "can I see your design system?" has a URL. No due date; Kevin is leaning yes, "better to have and not need" (2026-12-16). For: kwpledger.com shows the system only in practice, and only part of it, since it deliberately does not import `categorical.css` or `status.css` (SPEC §9) and shows none of the fixed-canvas formats. Against: one more thing to keep running. The cost is smaller than it looks. The foundation cards import the live token files, and no card names a version, so a bump changes nothing in them if the subdomain deploys from `main`. Serving from a domain root also lets `fonts.css`'s absolute `/fonts/` paths resolve, which they cannot when the cards are opened from a folder. Hosting is a view of the tokens, not a new source of truth, and not a Figma copy.

**Completed Items**

(none)
