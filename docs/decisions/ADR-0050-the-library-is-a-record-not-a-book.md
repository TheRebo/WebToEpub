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

There is a second, smaller drift alongside this one. ADR-0019 says the library
is _"listed in the options page, as a grid of covers"_. The grid is there, and
it shows the title, the author and the chapter count — but the cover it draws
is a generic book icon:

```ts
const cover = document.createElement("div");
cover.className = "options-library-cover";
cover.setAttribute("aria-hidden", "true");
cover.appendChild(createIcon("book", 28));
```

The stored cover bytes are deliberately kept off the message boundary, and the
worker says why: _"The cover's bytes are not sent. The library's grid draws a
placeholder cover, and a cover can be a hundred kilobytes."_

## Decision

We will keep the arrangement that shipped, and describe it accurately.

- **The library holds a record of a book, not the book.** An entry carries the
  title, the author, the story's address, the chapter count, the size on disk,
  the two timestamps, the cover's bytes and the chapter URLs. It does not carry
  the EPUB.
- **The EPUB lives on the user's disk, and only there.** The extension writes it
  through the browser's download machinery and does not keep a second copy.
- **The cover is the one thing whose bytes are kept.** It is small compared to
  a book, and it is what makes a shelf readable at a glance. It is stored, and
  it is not sent to the options page.
- **The grid draws a placeholder, not the cover.** The entry reports whether it
  has a cover, and the grid uses that to decide what to draw. The cover is in
  the store; showing it would mean fetching it, and the shelf does not fetch.
- **A re-download updates the entry; it does not add a second one.** A story
  is one book, however many times it is made, and the entry keeps its ID and
  its original date so that a re-download does not make an old book look new.
- **A book that was saved but not recorded is not a half-state.** The two are
  the same event: the file is written and the entry is saved, in that order,
  and a failure to record does not fail the download — the user has the file,
  which is what matters.

## Alternatives considered

| Option                                                              | Why it was rejected                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keep the book bytes in the library                                  | A second copy of every book the user has ever made, on the extension's disk, that the user cannot easily see or account for. It is exactly the retention nobody asked for.                                                                                                          |
| Make the grid show the real cover                                   | The cover is in the store, and `library:list` already reports `hasCover`. But showing it means either fetching every cover to draw a grid, or a second request per card. The placeholder is cheaper, and the reason the bytes are kept off the wire in the first place still holds. |
| Drop the cover bytes too, and keep only the fact that there was one | The cover is what makes a shelf a shelf rather than a list of titles. It is small, it is fetched once, and it is already stored. Keeping it costs a little disk and buys the whole grid.                                                                                            |
| Keep the bytes in `browser.storage.local`, as the baseline did      | Base64 inflates by a third, the per-item quota is 10 MB, and surviving it needs `unlimitedStorage` — a permission bought by an implementation choice.                                                                                                                               |
| Write the book to the library _and_ to disk                         | The user asked for a file on their disk. The extension making a second copy in a store the user did not choose is the problem ADR-0019 was written to avoid.                                                                                                                        |

## Consequences

### Positive

- The extension keeps no copy of the user's books. What it holds is a shelf:
  a record of what was made, where it came from, and when.
- The disk cost of the library is bounded by the number of books, not by the
  size of the books. A hundred novels' records are kilobytes.
- `unlimitedStorage` is not needed, and never was — but the reason is now the
  truth: the library stores records, not bytes.
- The shelf can be emptied completely. Deleting an entry removes everything
  the extension holds about that book, because what it holds is small and
  visible.

### Negative

- **The library cannot re-serve a book.** It cannot open, re-export, or
  "update the book" by rewriting the file it already made. The file is on the
  user's disk, and the extension only knows where it came from.
- A book that the user deleted from their disk leaves a stale entry. The
  entry records the size and the chapter count as they were, not as they are.
- The cover is stored but not shown. The grid's cards are the same picture,
  distinguished by their titles.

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
  longer needed, because the library stores bytes, not base64"_ reaches the
  right outcome by the wrong route; the library stores no bytes at all.
- **ADR-0019**, for the two decisions it makes about the book's bytes and the
  grid's covers. Everything else in it is unaffected and remains in force:
  the library is a shelf rather than a note, the worker answers `library:list`
  with metadata only, removing a book deletes it with no trash, and there is
  no cloud sync.
