# ADR-0049 — Upstream's site fixes are taken across, and each one is checked

- **Status:** Historical — workflow superseded by [ADR-0052](./ADR-0052-native-typescript-parsers.md)
- **Date:** 2026-12-02
- **Deciders:** The Kintsugi revamp
- **Relates to:** [ADR-0002](./ADR-0002-parser-contract.md), [ADR-0008](./ADR-0008-epub-pipeline.md), [ADR-0052](./ADR-0052-native-typescript-parsers.md)

> **Note ([ADR-0052](./ADR-0052-native-typescript-parsers.md)):** This ADR records a one-off cherry-pick batch from the now-retired `legacy`-branch workflow. After all 434 parsers migrated to native TypeScript, upstream fixes are ported directly to `src/core/parsers/sites/*.ts`.

## Context

This repository is a fork of `dteviot/WebToEpub`. The rewrite's parsers live on
the `legacy` branch, which was branched from the upstream tree at `31cc8714`.
Upstream has moved on since then, and the fixes it has made are the ones its
users need.

The two trees are not the same program, so upstream's commits cannot simply be
merged. The rewrite replaced the runtime the parsers run on: the fetch layer,
the download pipeline, the image collector and the tab loader are all
different (ADR-0004, ADR-0008). A parser change that depends on one of the
replaced pieces does not port.

Three upstream branches carry parser work. `upstream/master` is one version
bump past the fork point and changes nothing else. `upstream/ExperimentalTabMode`
carries five parser changes. `upstream/web-app-cors-proxy` carries fifty-six,
but they belong to a web version of the extension that fetches through a CORS
proxy, which this extension is not.

## Decision

We take upstream's site fixes across, one commit at a time, and each one is
judged on whether the rewrite has what it needs.

Four changes are taken:

| Change                                          | Why it ports                                             |
| ----------------------------------------------- | -------------------------------------------------------- |
| Wuxiaworld.eu rebuilt its chapter list and text | It is DOM and URL work, and the rewrite's DOM is the DOM |
| Alicesw moved to a JSON chapter list            | Same                                                     |
| Wattpad asked not to be scraped                 | The rewrite has `disabled()` and `blockedSites`          |
| Pawchive posts carry a file                     | The file is added to the chapter's own document          |

Two changes are not taken:

| Change                             | Why it does not port                                                                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Lunarx moved to the new tab loader | The rewrite has no `ChapterTabLoader`. The rewrite reads the page the user is looking at (ADR-0033)      |
| Pawchive's own image collector     | The rewrite's download pipeline fetches the images itself, so a collector that fetches them is redundant |

Two changes are changed on the way across:

1. **Wattpad's `disabled()` moved.** Upstream put it on the error handler
   class. The rewrite calls `disabled()` on the _parser_, so on the error
   handler it would never be reached. It is on the parser, as the eight
   parsers that were already disabled in the baseline have it.
2. **Alicesw's locked chapters were the wrong way round.** Upstream wrote
   `isIncludeable: !chapter.is_unlocked`. The field `is_unlocked` already
   says the chapter can be read, so negating it marked every readable chapter
   unticked and every locked chapter ticked — the opposite of what was meant.
   The convention the other parsers follow is that `isIncludeable` answers
   "can this be read", so the field is used as it stands.

One change is added back:

- **Alicesw's `extractLanguage`.** Upstream's fix dropped it, so the books
  would have stopped saying they are in Chinese. The site is still Chinese,
  so the language is kept.

## Alternatives considered

| Option                                               | Why it was rejected                                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Merge upstream's branches into `main`                | `main` is a rewrite. The branches carry the baseline's runtime, which `main` does not have |
| Keep the fork point and take upstream's work by hand | That is this decision; the fork point only says where to start                             |
| Take the web-app-cors-proxy branch's parser fixes    | They belong to a proxy-based web extension. The rewrite fetches from the site directly     |
| Take upstream's Alicesw change as it stands          | It marks the chapters the wrong way round                                                  |
| Take every change and add the missing runtime pieces | A tab loader and a second image pipeline are new features, not a sync                      |

## Consequences

### Positive

- Wuxiaworld.eu and Alicesw work again: both sites changed shape after the
  fork, and both parsers failed on the new shape.
- Wattpad is no longer fetched, which is what the site asked for.
- A Pawchive post's own file — often the artwork — is in the chapter, and
  the images link to the full-size copy.

### Negative

- The rewrite's `legacy` branch now differs from upstream's `master` by
  three commits of its own. Merging upstream again needs the same
  judgement, each time.
- The `ChapterTabLoader` upstream's Lunarx parser wants would have to be
  written before that parser can move.

### Neutral

- A test checks each of the four fixes for its effect, so a later change
  that undoes one is caught.
- The upstream remote is fetched as `upstream`, so the two trees can be
  compared again at any time.
