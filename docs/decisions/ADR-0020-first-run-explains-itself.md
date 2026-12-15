# ADR-0020 — The first run explains itself

- **Status:** Accepted
- **Date:** 2025-11-26
- **Deciders:** The Kintsugi revamp
- **Relates to:** [ADR-0003](./ADR-0003-design-system.md), [ADR-0007](./ADR-0007-permissions.md)

## Context

The extension has one job that a newcomer cannot guess: it needs the address
of a page that holds a chapter list, and it needs permission to read that
site before it can do anything at all.

Both facts are invisible until they are needed. A user who installs the
extension and clicks the toolbar button on a page has no context for what the
extension expects, and when they grant access to a site, they see a permission
prompt with no prior explanation of why it is needed or what happens next.

The original had neither. Its popup was a wall of checkboxes, and its first
action was to fetch a URL the extension had no permission to fetch.

## Decision

We will make the first run part of the product, not an afterthought.

- The popup inspects the **active tab** (it has no URL input field) and shows
  whether the current page can be packed.
- When the user has not completed onboarding yet, the popup renders a welcome
  state with a button to open the onboarding page rather than auto-opening it.
  The onboarding is a short three-step flow — welcome, supported sites, and
  appearance preferences (theme, accent, density, and motion) — so the user
  sets up the extension before packing their first story.
- The onboarding is shown **once**. A flag in the settings (`onboardingComplete`)
  records that it has been completed. (The Options page does not include a
  separate button to reopen onboarding.)
- Nothing in the onboarding asks for a permission. The permission is asked
  for later, at the moment the user acts on a site, and it is asked for from a
  real click — never from the background worker.
  See [ADR-0030](./ADR-0030-host-access-one-site-at-a-time.md).

## Alternatives considered

| Option                            | Why it was rejected                                                                                                               |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| No onboarding; show the workbench | The workbench cannot say what it wants. The user is asked for a URL before they know what a URL means to this extension.          |
| A modal that greets the user      | A modal interrupts; a page can be read, re-read and linked to.                                                                    |
| Show the onboarding every time    | A greeting that repeats is noise. The user has been told once, and the flag remembers.                                            |
| Ask for `<all_urls>` up front     | The broadest permission, asked for before the user has any idea what they are getting. See [ADR-0007](./ADR-0007-permissions.md). |
| A slideshow of every feature      | A tour is a way of hiding the product. Three focused steps cover what a newcomer needs and stop.                                  |

## Consequences

### Positive

- A newcomer reaches a working first book without reading any documentation.
- The extension asks for nothing before it has been used, which is what makes
  the later permission request feel proportionate.
- The onboarding is a real page, so it can be translated and styled with the
  design system.

### Negative

- The first run adds an extra welcome step before the user packs a book. It is
  short, so the cost is small — but it is a cost.
- The onboarding has to be maintained as the product's setup flow and
  appearance options evolve.

### Neutral

- The "have I seen this" flag lives in the settings, alongside the other
  preferences, and is exported with them.
