import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("namevt.com", () => new NameVtParser());

export class NameVtParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override extractAuthor(dom: Document) {
        const authorRow = Array.from(dom.querySelectorAll("div.serl")).find(
            (row) => row.querySelector(".sername")?.textContent.trim() === "Yazar",
        );
        const authorLink = authorRow?.querySelector(".serval a");
        return authorLink ? authorLink.textContent.trim() : super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.sertothumb");
    }

    override extractLanguage() {
        return "tr";
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.nvtread.epcontent.entry-content");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        super.removeUnwantedElementsFromContentElement(element);
        const titleHeading = element.querySelector(":scope > h2");
        if (titleHeading) {
            titleHeading.remove();
        }
    }

    override getChapterUrls(dom: Document) {
        const chapterLinks = dom.querySelectorAll<HTMLAnchorElement>(
            "div.ts-chl-collapsible-content ul li a",
        );
        const chapters = Array.from(chapterLinks).map((link) => {
            const number = link.querySelector(".epl-num")?.textContent.trim() ?? "";
            const title = link.querySelector(".epl-title")?.textContent.trim() ?? "";
            return {
                sourceUrl: link.href,
                title: title ? `${number} - ${title}` : number,
            };
        });

        return chapters.reverse();
    }
}
