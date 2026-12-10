# ADR-0052 — All site parsers live in native TypeScript, and the compat shim is removed

- **Status:** Accepted
- **Date:** 2026-12-10
- **Deciders:** The Kintsugi revamp
- **Relates to:** [ADR-0002](./ADR-0002-parser-contract.md), [ADR-0012](./ADR-0012-lazy-zip.md), [ADR-0026](./ADR-0026-legacy-preferences-bridge.md), [ADR-0048](./ADR-0048-a-parser-method-is-not-a-field.md), [ADR-0049](./ADR-0049-upstreams-site-fixes.md)

## Context

[ADR-0002](./ADR-0002-parser-contract.md) kept the 434 site parsers running during the rewrite by wrapping legacy JavaScript files in a compatibility layer (`src/core/parsers/compat/`) generated from the `legacy` branch by `tools/migrate-parsers.mjs`. The ADR recorded that the shim was transitional complexity and set its deletion once migration reached 100 % as an explicit exit criterion.

Commit `ad702a5b` completed that migration: all 434 site parsers were converted directly to strict TypeScript under `src/core/parsers/sites/`, the compat layer (`src/core/parsers/compat/`), `src/core/parsers/legacy/`, `src/core/parsers/legacy-parsers.ts`, and `tools/migrate-parsers.mjs` were deleted, and `LegacyParser` was merged into `Parser` (`src/core/parsers/parser.ts`).

Three details of that transition needed follow-up alignment:

1. **`DarkNovelsParser` and lazy `zip.js` ([ADR-0012](./ADR-0012-lazy-zip.md)).** When the compat `Proxy` facade (`compat/legacy-zip.ts`) was deleted, `DarkNovelsParser.ts` gained a static `import * as zip from "@zip.js/zip.js"`, which bundled `zip.js` eagerly into `background.js` on startup. Dynamically importing `@zip.js/zip.js` inside `DarkNovelsParser.getStringFromZip()` restores the ADR-0012 guarantee directly in TypeScript without a `Proxy` facade.
2. **Preferences bridge naming ([ADR-0026](./ADR-0026-legacy-preferences-bridge.md)).** The translation module moved from `src/core/parsers/compat/legacy-preferences.ts` (`toLegacyUserPreferences`) to `src/core/parsers/preferences.ts` (`toParserPreferences`), while keeping the exact `{ value }` preference box interface.
3. **Site fixes ([ADR-0048](./ADR-0048-a-parser-method-is-not-a-field.md), [ADR-0049](./ADR-0049-upstreams-site-fixes.md)).** Parsers are now edited directly in `src/core/parsers/sites/*.ts` rather than on `legacy` + codemod.

## Decision

We accept the native TypeScript parser tree as the permanent home of all site parsers and record the removal of the compat shim and codemod:

- **One home for all parsers.** Every site parser (all 434 migrated modules and any newly authored ones) lives in `src/core/parsers/sites/<SiteName>Parser.ts`, imported in order from `src/core/parsers/site-parsers.ts`.
- **No compat shim or codemod.** `src/core/parsers/compat/`, `src/core/parsers/legacy/`, and `tools/migrate-parsers.mjs` are deleted. `Parser` in `src/core/parsers/parser.ts` is the sole base class, `src/core/parsers/http-client.ts` is the parser HTTP facade, `src/core/parsers/preferences.ts` (`toParserPreferences`) is the preference bridge, and `src/core/parsers/runtime.ts` provides the inert runtime stubs (`ErrorLog`, `UIText`, etc.).
- **Lazy `@zip.js/zip.js` via direct dynamic import.** `DarkNovelsParser.ts` loads `@zip.js/zip.js` with `await import("@zip.js/zip.js")` inside `getStringFromZip()` instead of a top-level static import or `Proxy` facade.
- **Direct TypeScript edits.** Site fixes (including ports from upstream per ADR-0049) are applied directly to `src/core/parsers/sites/*.ts` and verified with `npm run typecheck`, `npm run lint`, and `tests/unit/tooling/parser-contract.test.ts`.

## Alternatives considered

| Option                                    | Why rejected                                                                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Keep the compat layer and codemod forever | Violated ADR-0002's exit criterion and prevented strict TypeScript checking across the 434 parsers.                            |
| Keep `Proxy`-based `legacy-zip.ts` facade | Unnecessary once `DarkNovelsParser.ts` is editable TypeScript; a direct `await import("@zip.js/zip.js")` is simpler and typed. |

## Consequences

### Positive

- Strict TypeScript (`noImplicitAny`, `noImplicitOverride`, `strictNullChecks`, `noUncheckedIndexedAccess`) checks all 434 site parsers at compile time.
- The compat directory, generated duplicate tree, and codemod maintenance burden are gone.
- `DarkNovelsParser` keeps `@zip.js/zip.js` out of the initial `background.js` startup graph via a standard dynamic import.

### Negative

- Upstream `dteviot/WebToEpub` patches are ported manually to TypeScript rather than re-run through a codemod; the `legacy` branch remains purely historical.

### Neutral

- The `Parser` contract (`getChapterUrls`, `findContent`, `extractTitleImpl`, `extractAuthor`, optional metadata/error hooks, and `isIncludeable`) from ADR-0002 remains in force unchanged.
