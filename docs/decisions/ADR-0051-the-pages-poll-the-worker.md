# ADR-0051 — The pages poll the worker, and the worker keeps itself alive

- **Status:** Accepted
- **Date:** 2026-12-02
- **Deciders:** The Kintsugi revamp
- **Relates to:** [ADR-0005](./ADR-0005-background-worker.md), [ADR-0018](./ADR-0018-message-boundary.md)

## Context

[ADR-0005](./ADR-0005-background-worker.md) decided that the download would
live in a background service worker, and the decision was right: the work
survives the tab closing, the popup can be a small launcher, and the UI can no
longer wedge. The background worker exists, the download runs in it, and the
pages are clients of it.

But ADR-0005 also named three mechanisms for keeping that worker alive and
recoverable, and none of them is in the tree.

**The port.** ADR-0005:

> _"A port is held open. The page opens a `runtime.connect` port for the
> duration of the operation. An open port keeps the worker alive in both
> Firefox and Chrome."_

There is no `runtime.connect` and no `onConnect` anywhere in `src/`.

**The checkpoint and the resume.** ADR-0005:

> _"If the worker is nonetheless terminated (browser restart, extension
> reload), the operation is **resumable**: progress is checkpointed to
> `sessionStorage` after each chapter, so a re-opened workbench can offer
> 'Resume the download of *The Wandering Inn* (42/318)'."_

Nothing is checkpointed. The download manager's jobs live in an ordinary
in-memory `Map` in the worker:

```ts
#jobs = new Map<string, Job>();
```

A terminated worker loses every job it held, running or finished. There is no
resume, and there is no way to resume: the state a resume would need is the
state the worker was holding.

There _is_ a `sessionStorageAdapter` in `src/core/browser-api.ts`, and it is
tested — but nothing writes a checkpoint through it. It is an adapter that is
ready for a use that has not arrived.

**The badge.** ADR-0005 listed, as a positive consequence, that _"Progress can
be surfaced in the toolbar badge (`action.setBadgeText`)"_. There is no
`setBadgeText` call. This one was listed as a possibility rather than as a
decision, so it needs no record of its own — but it should not be read as a
promise.

## What the code does instead

The pages **poll**. The worker answers `download:progress` for a job ID, and
both the popup and the workbench ask it repeatedly.

`src/ui/poll.ts` is a module built around this, and it is careful about the
two ways a poll can fail:

- **The worker is busy or asleep, and the request fails.** This is transient:
  the job's state is durable _for as long as the worker is_, so the right
  thing to do is to try again.
- **The job is gone.** The worker has been restarted, or the job has been
  pruned. The request fails with "No such job", and it will fail the same way
  for ever.

The second is the one that turns a harmless poll into a busy loop: the page
asks every 500 milliseconds for a job that no longer exists, for as long as
the page is open, and nothing tells the user why the progress bar has stopped
moving. So `pollUntilDone` gives up after a run of failures, and says so.

## Decision

We will keep polling, and we will drop the port, the checkpoint and the resume.

- **The pages poll the worker.** There is no `runtime.connect` port and no
  open connection to keep the worker alive.
- **The worker is kept alive by its own activity.** It is an MV3 event page
  with a pending request whenever it is asked for progress, and the download's
  own fetches keep it busy. A worker that is genuinely idle is allowed to
  stop, because the state it holds is in memory and the work it holds is
  over.
- **A terminated worker ends the job, and the page says so.** The download is
  not resumable. A poll that keeps failing is reported to the user as a
  failure, not as a stalled progress bar.
- **There is no checkpoint.** `sessionStorage` is not used for this.
- **There is no toolbar badge.** Progress is shown in the popup and in the
  workbench.

## Alternatives considered

| Option                                             | Why it was rejected                                                                                                                                                                                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hold a `runtime.connect` port open                 | It works, but it couples the page's lifetime to the worker's, and the poll already has to be there for the case where the worker _has_ stopped. The port would not have prevented that case.                                                                  |
| Checkpoint to `sessionStorage` and resume          | The work is a resume of a download already half done, and the checkpoint would have to hold the story's identity, the chapter list and the position within it. The list is in the page; the position is in the worker. It is a real feature, not a small one. |
| Keep the download in the page, as the baseline did | This is the baseline. It is the root cause of the popup/tab dance, the unsafe cancel, and the wedge bug. Rejected in ADR-0005, and nothing has changed that.                                                                                                  |
| Have the worker push progress to the page          | The worker would have to hold a list of pages to push to, and each page would need a channel to receive on. The poll is one request in the other direction and needs no registry of listeners.                                                                |
| Show a badge on the toolbar icon                   | It is a nicety, and it needs the worker to survive between updates, which is exactly what is not guaranteed. The popup already shows the progress.                                                                                                            |
| Let the poll run for ever                          | A poll that never gives up is a busy loop against a job that no longer exists. The give-up rule is what makes the poll safe to leave running.                                                                                                                 |

## Consequences

### Positive

- One mechanism instead of two. The poll is the only thing the pages do to
  follow a download, and it is the only thing that can fail.
- The failure is honest. A worker that stopped takes the download with it, and
  the user is told rather than left watching a bar that will not move.
- The poll has a documented failure model, with a give-up rule and a reason.
- No port to leak. A page that is closed mid-download leaves nothing behind.

### Negative

- **A download does not survive the worker being terminated.** A browser
  restart, an extension reload, or a long idle period can end a download in
  progress. The work already done is lost; the book is not saved.
- **Progress is reported at the poll's interval,** not at the moment it
  happens. A page that polls every 500 ms shows progress up to half a second
  stale.
- The worker's lifetime is now a thing the user can affect by leaving the
  browser alone, which ADR-0005 explicitly wanted to design out.

### Neutral

- The messages are unchanged. `download:progress` and `download:list` are
  ordinary request/response messages across the bus, and they are validated
  like every other message (ADR-0018).
- The session storage adapter stays. It is a general-purpose adapter with a
  test; a future feature may want it.

## What this supersedes

- **ADR-0005**, for the keep-alive mechanism and the resume. Its central
  decision — the download lives in a background service worker, and the page
  is a client of it — is unaffected and remains in force, as do the
  ownership table, the message protocol, and the decision that the workbench
  remains a tab.
