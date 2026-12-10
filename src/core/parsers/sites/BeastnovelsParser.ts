import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("beastnovels.com", () => new BeastnovelsParser());

export class BeastnovelsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const removeNum = this.userPreferences.removeChapterNumbers.value;
        const cards = [...dom.querySelectorAll<HTMLAnchorElement>("a.chapter-card")].filter(
            (a) => a.dataset.premium !== "1",
        );
        return cards.map((a) => {
            const num = a
                .querySelector(".chapter-card__num")
                ?.textContent.replace(/\s+/g, " ")
                .trim();
            const cardTitle = a.querySelector(".chapter-card__title")?.textContent.trim();
            let title;
            if (!removeNum && num && cardTitle) {
                title = `${num} ${cardTitle}`;
            } else {
                title = cardTitle || num || a.textContent.trim();
            }
            return { sourceUrl: a.href, title };
        });
    }

    override populateUIImpl() {
        const el = document.getElementById("removeChapterNumberRow");
        if (el) el.hidden = false;
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-header h1");
    }

    // Pulls fields from the Alpine.js x-data novelMeta object (title, author, img).
    // Regex-based because the attribute holds a JS object literal, not JSON.
    getNovelMeta(dom: Document) {
        const container = dom.querySelector("[x-data*=novelMeta]");
        const xdata = container?.getAttribute("x-data");
        if (!xdata) return {};
        const field = (name: string) => {
            const m = new RegExp(String.raw`${name}\s*:\s*(['"])(.*?)\1`).exec(xdata);
            return m ? m[2] : null;
        };
        return { title: field("title"), author: field("author"), img: field("img") };
    }

    override extractTitleImpl(dom: Document) {
        return (
            this.getNovelMeta(dom).title ||
            dom.querySelector("#heroImg")?.getAttribute("alt")?.trim()
        );
    }

    override extractAuthor(dom: Document) {
        return this.getNovelMeta(dom).author || super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return (
            this.getNovelMeta(dom).img ||
            dom.querySelector<HTMLImageElement>("#heroImg")?.src ||
            null
        );
    }

    override extractDescription(dom: Document) {
        const synHeader = [...dom.querySelectorAll("h2")].find((h) =>
            /synopsis/i.test(h.textContent),
        );
        const para = synHeader?.nextElementSibling?.querySelector("p");
        return para?.textContent.trim() ?? "";
    }

    override extractSubject(dom: Document) {
        const genres = [...dom.querySelectorAll('a[href*="/novels?genre="]')]
            .map((a) => a.textContent.trim())
            .filter(Boolean);
        return genres.join(", ");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "#chapter-ad-wrap, #cmt-ad-wrap");
        super.removeUnwantedElementsFromContentElement(element);
    }
}
