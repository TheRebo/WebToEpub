/**
 * The workbench's view.
 *
 * The view is what the user sees, so two things matter here: that it does not
 * throw away what the user typed, and that every control it builds can be
 * reached and understood.
 */
import { describe, expect, it } from "vitest";
import {
    buildWorkbench,
    deriveFilename,
    renderWorkbench,
    type WorkbenchElements,
} from "../../../src/ui/pages/workbench/view";
import type { WorkbenchState } from "../../../src/ui/pages/workbench/state";

/** A state with nothing in it. */
function emptyState(): WorkbenchState {
    return {
        story: {
            title: "",
            author: "",
            language: "en",
            coverUrl: "",
            description: "",
            sourceUrl: "",
            parserName: "",
            fileName: "untitled.epub",
            fileNameEdited: false,
        },
        chapters: [],
        loadingChapters: false,
        filter: { query: "", useRegex: false, include: [], exclude: [] },
        sort: "listed",
        usedDefaultParser: false,
        accessOrigin: undefined,
        progress: undefined,
        error: undefined,
    };
}

/** Build the workbench into a fresh root. */
function build(): { elements: WorkbenchElements; root: HTMLElement; state: WorkbenchState } {
    const root = document.createElement("div");
    document.body.appendChild(root);
    return { elements: buildWorkbench(root), root, state: emptyState() };
}

describe("the workbench's file name field", () => {
    it("shows the name the state holds", () => {
        const { elements } = build();
        const state = emptyState();
        state.story.fileName = "My Own Name.epub";

        renderWorkbench(elements, state, [], 0);

        expect(elements.filenameField.value).toBe("My Own Name.epub");
    });

    it("does not overwrite the name when the title changes", () => {
        // The field used to be filled in from the title on every render, so a
        // name the user had typed was thrown away by the next progress report.
        const { elements } = build();
        const state = emptyState();
        state.story.fileName = "My Own Name.epub";

        renderWorkbench(elements, state, [], 0);
        state.story.title = "A Different Story";
        renderWorkbench(elements, state, [], 0);

        expect(elements.filenameField.value).toBe("My Own Name.epub");
    });
});

describe("deriveFilename", () => {
    it("uses the title", () => {
        expect(deriveFilename("A Story")).toBe("A Story.epub");
    });

    it("uses the template", () => {
        expect(deriveFilename("A Story", "A Writer", "{title} by {author}")).toBe(
            "A Story by A Writer.epub",
        );
    });

    it("makes the name safe", () => {
        expect(deriveFilename("A/B")).toBe("A-B.epub");
    });

    it("falls back to a name for a book with no title", () => {
        expect(deriveFilename("")).toBe("untitled.epub");
    });
});

describe("the workbench's select-all checkbox", () => {
    it("is ticked when every chapter that can be chosen is chosen", () => {
        // A locked chapter is never ticked by the bulk actions, so counting it
        // in the total leaves the checkbox half-ticked even when every
        // chapter the user can choose has been chosen — and the next click on
        // it then clears the selection instead of making it.
        const { elements } = build();
        const state = emptyState();
        state.chapters = [
            { sourceUrl: "a", title: "A", selected: true, isIncludeable: true, state: "idle" },
            { sourceUrl: "b", title: "B", selected: true, isIncludeable: true, state: "idle" },
            {
                sourceUrl: "c",
                title: "C",
                selected: false,
                isIncludeable: false,
                state: "idle",
            },
        ];

        renderWorkbench(elements, state, [0, 1, 2], 2);

        expect(elements.selectAll.checked).toBe(true);
        expect(elements.selectAll.indeterminate).toBe(false);
    });

    it("is half-ticked when only some of the chapters that can be chosen are", () => {
        const { elements } = build();
        const state = emptyState();
        state.chapters = [
            { sourceUrl: "a", title: "A", selected: true, isIncludeable: true, state: "idle" },
            { sourceUrl: "b", title: "B", selected: false, isIncludeable: true, state: "idle" },
        ];

        renderWorkbench(elements, state, [0, 1], 1);

        expect(elements.selectAll.checked).toBe(false);
        expect(elements.selectAll.indeterminate).toBe(true);
    });
});

describe("the workbench's cover preview", () => {
    it("keeps the picture that is already on screen", () => {
        // The preview is drawn again on every render, and a render happens on
        // every change of any kind — a keystroke, a tick of the progress. A
        // picture that is torn down and fetched anew flickers.
        const { elements } = build();
        const state = emptyState();
        state.story.coverUrl = "https://example.com/cover.png";

        renderWorkbench(elements, state, [], 0);
        const first = elements.coverPreview.querySelector("img");
        expect(first).not.toBeNull();

        renderWorkbench(elements, state, [], 0);
        expect(elements.coverPreview.querySelector("img")).toBe(first);
    });

    it("shows the placeholder when there is no cover", () => {
        const { elements } = build();
        const state = emptyState();

        renderWorkbench(elements, state, [], 0);

        expect(elements.coverPreview.querySelector("img")).toBeNull();
        expect(elements.coverPreview.children.length).toBeGreaterThan(0);
    });
});

describe("the workbench's controls", () => {
    it("gives the filter's fields a label", () => {
        // The filter's fields were built with a helper that returns both the
        // input and its label, and only the input was kept — so the label was
        // thrown away and the field had no name at all.
        const { elements } = build();

        for (const input of [
            elements.filterSearch,
            elements.filterInclude,
            elements.filterExclude,
        ]) {
            const label = document.querySelector(`label[for="${input.id}"]`);
            expect(label).not.toBeNull();
            expect(label?.textContent?.trim()).not.toBe("");
        }
    });

    it("gives the story's fields a label", () => {
        const { elements } = build();

        for (const input of [elements.titleField, elements.authorField, elements.filenameField]) {
            const label = document.querySelector(`label[for="${input.id}"]`);
            expect(label).not.toBeNull();
        }
    });

    it("gives the selector dialog's fields a label and a hint", () => {
        const { elements } = build();

        for (const input of [
            elements.selectorContent,
            elements.selectorTitle,
            elements.selectorRemove,
        ]) {
            const label = document.querySelector(`label[for="${input.id}"]`);
            expect(label).not.toBeNull();
            const hint = document.getElementById(input.getAttribute("aria-describedby") ?? "");
            expect(hint?.textContent?.trim()).not.toBe("");
        }
    });

    it("gives the select-all checkbox a name", () => {
        const { elements } = build();
        expect(elements.selectAll.getAttribute("aria-label")).toBeTruthy();
    });

    it("gives the range's fields a label", () => {
        // The range dialog was added without labels at first: the helper's
        // wrapper — which holds the `<label for>` — was thrown away, so the
        // two number fields announced themselves as "edit text".
        const { elements } = build();

        for (const input of [elements.rangeFrom, elements.rangeTo]) {
            const label = document.querySelector(`label[for="${input.id}"]`);
            expect(label).not.toBeNull();
            expect(label?.textContent?.trim()).not.toBe("");
        }
    });

    it("puts the range fields in the document, so they can be found", () => {
        const { elements, root } = build();
        expect(root.contains(elements.rangeFrom)).toBe(true);
        expect(root.contains(elements.rangeTo)).toBe(true);
    });

    it("names the option switches, whose labels are drawn outside them", () => {
        // The switches in the options panel draw their label beside themselves
        // rather than inside, so the control itself reached a screen reader
        // with no name at all.
        const { root } = build();

        const switches = root.querySelectorAll("k-switch");
        expect(switches.length).toBeGreaterThan(0);

        for (const toggle of switches) {
            const name = toggle.getAttribute("aria-label");
            const visible = toggle.getAttribute("label");
            expect(name ?? visible, "a switch has no name").toBeTruthy();
        }
    });

    it("offers the three orders for the chapter list", () => {
        const { elements } = build();

        expect(elements.sortSelect.getAttribute("aria-label")).toBeTruthy();
        const values = Array.from(elements.sortSelect.options).map((option) => option.value);
        expect(values).toEqual(["listed", "number", "title"]);
    });

    it("shows the order that is in force", () => {
        const { elements, state } = build();

        expect(elements.sortSelect.value).toBe("listed");

        // The control says which order is in force, so it is kept in step
        // with the state rather than left showing whatever was last picked.
        state.sort = "number";
        renderWorkbench(elements, state, [0, 1, 2], 0);
        expect(elements.sortSelect.value).toBe("number");
    });

    it("provides a skip link targeting the chapters panel", () => {
        const { root } = build();
        const skip = root.querySelector<HTMLAnchorElement>(".k-skip-link");
        expect(skip).not.toBeNull();
        expect(skip?.getAttribute("href")).toBe("#chapters-panel");
        expect(root.querySelector("#chapters-panel")).not.toBeNull();
    });

    it("updates the cover summary badge when a cover is set or removed", () => {
        const { elements, state } = build();

        renderWorkbench(elements, state, [], 0);
        expect(elements.coverBadge.textContent).toBe("workbenchCoverNone");

        state.story.coverUrl = "https://example.com/cover.jpg";
        renderWorkbench(elements, state, [], 0);
        expect(elements.coverBadge.textContent).toBe("workbenchCoverSet");
        const img = elements.coverPreview.querySelector("img");
        expect(img?.width).toBe(84);
        expect(img?.height).toBe(120);
    });

    it("marks the filter button active when any filter is applied", () => {
        const { elements, state } = build();

        renderWorkbench(elements, state, [], 0);
        expect(elements.filterButton.getAttribute("variant")).toBe("secondary");
        expect(elements.filterButton.getAttribute("aria-pressed")).toBe("false");

        state.filter = { query: "arc", useRegex: false, include: [], exclude: [] };
        renderWorkbench(elements, state, [], 0);
        expect(elements.filterButton.getAttribute("variant")).toBe("subtle");
        expect(elements.filterButton.getAttribute("aria-pressed")).toBe("true");
    });

    it("builds the keyboard shortcuts sheet dialog", () => {
        const { elements, root } = build();
        expect(root.contains(elements.shortcutDialog)).toBe(true);
        expect(elements.shortcutButton.getAttribute("aria-label")).toBeTruthy();
        const rows = elements.shortcutDialog.querySelectorAll(".shortcuts-row");
        expect(rows.length).toBeGreaterThanOrEqual(10);
    });

    it("shows the live Book Folio card and syncs inline quick-search with filter state", () => {
        const { elements, state } = build();

        renderWorkbench(elements, state, [], 0);
        expect(elements.folioCard.hidden).toBe(true);

        state.story.title = "The Wandering Inn";
        state.story.author = "pirateaba";
        state.chapters = [
            {
                sourceUrl: "a",
                title: "Chapter 1",
                selected: true,
                isIncludeable: true,
                state: "idle",
            },
        ];
        state.filter = { query: "Inn", useRegex: false, include: [], exclude: [] };
        renderWorkbench(elements, state, [0], 1);

        expect(elements.folioCard.hidden).toBe(false);
        expect(elements.folioTitle.textContent).toBe("The Wandering Inn");
        expect(elements.folioAuthor.textContent).toBe("pirateaba");
        expect(elements.folioSelected.hidden).toBe(false);
        expect(elements.quickSearch.value).toBe("Inn");
    });
});
