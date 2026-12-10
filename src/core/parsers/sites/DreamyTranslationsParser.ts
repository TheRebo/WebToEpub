import { Parser, type WebPage } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("dreamy-translations.com", () => new DreamyTranslationsParser());

export class DreamyTranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll("a")].filter(
            (a) => a.href && a.href.includes("/chapter/") && a.hasAttribute("data-chapter-index"),
        );

        const chapters = links.map((a) => {
            let title = "";
            const chNumSpan = a.querySelector("span.font-medium");
            const titleP = a.querySelector("p.truncate");

            if (chNumSpan && titleP) {
                title = chNumSpan.textContent.trim() + " - " + titleP.textContent.trim();
            } else {
                title = a.textContent.trim();
            }

            return {
                sourceUrl: a.href,
                title: title,
            };
        });

        return chapters;
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("img[src*='/covers/']");
        if (img) {
            return img.src;
        }
        return super.findCoverImageUrl(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        // Do NOT remove sup.tl-note — those are footnote markers we want to keep
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("button.text-2xl span > span");
    }

    override customRawDomToContentStep(chapter: WebPage, content: Element) {
        if (content == null) {
            return;
        }
        this.addTranslatorNotes(chapter, content);
    }

    addTranslatorNotes(chapter: WebPage, content: Element) {
        const dom = chapter.rawDom;
        if (!dom) {
            return;
        }

        // Find the Translator's Notes section by looking for the heading text
        let notesSection = null;
        const h3Elements = [...dom.querySelectorAll("h3")];
        for (const h3 of h3Elements) {
            if (h3.textContent.trim() === "Translator's Notes") {
                notesSection = h3.closest("div.glass, div.rounded-xl");
                break;
            }
        }

        if (notesSection == null) {
            return;
        }

        // Extract individual notes
        const noteItems = [...notesSection.querySelectorAll("div.flex.gap-3.text-sm")];
        if (noteItems.length === 0) {
            return;
        }

        // Build a clean footnotes section
        const hr = dom.createElement("hr");
        content.appendChild(hr);

        const header = dom.createElement("h3");
        header.textContent = "Translator's Notes";
        content.appendChild(header);

        const ol = dom.createElement("ol");
        for (const noteItem of noteItems) {
            const li = dom.createElement("li");

            // The note number is in the first child div (the circle badge)
            const numberDiv = noteItem.querySelector("div.flex-shrink-0");
            const noteId = numberDiv ? numberDiv.textContent.trim() : "";

            // The context line is in div.font-medium
            const contextDiv = noteItem.querySelector("div.font-medium");
            // The explanation is in div.opacity-70
            const explanationDiv = noteItem.querySelector("div.opacity-70");

            if (contextDiv) {
                const strong = dom.createElement("strong");
                strong.textContent = contextDiv.textContent.trim();
                li.appendChild(strong);
            }

            if (contextDiv && explanationDiv) {
                li.appendChild(dom.createTextNode(" — "));
            }

            if (explanationDiv) {
                li.appendChild(dom.createTextNode(explanationDiv.textContent.trim()));
            }

            // Set a value attribute matching the note number for proper ordered list numbering
            if (noteId) {
                li.setAttribute("value", noteId);
            }

            ol.appendChild(li);
        }
        content.appendChild(ol);
    }
}
