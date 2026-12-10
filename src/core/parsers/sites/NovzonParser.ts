import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novzon.net", () => new NovzonParser());

export class NovzonParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.novel-title");
    }

    override extractAuthor(dom: Document) {
        const authorLink = dom.querySelector("a.author-tag");
        return authorLink?.textContent?.trim() ?? super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel-cover-wrapper");
    }

    override extractLanguage() {
        return "tr";
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter-content");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        super.removeUnwantedElementsFromContentElement(element);
        util.removeElements(element.querySelectorAll("#chapter-content-end-sentinel, #zen-spacer"));
    }

    override getChapterUrls(dom: Document) {
        const chapterLinks = dom.querySelectorAll<HTMLAnchorElement>(
            "div.chapter-list-grid a.chapter-item",
        );
        const extract = (link: Element, css: string) =>
            link.querySelector(css)?.textContent?.trim() ?? "";
        return Array.from(chapterLinks).map((link) => {
            const number = extract(link, "span.chapter-number");
            const title = extract(link, "div.chapter-title");
            return {
                sourceUrl: link.href,
                title: [number, title].filter((part) => part).join(" - "),
            };
        });
    }
}
