# Audit of the ADRs

Every ADR in `docs/decisions/` was read in full and checked against the code
that is in the tree today (`src/`, `tests/`, `tools/`, `dist/manifest.json`).

This is the result. Nothing was deleted: the README's rule is that an ADR is
never deleted, and a decision that is reversed is a new ADR. Where the records
and the code disagreed, the code was the better answer in every case, so the
records were corrected to match the code rather than the other way round.

**This audit has been carried out.** The findings below record what was wrong
and what was done about it.

> **Follow-up reconciliation (codebase + ADRs):** A second full pass checked
> both the code and every ADR for contradictions, broken mechanisms, and
> post-ADR-0052 drift. Codebase fixes were landed for HTTP cookie protocol
> handling (`cookie-bridge.ts`), scoped session DNR rule updates
> (`http-client.ts`), the `localhost` + broad-grant deadlock (`host-access.ts`),
> image magic-byte sniffing over non-image headers (`fetch-client.ts`),
> on-demand library cover display (`library:cover` in `background.ts` and
> `options/`), Firefox MV3 event-page download keep-alive (`background.ts`),
> lazy/auto-redacting `diagnostic()` (`diagnostics.ts`), post-DOMPurify XML
> control-character stripping (`sanitize.ts`), immutable Layer 1 neutral tokens
> (`tokens.css`), and tightened component-color ESLint enforcement
> (`eslint.config.mjs`). All 36 affected ADRs and `README.md` were updated to
> match the reconciled codebase.

## Summary

| Verdict                                                      | Count  | ADRs                                                                                          |
| ------------------------------------------------------------ | ------ | --------------------------------------------------------------------------------------------- |
| Accurate and in force                                        | 37     | 0001–0004, 0006 (settings half), 0007, 0008, 0010–0014, 0016, 0018–0028, 0030–0035, 0037–0049 |
| Accurate, but describes a part that was never built          | 3      | 0005, 0009, 0019                                                                              |
| Two records for one decision; cross-referenced               | 1 pair | 0015 ↔ 0017                                                                                  |
| Incomplete, and completed by a later ADR that did not say so | 1      | 0032 → 0036                                                                                   |
| Wrong number in the prose                                    | 2      | 0026, 0048                                                                                    |

The ADR series is in good health. It is not a pile of stale prose: 44 of the
49 records describe code that is in the tree, and most of the enforcement
mechanisms they promise (the ESLint colour rule, the token-contrast test, the
`mimetype` archive assertion, the payload rules, the fetch policy) are real
and are tested.

The problems were concentrated in three places, and they were all the same kind
of problem: **a decision was recorded before the work, and the work went
differently, and nothing updated the record.**

Two new records were written to resolve the two cases where a decision had
genuinely been reversed:

- **[ADR-0050](./ADR-0050-the-library-is-a-record-not-a-book.md)** — the library
  is a record, not a book.
- **[ADR-0051](./ADR-0051-the-pages-poll-the-worker.md)** — the pages poll the
  worker.

---

## 1. The library: ADR-0006 and ADR-0019 described a library that does not exist — **resolved**

**The contradiction.**

ADR-0006 §2 defined the library record as holding the book:

```ts
interface LibraryRecord {
    // …
    epub: Blob; // the book itself, as bytes
}
```

ADR-0019 said the same thing: _"A finished book is written into the library as
it is saved"_, _"The book's bytes go into IndexedDB"_, and rejected _"Keep the
bytes in `browser.storage.local`"_ because _"Base64 inflates by a third, the
per-item quota is 10 MB, and surviving it needs `unlimitedStorage`"_.

**What the code does.**

`src/core/storage/library-store.ts` defines `LibraryEntry` with **no `epub`
field**:

```ts
export interface LibraryEntry {
    id: string;
    title: string;
    author?: string;
    sourceUrl: string;
    chapterCount: number;
    size: number;
    addedAt: number;
    updatedAt: number;
    cover?: Uint8Array;
    coverMediaType?: string;
    chapterUrls: string[];
}
```

The library holds a **record** of a book — its metadata, its cover and its
chapter URLs — and never the book's bytes.

**Why this matters.** ADR-0006's headline claim is that _"`unlimitedStorage` is
no longer needed, because the library stores bytes, not base64."_ That is
still true, but for a different reason: the library stores no bytes at all.
The permission is genuinely gone from the manifest, so the outcome the ADR
wanted was reached; the stated mechanism is simply not the one that got us
there.

ADR-0034 already states the truth — _"Kintsugi's library has never held a
book, only the record of one"_ — and it is the **later** ADR. So ADR-0006 and
ADR-0019 are the two that have been overtaken.

**What was done.**

- [ADR-0050](./ADR-0050-the-library-is-a-record-not-a-book.md) was written. It
  records the arrangement that shipped, and it says so in the active voice: the
  library holds a record, the EPUB lives on the user's disk and only there, the
  cover is the one thing whose bytes are kept, and the grid draws a placeholder
  rather than the cover (§6 below).
- **ADR-0006** — status is now _Accepted — the library half is superseded by
  ADR-0050_, with a note saying which half survives. Its settings half — the
  typed store, the validated schema, the group-wise merge — is unaffected and
  remains in force.
- **ADR-0019** — status is now _Superseded by ADR-0050_. Both of its decisions
  about the book's bytes and the grid's covers are replaced. Its other
  decisions — metadata only across the message boundary, hard delete, no
  trash, no cloud sync — are all implemented and are carried forward by
  ADR-0050.

## 2. ADR-0032 and ADR-0036: the private-host rule was described one step out of date — **resolved**

ADR-0032 §"Decision" said:

> _"A **private** host … is fetched only when the user has granted the
> extension access to that host."_

ADR-0036 then **tightened** this: the grant must be one that _names the host_,
and the extension's own broad optional permission does not count. The code
implements ADR-0036, not ADR-0032:

```ts
// src/core/net/fetch-policy.ts
if (!isPrivateHost(parsed.hostname)) return parsed;
// A private host is fetched only when the user has given the extension
// access to it *by name*. …
```

So ADR-0032 is **not wrong** — it is **incomplete**, and the ADR that completed
it did not say that it completed it.

**What was done.** ADR-0032's decision section already cited ADR-0036 on the
per-host grant. **ADR-0036** now carries a note at the top saying that it
narrows ADR-0032's private-host rule, and spelling out what "granted access to
that host" means. ADR-0032's other decisions — absolute `http:`/`https:` only,
the check in the fetch layer, `mayFetchUrl` as the single function — are
implemented and in force, and ADR-0032 was not superseded.

## 3. ADR-0015 and ADR-0017 were two answers to one question — **resolved**

Both ADRs decided the same thing — how the `mimetype` entry is stored — and
they overlap almost completely:

|                                   | ADR-0015                                                                      | ADR-0017                                    |
| --------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------- |
| Decision                          | `compressionMethod: 0`, `dataDescriptor: false`                               | same, plus `useWebWorkers: false`           |
| Rejects `level: 0`                | yes                                                                           | yes                                         |
| Rejects `passThrough`             | yes                                                                           | yes                                         |
| Rejects adding `wasm-unsafe-eval` | yes                                                                           | yes                                         |
| Adds                              | the archiver is its own module, and the test that reads the central directory | the worker hang, and `useWebWorkers: false` |

ADR-0015 and ADR-0017 are both dated 2025-11-25, so they were written the same
day, and ADR-0017 reads as a **continuation** of ADR-0015 rather than a separate
decision. The code (`src/core/epub/archiver.ts`) implements both together:

```ts
configure({ useWebWorkers: false });
const options = stored
    ? { compressionMethod: 0, dataDescriptor: false, extendedTimestamp: false }
    : undefined;
```

Neither record is wrong, and neither is useless — ADR-0015 owns the archiver
module and the central-directory test, ADR-0017 owns the worker hang and
`useWebWorkers: false`. But a reader arriving at ADR-0017 had to work out for
themselves that most of its "alternatives considered" table was already
settled by ADR-0015.

**What was done.** Both stay **Accepted** — ADR-0015 came first and is the
earlier record, so marking the later one "superseded by" the earlier one would
be backwards.

- **ADR-0015** now says that the `mimetype` decision is its own, and that
  ADR-0017 adds only the worker's configuration.
- **ADR-0017** now says that the `mimetype` decision belongs to ADR-0015, and
  that it is the record of the worker configuration, which ADR-0015 does not
  cover.

## 4. ADR-0005: three mechanisms it promised were never built — **resolved**

ADR-0005 is the right decision — the download does live in the background
worker, and it does survive the tab closing. But three of its mechanisms are
absent:

**The port that keeps the worker alive.** ADR-0005 says:

> _"A port is held open. The page opens a `runtime.connect` port for the
> duration of the operation. An open port keeps the worker alive in both
> Firefox and Chrome."_

There is no `runtime.connect` and no `onConnect` anywhere in `src/`.

**The resumable download.** ADR-0005 says progress is checkpointed to
`sessionStorage` and that a re-opened workbench can offer _"Resume the
download of The Wandering Inn (42/318)"_. There is no checkpoint and no resume.
There **is** a `sessionStorageAdapter` in `src/core/browser-api.ts`, and it is
tested, but nothing writes a checkpoint through it.

**The toolbar badge.** ADR-0005 lists _"Progress can be surfaced in the toolbar
badge (`action.setBadgeText`)"_ as a positive consequence. There is no
`setBadgeText` call.

**What the code does instead.** The pages **poll** the worker. `src/ui/poll.ts`
is a whole module built around _"The popup and the workbench both follow a
download by asking the worker how it is going"_, with a careful account of the
two failure modes (transient failure vs. a job that no longer exists) and a
give-up rule after five consecutive failures.

Polling is a **reasonable** answer to the same problem — arguably a better one,
because it needs no port and it survives the worker being terminated. But it is
not the answer the ADR records, and the ADR is the only place a reader would
look to find out how the worker is kept alive.

**What was done.**

- [ADR-0051](./ADR-0051-the-pages-poll-the-worker.md) was written. It records
  the polling that shipped, the give-up rule, and the honest negative: a
  download does not survive the worker being terminated.
- **ADR-0005** is now _Accepted — the keep-alive and resume are superseded by
  ADR-0051_. Its central decision — the download lives in a background service
  worker, and the page is a client of it — is in force and unchanged, as are
  the ownership table and the message protocol.

The badge was listed as a _possibility_ rather than a decision, so it needed no
record of its own; ADR-0051 says plainly that there is no toolbar badge, so
ADR-0005 cannot be read as promising one.

## 5. ADR-0009: the test stack is not the one that was decided — **resolved**

ADR-0009 decides on **Vitest + Playwright + axe-core**, and says explicitly:

> _"**@axe-core/playwright** runs against every surface and asserts **zero
> critical or serious violations**. This makes WCAG 2.2 AA a *build-breaking*
> condition."_

What is in the tree:

- **Vitest** — yes, `vitest.config.ts`, ~55 unit test files. As decided.
- **Playwright** — only as a `devDependency` (`playwright-core`), used to
  _find_ a Firefox binary. It is not the driver.
- **axe-core** — **not a dependency at all.** `grep` for it in `src/`, `tools/`
  and `tests/` finds nothing but a comment in `src/ui/components/k-empty.ts`.

ADR-0013 replaced the Playwright and axe-core tier with Marionette and direct
DOM assertions, and it says so — but ADR-0009 was still marked **Accepted** and
its table still listed `npm run test:e2e` → _"Playwright"_.

The accessibility contract **is** enforced; just not by axe. `tests/unit/ui/`
holds `tokens-contrast.test.ts` (the WCAG ratio check from ADR-0003) and
`reduced-motion.test.ts`, and `tests/e2e/checks.mjs` asserts the extension's
own contract — accessible names, a visible focus ring, reduced motion — against
the DOM. That is the better test, and it is what ADR-0013 asked for.

**What was done.** **ADR-0009** is now _Accepted — the component and a11y tier
is superseded by ADR-0013_. The Vitest tier, the quality tooling and the
headless `npm test` are in force and unchanged. The tooling table's Playwright
row now names Marionette, and the paragraph about co-located tests now says
that the tests live in `tests/unit/` — a `src/`-adjacent test is orphaned by a
file move that the `tests/` tree survives, so the stated reason ("a refactor
cannot orphan a test") is better served by the layout that was actually
chosen.

## 6. ADR-0019: the grid draws a placeholder, not the cover — **resolved**

ADR-0019 said:

> _"The library is listed in the options page, as a grid of covers with their
> titles and their chapter counts."_

The grid is there, and it does show the title, the author and the chapter
count. But the "cover" it draws is a **generic book icon**, not the cover the
extension stored:

```ts
// src/ui/pages/options/view.ts
const cover = document.createElement("div");
cover.className = "options-library-cover";
cover.setAttribute("aria-hidden", "true");
cover.appendChild(createIcon("book", 28));
```

The cover bytes are stored in IndexedDB and are deliberately kept off the wire:

```ts
// src/core/background.ts
// The cover's bytes are not sent. The library's grid draws
// a placeholder cover, and a cover can be a hundred
```

So ADR-0019's _"the bytes are never copied across the message boundary to
draw a grid: a cover can be a hundred kilobytes"_ is **still the right
reason** — the reasoning holds — but the consequence drawn from it is not the
one that shipped. The code took the argument one step further than the ADR did
and kept the bytes off the wire _and_ off the screen.

**What was done.** ADR-0050 decides this: **the grid draws a placeholder, not
the cover.** The cover is stored; showing it would mean either a second request
per card or a batched one, and the reason the bytes are kept off the wire holds
just as well for the screen. ADR-0050 records the placeholder as the decision,
and its consequences say plainly that the cover is stored but not shown, and that
the shelf's cards are the same picture distinguished by their titles.

**No code was changed.** The behaviour in the tree is deliberate — the comment
in `background.ts` says so — and the audit's job was to record which behaviour
is intended, not to change it.

## 7. Wrong parser counts — **resolved**

ADR-0026 said _"Kintsugi supports 437 sites"_, and ADR-0048 said _"Checked
across all 465 legacy parser classes"_. The tree has **434** files in
`src/core/parsers/sites/`, and `AGENTS.md`, `README.md`, `CHANGELOG.md`
and the code comments all say 434.

The three numbers are three different counts of three different things — files
on disk, parser classes, and hosts — and the ADRs used them interchangeably.
This matters because ADR-0048's headline claim is a **count**: _"296 parsers
have their description and an information page again"_. A number in an ADR that
cannot be reproduced from the tree is a number nobody can check.

The counts actually available in the tree are:

| Count                          | Number | What it is                                           |
| ------------------------------ | ------ | ---------------------------------------------------- |
| Parser modules                 | 434    | files in `src/core/parsers/sites/`                   |
| Classes extending `Parser`     | 440    | the direct subclasses; the site parsers              |
| Exported classes in the folder | 483    | including base classes and helpers                   |
| Registered hosts               | 646    | unique host names passed to `parserFactory.register` |

**What was done.**

- **ADR-0026** now says 434, in both the context and the alternatives table.
- **ADR-0048** now says _"the migrated parser classes — 440 of them extend
  `Parser` directly"_, which is the figure its count of 296 and 49 was measured
  over. The consequential counts (296 and 49) are unchanged.

## 8. `AGENTS.md` — **updated in ADR-0052**

When all 434 parsers migrated to native TypeScript ([ADR-0052](./ADR-0052-native-typescript-parsers.md)),
`src/core/parsers/legacy/` and `src/core/parsers/compat/` were deleted. Every
site parser now lives in `src/core/parsers/sites/` and is imported from
`src/core/parsers/site-parsers.ts`. `AGENTS.md` was updated to describe the
unified tree.

## 9. Two smaller corrections — **no change needed**

**ADR-0026's `Relates to` names ADR-0028.** An earlier reading concluded it did
not. It does:

```
- **Relates to:** [ADR-0002](ADR-0002-parser-contract.md), [ADR-0022](ADR-0022-settings-enforcement.md), [ADR-0028](ADR-0028-dead-and-mis-mapped-settings.md)
```

**ADR-0027's range control.** Implemented, in
`src/ui/pages/workbench/state.ts` (`parseChapterRange`, `ChapterRange`) and
`view.ts` (the range dialog, its error and its count). Verified. No action.

---

## What is confirmed accurate and in force

These were checked against the code and need nothing:

| ADR                          | Verified against                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 0001 rewrite                 | `src/` tree, `tools/build.mjs`, `tsconfig.json`                                                                    |
| 0002 parser contract         | `src/core/parsers/parser.ts`, `parser-contract.test.ts` (compat shim retired by ADR-0052)                          |
| 0003 design system           | `src/ui/styles/tokens.css`, the `no-raw-colors-in-components` ESLint rule, `tests/unit/ui/tokens-contrast.test.ts` |
| 0004 fetch layer             | `src/core/net/fetch-client.ts` — one retry policy, `AbortSignal`, cookie cleanup                                   |
| 0006 storage (settings half) | `src/core/storage/settings-store.ts` — settings in `storage.local`, validated, one definition of the defaults      |
| 0007 permissions             | `dist/manifest.json` — exactly the six permissions, no `host_permissions`, the two optional patterns               |
| 0008 EPUB pipeline           | `src/core/epub/document.ts`, `writer.ts`, `packer.ts` — a real document model, no regex on XML                     |
| 0010 i18n                    | `tools/locales/`, `src/_locales/`, `tests/unit/locales.test.ts` — five complete locales, catalogue test            |
| 0011 site selectors          | `src/core/parsers/heuristic-scanner.ts`, `storage/site-selectors.ts`, the `site-selectors:*` messages              |
| 0012 lazy zip                | `src/core/parsers/sites/DarkNovelsParser.ts` — dynamic `import("@zip.js/zip.js")` (ADR-0052)                       |
| 0013 Marionette              | `tools/marionette.mjs`, `tools/e2e-harness.mjs` — a hand-written client, no axe, no Playwright driver              |
| 0014 dark theme ramp         | `src/ui/styles/tokens.css` — the dark block reverses `--gray-0`…`--gray-900`                                       |
| 0016 package images          | `src/core/util/image-references.ts` — stable hashed names under `OEBPS/images/`                                    |
| 0018 message boundary        | `src/core/message/bus.ts` — `PAYLOAD_RULES`, `isValidPayload`, `UserFacingErrorError`                              |
| 0020 first run               | `src/ui/pages/onboarding/`, the seen-flag in the settings                                                          |
| 0021 settings writes         | `src/core/storage/settings-store.ts` — the `#queue` chain, failures do not wedge it                                |
| 0022 settings enforcement    | `src/core/storage/settings-store.ts` — `DEFAULT_SETTINGS`, group-wise merge, validation on write                   |
| 0023 URL redaction           | `src/core/util/diagnostics.ts` — `safeUrlForLog`, `<unparsable url>`                                               |
| 0024 media types             | `src/core/net/media-types.ts` — one place answers "what is a page" and "what is an image"                          |
| 0025 XML chapters            | `src/core/epub/xhtml.ts` — a tree-walking serialiser, not `XMLSerializer`                                          |
| 0026 legacy preferences      | `src/core/parsers/preferences.ts` (`toParserPreferences`), the two renames kept in step (ADR-0052)                 |
| 0027 chapter range           | `src/ui/pages/workbench/` — the range dialog, its validation and its count                                         |
| 0028 dead settings           | the `privacy` group is gone; `behaviour.emptyPageIsError` is the rename                                            |
| 0029 diagnostics             | `src/core/util/diagnostics.ts` — one logger, off by default, `no-console` elsewhere                                |
| 0030 host access             | `src/core/host-access.ts` — no host permissions, one site at a time                                                |
| 0031 EPUB conformance        | `tests/unit/epub-spec.test.ts`, `tools/build-sample-epub.mjs`, `tools/dump-zip.mjs`                                |
| 0033 live page               | `src/core/live-page.ts` — the live DOM is read first, the fetch is the fallback                                    |
| 0034 library import          | `src/core/storage/library-import.ts` — the legacy export shape, read directly                                      |
| 0035 bounded imports         | `src/core/storage/import-limits.ts` — the four limits, the recorded-not-thrown refusal                             |
| 0036 granted by name         | `src/core/net/fetch-policy.ts` — the private-host rule asks the by-name question                                   |
| 0037 bytes decide            | `src/core/epub/image-format.ts` — the signatures, the server's type as tie-breaker                                 |
| 0038 XML characters          | `src/core/util/xml-characters.ts` — removed in the sanitiser and in the serialiser                                 |
| 0039 image base              | the document's own base URI, with the requested URL as the fallback                                                |
| 0040 selectors               | the lookup is keyed by the document's host, the story's host as the fallback                                       |
| 0041 empty chapter           | the check runs after the content is cleaned; an image-only chapter still counts                                    |
| 0042 cover                   | `og:image` first, the first content image as the fallback                                                          |
| 0043 blocked database        | `src/core/storage/library-store.ts` — `onblocked` reports, the request waits                                       |
| 0044 namespace               | the XHTML namespace is the only one dropped                                                                        |
| 0045 redirects               | `src/core/net/dnr-rules.ts` — `installPrivateNetworkRules`, and the final URL is checked                           |
| 0046 cover page              | `text/cover.xhtml` first in the spine, the byline removed                                                          |
| 0047 defaults                | `DEFAULT_SETTINGS` — `skipFailedChapters` off, `addInfoPage` on, `maxChapters` 10,000                              |
| 0048 parser method           | the two optional methods are `declare`d, not fields                                                                |
| 0049 upstream fixes          | the four fixes are in, the two that were changed on the way across are changed                                     |

---

## What was changed

Every one of these is an edit to a document. **No code was changed**, because
where the ADRs and the code disagreed, the code was the better answer in every
case checked.

| File                                             | Change                                                                                       |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `ADR-0050-the-library-is-a-record-not-a-book.md` | **New.** The library holds a record, not a book.                                             |
| `ADR-0051-the-pages-poll-the-worker.md`          | **New.** The pages poll the worker.                                                          |
| `ADR-0005-background-worker.md`                  | Status narrowed; a note saying what survives and what does not.                              |
| `ADR-0006-storage.md`                            | Status narrowed to the library half; a note saying the settings half stands.                 |
| `ADR-0009-testing.md`                            | Status narrowed to the a11y tier; the tooling table and the test-layout paragraph corrected. |
| `ADR-0015-epub-container.md`                     | A note that the `mimetype` decision is this ADR's.                                           |
| `ADR-0017-zip-without-a-worker.md`               | A note that the `mimetype` decision belongs to ADR-0015.                                     |
| `ADR-0019-library-shelf.md`                      | Status: superseded by ADR-0050; a note listing what is carried forward.                      |
| `ADR-0026-legacy-preferences-bridge.md`          | The parser count corrected to 434.                                                           |
| `ADR-0036-granted-by-name.md`                    | A note saying it narrows ADR-0032's private-host rule.                                       |
| `ADR-0048-a-parser-method-is-not-a-field.md`     | The class count corrected to the 440 direct subclasses.                                      |
| `README.md`                                      | The status table updated, and rows added for ADR-0050 and ADR-0051.                          |

## If a decision changes again

The pattern this audit used, and the one the README's lifecycle describes:

1. Write the new decision as a **new** ADR, numbered after the last one. Do
   not edit the old one into agreement.
2. Mark the old ADR **Superseded by ADR-NNNN** (or, if only part of it is
   replaced, keep it **Accepted** and say in the status line which part).
3. Add the reverse link on both sides, so a reader arriving at either end finds
   the other.
4. Update the status table in `README.md`.
5. Update this audit if the new decision contradicts anything it verified.
