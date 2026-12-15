/**
 * `<k-list>`.
 *
 * The chapter list.
 *
 * The list is **virtualised**: only the visible rows are in the DOM, so five
 * thousand chapters cost about thirty nodes rather than five thousand.
 *
 * The list is a **single tab stop**: the viewport is the only element in the
 * tab order, and the rows are focused programmatically as the user arrows
 * through them. A roving tabindex over the rows would lose the tab stop
 * entirely whenever the focused row fell outside the rendered window, which
 * is exactly what a virtualised list does all the time.
 */
import { KComponent, defineComponent, translate } from "./base";
import { createIcon, type IconName } from "./icons";

/** A chapter row's data. */
interface ListItemData {
    /** A stable identifier. */
    id: string;
    /** The row's text. */
    title: string;
    /** Whether the row is selected. */
    selected?: boolean;
    /** The row's state icon. */
    icon?: IconName;
    /** The row's state, which drives the row's colour. */
    state?: ListItemState;
    /** The row's secondary text, right-aligned. */
    meta?: string;
    /** Whether the row's checkbox is in the indeterminate state. */
    indeterminate?: boolean;
    /** The row's accessible name, when it differs from the title. */
    accessibleName?: string;
}

/** The list's visual states. */
type ListItemState = "idle" | "queued" | "fetching" | "loaded" | "downloaded" | "failed";

/** The state icons. Every state has a distinct shape. */
const STATE_ICONS: Record<ListItemState, IconName> = {
    idle: "empty-circle",
    queued: "half-circle",
    fetching: "spinner",
    loaded: "filled-circle",
    downloaded: "check-circle",
    failed: "alert-triangle",
};

/**
 * The state a state icon stands for.
 *
 * A page that sets only the icon still gets the right row colour, so the
 * state does not have to be threaded through twice.
 */
const ICON_STATES = new Map<IconName, ListItemState>(
    (Object.entries(STATE_ICONS) as [ListItemState, IconName][]).map(([state, icon]) => [
        icon,
        state,
    ]),
);

/**
 * The state labels, for the accessible name.
 *
 * The labels come from the locale files, which already have a key for every
 * state. The English text is only a fallback for the case where the message
 * is missing.
 *
 * The labels are looked up when they are needed rather than when the module is
 * loaded, because the i18n API is installed after the modules are imported.
 *
 * @param state The state to label.
 * @returns The label.
 */
export function stateLabel(state: ListItemState): string {
    switch (state) {
        case "queued":
            return translate("chapterStateQueued", "Queued");
        case "fetching":
            return translate("chapterStateFetching", "Fetching");
        case "loaded":
            return translate("chapterStateLoaded", "Loaded");
        case "downloaded":
            return translate("chapterStateDownloaded", "Downloaded");
        case "failed":
            return translate("chapterStateFailed", "Failed");
        case "idle":
        default:
            return translate("chapterStateNotStarted", "Not started");
    }
}

/**
 * The spacer's vertical margin, in pixels.
 *
 * The stylesheet gives the spacer a margin so the first and last row have
 * some breathing room. The virtualiser has to know how much, because the
 * margin is not part of the spacer's height — the scroll range is the rows'
 * height *plus* the margin on each side.
 *
 * The value must match `--space-2` in the design tokens.
 */
const SPACER_MARGIN = 4;

const LIST_STYLES = `
:host {
    position: relative;
    /*
     * The rows are absolutely positioned inside a spacer of a computed
     * height, so the host needs a size of its own — otherwise it collapses
     * and the rows spill out of the panel.
     *
     * The containment is deliberately "content" rather than "strict":
     * "strict" implies "size", which makes the element's size independent of
     * its contents and stops the flex algorithm from sizing it at all. The
     * list is a flex item that has to grow with the panel.
     */
    flex: 1 1 0;
    min-height: 240px;
    contain: content;
    /*
     * The host is a flex column, and the viewport is its only child. The
     * viewport has to fill the host and stop there: a viewport with no
     * height of its own grows to fit the rows, and a viewport that is as
     * tall as its contents cannot scroll at all — the scroll range is
     * zero, and the user cannot reach the chapters below the fold.
     */
    display: flex;
    flex-direction: column;
}

:host([hidden]) { display: none; }

.viewport {
    position: relative;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    border-radius: var(--radius-sm);
    /*
     * The viewport is the flex item that fills the host. It may not grow
     * past the host — that is the whole point of the list — and it may not
     * be pushed up by its contents either, so its minimum height is zero.
     */
    flex: 1 1 0;
    min-height: 0;
}

/* The viewport is the list's tab stop; the document's focus rule does not
   reach into the shadow root, so the ring is drawn here. */
.viewport:focus-visible {
    outline: 2px solid transparent;
    box-shadow: inset 0 0 0 var(--focus-ring-width) var(--focus-ring);
}

.spacer {
    position: relative;
    width: 100%;
    /*
     * The rows are absolutely positioned, so a margin on the spacer is the
     * only way to give the first and last row some breathing room. The
     * virtualiser adds the same offset to the spacer's height, so the scroll
     * range stays exact.
     */
    margin-block: var(--space-2);
}

.rows {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
}

.row {
    display: grid;
    grid-template-columns: 28px 34px 20px minmax(0, 1fr) auto 56px;
    align-items: center;
    gap: var(--space-2);
    height: var(--row-height);
    padding: 0 var(--space-3);
    border-bottom: 1px solid var(--border-subtle);
    cursor: pointer;
    user-select: none;
    transition: background-color var(--dur-instant) var(--ease-out);
}

.row:hover { background: var(--control-hover); }

.index {
    font-size: var(--text-2xs);
    color: var(--text-muted);
    text-align: right;
    font-variant-numeric: tabular-nums;
    padding-right: var(--space-1);
}

/*
 * The checkbox is drawn with borders and a background rather than with a
 * glyph, so the check mark is a pseudo-element. It inherits the current
 * text colour.
 */
.check {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    margin: 0 auto;
    border: 1.5px solid var(--border-strong);
    border-radius: var(--radius-xs);
    background: var(--surface-raised);
    color: var(--text-on-accent);
    transition: background-color var(--dur-instant) var(--ease-out),
                border-color var(--dur-instant) var(--ease-out);
}

.row[data-selected="true"] .check {
    border-color: var(--accent);
    background: var(--accent);
}

.check[data-indeterminate="true"]::after {
    content: "";
    width: 8px;
    height: 2px;
    border-radius: 1px;
    background: currentColor;
}

.row[data-selected="true"] .check:not([data-indeterminate="true"])::after {
    content: "";
    width: 4px;
    height: 8px;
    margin-top: -2px;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
}

.state {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
}

.row[data-state="loaded"] .state { color: var(--success); }
.row[data-state="downloaded"] .state { color: var(--success); }
.row[data-state="failed"] .state { color: var(--danger); }
.row[data-state="fetching"] .state { color: var(--accent); }

.state svg[data-spin="true"] {
    animation: k-spin 0.7s linear infinite;
}

@keyframes k-spin { to { transform: rotate(360deg); } }

.title {
    font-size: var(--text-xs);
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.row[data-selected="false"] .title {
    color: var(--text-secondary);
}

.edit-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border: none;
    border-radius: var(--radius-xs);
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
    opacity: 0;
    transition:
        opacity var(--dur-instant) var(--ease-out),
        background-color var(--dur-instant) var(--ease-out),
        color var(--dur-instant) var(--ease-out);
}

.row:hover .edit-btn,
.row:focus-within .edit-btn,
.edit-btn:focus-visible {
    opacity: 1;
}

.edit-btn:hover {
    background: var(--surface);
    color: var(--text);
}

.edit-btn:focus-visible {
    outline: 2px solid transparent;
    box-shadow: var(--ring);
}

.title-input {
    width: 100%;
    min-width: 0;
    height: calc(var(--row-height) - 8px);
    padding: 0 var(--space-2);
    border: 1px solid var(--accent);
    border-radius: var(--radius-xs);
    background: var(--surface-raised);
    color: var(--text);
    font-family: var(--font-sans);
    font-size: var(--text-xs);
    line-height: 1.2;
}

.title-input:focus-visible {
    outline: 2px solid transparent;
    box-shadow: var(--ring);
}

.meta {
    font-size: var(--text-2xs);
    color: var(--text-muted);
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.row:focus-visible {
    outline: 2px solid transparent;
    box-shadow: var(--ring);
    border-radius: var(--radius-xs);
}

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own "[data-reduce-motion="true"] *" rule cannot pierce the
 * shadow boundary, so the component mirrors the preference onto its host
 * and stops the spinner itself.
 */
:host([data-reduced-motion]) .state svg[data-spin="true"] { animation: none; }
:host([data-reduced-motion]) .row { transition: none; }

@media (prefers-reduced-motion: reduce) {
    .state svg[data-spin="true"] { animation: none; }
    .row { transition: none; }
}
`;

export class KList extends KComponent {
    static override styles = LIST_STYLES;
    static override observedAttributes = ["row-height", "overscan", "aria-label"];

    /** The items. */
    #items: ListItemData[] = [];
    /**
     * The items, indexed by their identifier.
     *
     * A book's chapter list can hold five thousand entries. Looking one up
     * with `Array.find` on every state change and every click is a linear
     * scan, and the download updates the state of every chapter as it goes
     * — five thousand scans of five thousand entries.
     */
    #byId = new Map<string, ListItemData>();
    /** The index of the focused row. */
    #focusIndex = 0;
    /** The id of the row currently being renamed inline. */
    #editingId: string | undefined;
    /** The index of the first visible row. */
    #startIndex = 0;
    /** The row height, in pixels. */
    #rowHeight = 32;
    /** How many rows to render above and below the viewport. */
    #overscan = 6;

    private viewport: HTMLDivElement | undefined;
    private rows: HTMLDivElement | undefined;
    private spacer: HTMLDivElement | undefined;

    protected override render(): void {
        if (!this.viewport) {
            this.root.replaceChildren();

            this.viewport = document.createElement("div");
            this.viewport.className = "viewport";
            // A list the user picks rows from is a listbox: each row then
            // says whether it is selected, which a plain list cannot.
            this.viewport.setAttribute("role", "listbox");
            this.viewport.setAttribute("aria-multiselectable", "true");
            // The viewport is the list's one and only tab stop. The rows are
            // focused programmatically as the user arrows through them, so
            // they are never in the tab order themselves — a roving
            // tabindex over a virtualised window would lose the tab stop
            // whenever the focused row was scrolled out of the window.
            this.viewport.tabIndex = 0;

            this.spacer = document.createElement("div");
            this.spacer.className = "spacer";
            // The spacer and the rows container are layout scaffolding, not
            // part of the list. Without this, a screen reader would find
            // `listitem` elements that are not children of the `list`, and
            // the list would own nothing.
            this.spacer.setAttribute("role", "presentation");

            this.rows = document.createElement("div");
            this.rows.className = "rows";
            this.rows.setAttribute("role", "presentation");

            this.spacer.appendChild(this.rows);
            this.viewport.appendChild(this.spacer);
            this.root.appendChild(this.viewport);

            this.viewport.addEventListener("scroll", this.#onScroll, { passive: true });
            this.viewport.addEventListener("keydown", this.#onKeyDown);
        }

        // The rows are drawn at the density's --row-height, so they are
        // placed at it too; an explicit attribute still wins.
        const attribute = this.getAttribute("row-height");
        const themed = Number.parseFloat(getComputedStyle(this).getPropertyValue("--row-height"));
        this.#rowHeight = attribute
            ? Number(attribute)
            : Number.isFinite(themed) && themed > 0
              ? themed
              : 32;
        this.#overscan = Number(this.getAttribute("overscan") ?? 6);

        // The label has to reach the element that carries `role="list"`, or
        // the list is unnamed and a screen reader announces a bare list with
        // no context.
        const label = this.getAttribute("aria-label");
        if (label) this.viewport.setAttribute("aria-label", label);
        else this.viewport.removeAttribute("aria-label");

        // The row height may have changed, which moves every row and changes
        // the scroll range. The rows are laid out again.
        if (this.rows) this.#renderRows();
    }

    /** Set the items and re-render. */
    setItems(items: ListItemData[]): void {
        // The list is re-set on every state change — a chapter's icon changes,
        // a row is ticked — and the scroll position is part of what the user
        // is looking at. Resetting it on every change yanked the list back to
        // the top as soon as the user ticked anything, which made the list
        // feel like it was fighting them.
        const continues = continuesRows(this.#items, items);

        this.#items = items;
        this.#byId = new Map(items.map((item) => [item.id, item]));
        this.#focusIndex = Math.min(this.#focusIndex, Math.max(0, items.length - 1));

        if (!continues) {
            // The list itself changed — a different book, or a filter that
            // shows different chapters. The scroll window is reset: the list
            // may have been scrolled a long way down — the user had read to
            // chapter four thousand — and the new list may be three chapters
            // long. Without the reset the virtualiser would look for rows
            // from index three thousand nine hundred and render nothing at
            // all: an empty list, with no error and no way for the user to
            // tell what had happened.
            this.#startIndex = 0;
            if (this.viewport) this.viewport.scrollTop = 0;
        }

        this.#renderRows();
    }

    /** Toggle an item's selection. */
    toggleSelection(id: string): void {
        const item = this.#byId.get(id);
        if (!item) return;
        item.selected = !item.selected;
        this.#renderRows();
        this.emit("k-select", { id, selected: item.selected });
    }

    /** The number of selected items. */
    get selectedCount(): number {
        return this.#items.filter((item) => item.selected).length;
    }

    /** Render the visible rows. */
    #renderRows(): void {
        if (!this.rows || !this.spacer || !this.viewport) return;

        const total = this.#items.length;
        // The start index is clamped to the list, so that a list which has
        // shrunk cannot leave the virtualiser looking for rows that are not
        // there.
        this.#startIndex = Math.min(this.#startIndex, Math.max(0, total - 1));

        // The spacer carries a margin, so the scroll range is the rows'
        // height *plus* the margin. The comment in the stylesheet says the
        // virtualiser adds the same offset; this is where it does it.
        this.spacer.style.height = `${total * this.#rowHeight + SPACER_MARGIN * 2}px`;

        const viewportHeight = this.viewport.clientHeight || 400;
        const visible = Math.ceil(viewportHeight / this.#rowHeight);
        const start = Math.max(0, this.#startIndex - this.#overscan);
        const end = Math.min(total, this.#startIndex + visible + this.#overscan);

        // The rows are rebuilt from scratch, which destroys the focused row.
        // The focus is put back afterwards, or it would fall to the document
        // and the list would lose its single tab stop.
        const focused = this.#focusedIndex();

        const fragment = document.createDocumentFragment();
        for (let index = start; index < end; index += 1) {
            fragment.appendChild(this.#createRow(this.#items[index] as ListItemData, index));
        }
        this.rows.replaceChildren(fragment);

        if (focused !== undefined) {
            const row = this.#rowAt(focused);
            if (row) row.focus({ preventScroll: true });
            else this.viewport.focus({ preventScroll: true });
        }
    }

    /**
     * The index of the row that holds the focus.
     *
     * The rows live in the shadow root, so the focused row is the shadow
     * root's `activeElement` — the document's `activeElement` is the host
     * element itself.
     *
     * @returns The index, or `undefined` when the focus is not on a row.
     */
    #focusedIndex(): number | undefined {
        if (!this.rows) return undefined;
        const active = this.root.activeElement;
        if (!(active instanceof HTMLElement)) return undefined;
        if (!this.rows.contains(active)) return undefined;
        const index = Number(active.dataset["index"]);
        return Number.isInteger(index) ? index : undefined;
    }

    /** Create one row. */
    #createRow(item: ListItemData, index: number): HTMLElement {
        const row = document.createElement("div");
        row.className = "row";
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", String(item.selected ?? false));
        // The list is virtualised, so the rows in the DOM are only a window
        // of the whole. `aria-setsize` and `aria-posinset` tell the screen
        // reader how big the list really is and where this row sits in it,
        // so "item 4 of 5,000" does not read as "item 4 of 20".
        row.setAttribute("aria-setsize", String(this.#items.length));
        row.setAttribute("aria-posinset", String(index + 1));
        row.dataset.selected = String(item.selected ?? false);
        row.dataset.state =
            item.state ?? (item.icon ? ICON_STATES.get(item.icon) : undefined) ?? "idle";
        row.dataset.index = String(index);
        row.style.position = "absolute";
        row.style.top = `${index * this.#rowHeight}px`;
        row.style.left = "0";
        row.style.right = "0";
        // The rows are not tab stops: the viewport is. They are still
        // focusable, so that the arrow keys can move the focus onto them.
        row.tabIndex = -1;

        const checkbox = document.createElement("span");
        checkbox.className = "check";
        checkbox.setAttribute("aria-hidden", "true");
        if (item.indeterminate) checkbox.dataset.indeterminate = "true";

        const rowIndex = document.createElement("span");
        rowIndex.className = "index";
        rowIndex.setAttribute("aria-hidden", "true");
        rowIndex.textContent = String(index + 1);

        const state = document.createElement("span");
        state.className = "state";
        state.setAttribute("aria-hidden", "true");
        if (item.icon) {
            const svg = createIcon(item.icon, 16);
            if (item.icon === "spinner") svg.dataset.spin = "true";
            state.appendChild(svg);
        }

        const editing = this.#editingId === item.id;
        let titleNode: HTMLElement;
        if (editing) {
            const input = document.createElement("input");
            input.type = "text";
            input.className = "title-input";
            input.value = item.title;
            input.setAttribute(
                "aria-label",
                translate("workbenchRenameChapter", "Edit chapter title"),
            );
            let finished = false;
            const finish = (commit: boolean): void => {
                if (finished) return;
                finished = true;
                this.#editingId = undefined;
                if (commit) {
                    const nextTitle = input.value.trim();
                    if (nextTitle && nextTitle !== item.title) {
                        item.title = nextTitle;
                        this.emit("k-rename", { id: item.id, title: nextTitle });
                    }
                }
                this.#renderRows();
                this.#focusRow(index);
            };
            input.addEventListener("click", (event) => event.stopPropagation());
            input.addEventListener("dblclick", (event) => event.stopPropagation());
            input.addEventListener("keydown", (event) => {
                event.stopPropagation();
                if (event.key === "Enter") {
                    event.preventDefault();
                    finish(true);
                } else if (event.key === "Escape") {
                    event.preventDefault();
                    finish(false);
                }
            });
            input.addEventListener("blur", () => finish(true));
            titleNode = input;
        } else {
            const title = document.createElement("span");
            title.className = "title";
            title.textContent = item.title;
            title.title = item.title;
            title.addEventListener("dblclick", (event) => {
                event.stopPropagation();
                this.#startEditing(index);
            });
            titleNode = title;
        }

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-btn";
        editButton.tabIndex = -1;
        editButton.setAttribute(
            "aria-label",
            translate("workbenchRenameChapter", "Edit chapter title"),
        );
        editButton.title = translate("workbenchRenameChapter", "Edit chapter title");
        editButton.appendChild(createIcon("edit", 13));
        editButton.hidden = editing;
        editButton.addEventListener("click", (event) => {
            event.stopPropagation();
            this.#startEditing(index);
        });

        const meta = document.createElement("span");
        meta.className = "meta";
        meta.textContent = item.meta ?? "";

        row.appendChild(checkbox);
        row.appendChild(rowIndex);
        row.appendChild(state);
        row.appendChild(titleNode);
        row.appendChild(editButton);
        row.appendChild(meta);

        row.setAttribute("aria-label", item.accessibleName ?? item.title);
        row.addEventListener("click", () => {
            if (this.#editingId === item.id) return;
            this.#focusIndex = index;
            this.toggleSelection(item.id);
            this.#clampFocusIndex();
        });
        row.addEventListener("focus", () => {
            this.#focusIndex = index;
            this.#clampFocusIndex();
        });

        return row;
    }

    /**
     * Keep the tracked focus index within the list.
     *
     * The rows are not in the tab order, so there is no roving tabindex to
     * update; the viewport is the list's one and only tab stop. The method
     * only keeps the tracked index in step with the list.
     */
    #clampFocusIndex(): void {
        this.#focusIndex = Math.min(this.#focusIndex, Math.max(0, this.#items.length - 1));
    }

    /** Begin inline editing on a row. */
    #startEditing(index: number): void {
        const item = this.#items[index];
        if (!item) return;
        this.#focusIndex = index;
        this.#editingId = item.id;
        this.#scrollToIndex(index);
        this.#renderRows();
        const input = this.#rowAt(index)?.querySelector<HTMLInputElement>(".title-input");
        if (input) {
            input.focus();
            input.select();
        }
    }

    /** Handle the keyboard. */
    #onKeyDown = (event: KeyboardEvent): void => {
        if (this.#editingId !== undefined) return;
        const last = this.#items.length - 1;
        if (last < 0) return;

        let next = this.#focusIndex;
        switch (event.key) {
            case "ArrowDown":
                next = Math.min(last, this.#focusIndex + 1);
                break;
            case "ArrowUp":
                next = Math.max(0, this.#focusIndex - 1);
                break;
            case "Home":
                next = 0;
                break;
            case "End":
                next = last;
                break;
            case " ":
                event.preventDefault();
                this.toggleSelection((this.#items[this.#focusIndex] as ListItemData).id);
                return;
            case "Enter":
                event.preventDefault();
                this.#startEditing(this.#focusIndex);
                return;
            default:
                return;
        }

        event.preventDefault();
        this.#focusIndex = next;
        this.#scrollToIndex(next);
        this.#renderRows();
        this.#focusRow(next);
    };

    /** Scroll so that an index is visible. */
    #scrollToIndex(index: number): void {
        if (!this.viewport) return;
        const top = index * this.#rowHeight;
        const bottom = top + this.#rowHeight;
        const viewTop = this.viewport.scrollTop;
        const viewBottom = viewTop + this.viewport.clientHeight;
        if (top < viewTop) this.viewport.scrollTop = top;
        else if (bottom > viewBottom) this.viewport.scrollTop = bottom - this.viewport.clientHeight;
    }

    /**
     * Move DOM focus to a row.
     *
     * The rows are a virtualised window, so the row for an index is not
     * necessarily in the DOM: the window is found by the index the row
     * carries, not by the row's position among its siblings. If the row is
     * outside the window, the window is moved to it first — otherwise the
     * focus would land on whatever row happened to be at that position, or on
     * nothing at all.
     */
    #focusRow(index: number): void {
        if (!this.rows || !this.viewport) return;

        let row = this.#rowAt(index);
        if (!row) {
            // The row is outside the rendered window. Scroll to it and
            // render the window around it.
            this.#scrollToIndex(index);
            this.#startIndex = index;
            this.#renderRows();
            row = this.#rowAt(index);
        }
        row?.focus({ preventScroll: true });
    }

    /** The rendered row for an index, if it is in the DOM. */
    #rowAt(index: number): HTMLElement | undefined {
        if (!this.rows) return undefined;
        return this.rows.querySelector<HTMLElement>(`[data-index="${index}"]`) ?? undefined;
    }

    /** Handle scrolling. */
    #onScroll = (): void => {
        if (!this.viewport) return;
        const start = Math.floor(this.viewport.scrollTop / this.#rowHeight);
        if (start !== this.#startIndex) {
            this.#startIndex = start;
            // The focused index follows the scroll. Without this, arrowing
            // down after scrolling with the mouse jumped back to wherever
            // the focus had last been — which could be far off screen.
            this.#focusIndex = start;
            this.#renderRows();
        }
    };
}

/**
 * Whether the new list continues the old one.
 *
 * A list that continues is the old list with the same rows in the same order,
 * with more rows added at the end at most. That is what happens when a
 * chapter's state changes, when a row is ticked, or when more chapters are
 * loaded — and in those cases the scroll position is part of what the user is
 * looking at, so it must not move.
 *
 * A list that does not continue is a *different* list: another book, or
 * another filter. There the scroll position means nothing, and it is reset.
 *
 * The comparison is by identifier and by position, so a list that has been
 * reordered or filtered counts as different even when it holds the same
 * rows.
 *
 * @param previous The items that were shown.
 * @param next The items that are about to be shown.
 * @returns True when the new list continues the old one.
 */
function continuesRows(previous: readonly ListItemData[], next: readonly ListItemData[]): boolean {
    if (next.length < previous.length) return false;
    for (let index = 0; index < previous.length; index += 1) {
        if (previous[index]?.id !== next[index]?.id) return false;
    }
    return true;
}

defineComponent("k-list", KList);

declare global {
    interface HTMLElementTagNameMap {
        "k-list": KList;
    }
}
