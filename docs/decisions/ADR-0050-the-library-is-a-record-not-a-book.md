# ADR-0050 — The library is a record, not a book

- **Status:** Accepted
- **Date:** 2026-12-02
- **Deciders:** The Kintsugi revamp
- **Relates to:** [ADR-0006](./ADR-0006-storage.md), [ADR-0019](./ADR-0019-library-shelf.md), [ADR-0034](./ADR-0034-library-import.md), [ADR-0043](./ADR-0043-a-blocked-database-is-a-wait.md)

## Context

[ADR-0006](./ADR-0006-storage.md) decided that the library would hold the
books themselves, in IndexedDB:

```ts
interface LibraryRecord {
    id: string;
    title: string;
    author: string;
    storyUrl: string;
    fileName: string;
    cover: Blob | null;
    epub: Blob; // the book itself, as bytes
    chapters: ChapterRef[];
    createdAt: number;
    updatedAt: number;
    newChapterCount: number;
}
```

[ADR-0019](./ADR-0019-library-shelf.md) said the same thing in prose — _"A
finished book is written into the library as it is saved"_, _"The book's bytes
go into IndexedDB"_ — and rejected keeping the bytes in `browser.storage.local`
because _"base64 inflates by a third, the per-item quota is 10 MB, and
surviving it needs `unlimitedStorage`"_.

The code does something else. `LibraryEntry` has no `epub` field:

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

The download manager writes exactly these fields and no book bytes. The EPUB
is built, written to disk by the browser's download machinery, and the bytes
are then discarded; what is kept is the record of what was made.

[ADR-0034](./ADR-0034-library-import.md) already described the arrangement
that shipped — _"Kintsugi's library has never held a book, only the record of
one"_ — but it did so as a side note about an import, while the two ADRs that
own the library still said the opposite.

There is a second, related detail about covers. ADR-0019 says the library is
_"listed in the options page, as a grid of covers"_. Keeping cover bytes off the
`library:list` response avoids shipping megabytes of binary data in a single
list call; instead, `library:list` returns metadata plus a `hasCover` boolean,
and the Options library grid loads each book's real cover on demand via
`library:cover`, falling back to a generic book icon when an entry has no
cover.

## Decision

We will keep the arrangement that shipped, and describe it accurately.

- **The library holds a record of a book, not the book.** An entry in IndexedDB
  carries the title, the author, the story's address, the chapter count, the
  size on disk, the two timestamps, the cover's bytes (`cover` /
  `coverMediaType`), and the chapter URLs. It never carries the EPUB bytes.
- **The EPUB lives on the user's disk, and only there.** The extension writes it
  through the browser's download machinery and does not keep a second copy.
- **Cover bytes are stored in IndexedDB and loaded on demand.** `library:list`
  omits cover bytes to keep list responses small and sets `hasCover` on each
  summary. The Options library grid uses `hasCover` to request and display each
  book's real cover via `library:cover`, falling back to a book icon when no
  cover is stored.
- **A re-download updates the entry; it does not add a second one.** A story
  is one book, however many times it is made, and the entry keeps its ID and
  its original date so that a re-download does not make an old book look new.
- **A book that was saved but not recorded is not a half-state.** The two are
  the same event: the file is written and the entry is saved, in that order,
  and a failure to record does not fail the download — the user has the file,
  which is what matters.

## Alternatives considered

| Option                                                              | Why it was rejected                                                                                                                                                                                             |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keep the book bytes in the library                                  | A second copy of every book the user has ever made, on the extension's disk, that the user cannot easily see or account for. It is exactly the retention nobody asked for.                                      |
| Send all cover bytes inline in `library:list`                       | A cover can be a hundred kilobytes; shipping every cover in one list response would bloat the message boundary and slow down initial rendering. Fetching covers on demand via `library:cover` avoids that cost. |
| Draw only a placeholder icon in the grid                            | The cover bytes are already stored in IndexedDB; loading them on demand via `library:cover` gives users the visual shelf they expect without bloating `library:list`.                                           |
| Drop the cover bytes too, and keep only the fact that there was one | The cover is what makes a shelf a shelf rather than a list of titles. It is small, it is fetched once, and keeping it costs a little disk while letting the grid display real covers.                           |
| Keep the bytes in `browser.storage.local`, as the baseline did      | Base64 inflates by a third, the per-item quota is 10 MB, and surviving it needs `unlimitedStorage` — a permission bought by an implementation choice.                                                           |
| Write the book to the library _and_ to disk                         | The user asked for a file on their disk. The extension making a second copy in a store the user did not choose is the problem ADR-0019 was written to avoid.                                                    |

## Consequences

### Positive

- The extension keeps no copy of the user's books. What it holds is a shelf:
  a record of what was made, where it came from, when, and its cover art.
- The disk cost of the library is bounded by metadata and cover thumbnails, not
  by multi-megabyte EPUB archives.
- `unlimitedStorage` is not needed, and never was — because the library stores
  records and cover images rather than full EPUB archives.
- `library:list` stays fast and lightweight while the Options library grid
  still renders each book's real cover on demand via `library:cover`.
- The shelf can be emptied completely. Deleting an entry removes everything
  the extension holds about that book, because what it holds is small and
  visible.

### Negative

- **The library cannot re-serve a book.** It cannot open, re-export, or
  "update the book" by rewriting the file it already made. The file is on the
  user's disk, and the extension only knows where it came from.
- A book that the user deleted from their disk leaves a stale entry. The
  entry records the size and the chapter count as they were, not as they are.
- Rendering a full shelf issues a `library:cover` request per entry with
  `hasCover: true`, trading a few local IPC calls for a small `library:list`
  payload.

### Neutral

- The import from the original extension brings across records, not books —
  which is what ADR-0034 already said, and which is now consistent with what
  the library holds.
- The extension's disk use is visible and small, and the options page can
  empty it entirely.

## What this supersedes

- **ADR-0006**, for the library half only. Its settings half — the typed
  store, the validated schema, the one definition of the defaults — is
  unaffected and remains in force. Its claim that _"`unlimitedStorage` is no
  longer needed, because the library stores bytes, not base64"_ is refined:
  the library stores metadata and cover bytes in IndexedDB, never EPUB bytes.
- **ADR-0019**, for the decision to store the book's EPUB bytes in IndexedDB.
  Everything else in it is unaffected and remains in force: the library is a
  shelf rather than a note, the worker answers `library:list` with metadata
  only (with covers loaded on demand via `library:cover`), removing a book
  deletes it with no trash, and there is no cloud sync.
