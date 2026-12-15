# ADR-0005 — Move the download into a background service worker

- **Status:** Accepted — the keep-alive and resume are superseded by [ADR-0051](./ADR-0051-the-pages-poll-the-worker.md)
- **Date:** 2025-11-23
- **Relates to:** [ADR-0004](ADR-0004-fetch-layer.md), [ADR-0051](./ADR-0051-the-pages-poll-the-worker.md)

> **Partly superseded.** The central decision of this record — the download
> lives in the background context, and the page is a client of it — is in
> force and unchanged, as is the ownership table. Three details differ from
> the original plan: Firefox MV3 uses a **background event page**
> (`background.scripts`, not `service_worker`), the message protocol is a
> typed request/response RPC (`src/core/message/bus.ts`) rather than
> worker-pushed events, and there is no `runtime.connect` port, no checkpoint,
> and no resume. Pages poll the background via `download:progress` /
> `download:list`, and active downloads keep the event page alive; a
> terminated background ends the job. See
> [ADR-0051](./ADR-0051-the-pages-poll-the-worker.md).

---

## Context

The baseline has **no background worker**. Every byte of work — fetching
chapters, downloading images, assembling the ZIP, writing to storage,
triggering the download — happens inside the extension _page_.

This single fact drives most of the baseline's UX problems:

1. **The popup cannot be the tool.** The browser destroys a popup when it
   loses focus. A 30-minute download would be killed the moment the user
   clicked away. So `main.isOpenInBrowserTab()` detects that the popup is a
   popup, opens the _same page_ in a new tab, and closes the popup
   (`main.js:389-402`). The user clicks the toolbar icon and sees the popup
   flash and vanish before a tab appears — and the whole UI then lives at
   `chrome-extension://…/popup.html?id=132`, an internal URL with a visible
   query string and no document title.

2. **Cancel is unsafe.** The page's `beforeunload` handler (`main.js:566-573`)
   fires a native browser confirm to give the user a chance to cancel closing
   the tab. This is the only thing preventing a lost download, and it is a
   crude substitute for a real background job.

3. **The UI can wedge.** `fetchContentAndPackEpub` sets
   `window.workInProgress = true` and disables the Pack button _before_
   `await parser.fetchContent()`, with no `try/finally` around it. Any throw
   leaves the flag set and the button disabled — and the `beforeunload`
   guard then refuses to let the user close the tab. The UI is effectively
   locked.

4. **Progress is invisible.** The work is in the page, so the page must be
   open and focused for the user to see the progress bar.

## Decision

We introduce a **Manifest V3 background event page** (`background.scripts` in
Firefox MV3, rather than `service_worker`) that owns the download pipeline,
and make the page a pure client of it.

### Ownership

| Concern                        | Owner                                           |
| ------------------------------ | ----------------------------------------------- |
| Fetching chapters              | **Background event page**                       |
| Downloading images             | **Background event page**                       |
| Assembling the EPUB            | **Background event page**                       |
| Saving the file                | **Background event page**                       |
| Persisting to the library      | **Background event page**                       |
| Rendering UI, editing metadata | Page                                            |
| Progress reporting             | Page polls background via `runtime.sendMessage` |

### Long-running work and MV3's background lifetime

MV3 background contexts (event pages in Firefox) are suspended after ~30 s of
inactivity. The original design proposed a `runtime.connect` keep-alive port
and `sessionStorage` checkpoints for resume. In practice, neither was built:
pages poll the background for progress (`download:progress` / `download:list`)
and active download fetches/activity keep the event page alive; a terminated
background ends the job. See
[ADR-0051](./ADR-0051-the-pages-poll-the-worker.md).

### Protocol

The background and extension pages communicate over a **typed request/response
RPC** (`src/core/message/bus.ts`) over `browser.runtime.sendMessage`, rather
than push events:

```ts
// Representative subset of RequestMap in src/core/message/bus.ts
interface RequestMap {
    "page:analyze":      { request: { url: string; dom?: string }; response: PageAnalysis };
    "chapters:list":     { request: { url: string; dom?: string }; response: ChapterListResult };
    "download:start":    { request: { url: string; title: string; chapters: ... }; response: { jobId: string } };
    "download:cancel":   { request: { jobId: string }; response: { cancelled: boolean } };
    "download:progress": { request: { jobId: string }; response: DownloadProgress };
    "download:list":     { request: Record<string, never>; response: { jobs: DownloadProgress[] } };
    // plus library:*, settings:*, permissions:*, etc.
}
```

Every message is keyed by a literal `type` and validated at the boundary by
hand-written type guards. There is no `any` on the message path.

### The workbench is a tab, and stays one

With the work in the worker, the page no longer needs to survive the
operation. The workbench remains a tab (it is a big, multi-column workspace
that a 320×600 popup cannot host), but:

- closing the tab **does not abort** the download,
- the toolbar popup shows live progress and a Cancel button,
- re-opening the workbench re-attaches to a running operation and shows its
  progress.

This is the concrete fix for the original's "the popup flashes and closes"
behaviour: the popup now stays a popup, and the workbench opens in a tab
**directly** from the action, with no intermediate flash.

## Alternatives considered

| Alternative                                                       | Why rejected                                                                                                                                                                                                            |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Keep everything in the page**                                   | This is the baseline. It is the root cause of the popup/tab dance, the unsafe cancel, and the wedge bug.                                                                                                                |
| **Use an MV2 background page**                                    | Firefox still supports MV2, but MV2 is deprecated, Chrome has removed it, and MV3's service worker is the direction. MV2 also gives a long-lived background page, which is exactly what we are trying not to depend on. |
| **Use `offscreen` documents for the ZIP assembly**                | `offscreen` exists for DOM-dependent work. ZIP assembly does not need a DOM — `zip.js` runs fine in a worker. Unnecessary complexity.                                                                                   |
| **Keep the popup as the whole UI and make it survive focus loss** | A popup is capped at roughly 800×600 in Firefox and cannot be resized by the user. The chapter list of a 3 000-chapter novel and the options surface both need more room.                                               |
| **Do not checkpoint; require the tab to stay open**               | Simpler, but a browser crash loses a 30-minute download. Checkpointing is a few lines given the chapter list is already in memory.                                                                                      |

## Consequences

**Positive**

- The download survives the tab being closed or the popup being dismissed.
- Cancel is real and safe — no `beforeunload` confirm needed.
- The popup can be a small launcher that shows progress, which is what a
  popup is good at.
- Progress can be surfaced in the toolbar badge (`action.setBadgeText`).
- The UI can no longer wedge, because the work is not in the page's call
  stack.

**Negative**

- The background event page has a **30-second idle-termination budget** in
  MV3, which is kept alive by active download work and polling
  ([ADR-0051](./ADR-0051-the-pages-poll-the-worker.md)).
- The cross-context message protocol is a new surface that must be typed,
  validated, and tested. It is a real cost — but it is also the same cost
  the baseline paid with `runtime.sendMessage` for the DOM, except that
  ours is typed and validated.
- Firefox MV3 uses `background.scripts` (an event page) rather than
  `service_worker`, so the manifest declares `background.scripts` and
  `strict_min_version` accordingly.

**Neutral**

- The extension remains Firefox-first, as the brief requires.
