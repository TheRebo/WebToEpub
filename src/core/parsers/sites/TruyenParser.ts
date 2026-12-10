import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("truyennhabo.com", () => new TruyenParser());

export class TruyenParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const chapterLinks = [...dom.querySelectorAll<HTMLAnchorElement>("#clwd ul a")];
        const chapterTitles = [...dom.querySelectorAll("#clwd span.block")];
        const chapterUrls = [];
        for (let i = 0; i < chapterLinks.length; i++) {
            const chapterLink = chapterLinks[i];
            const chapterTitle = chapterTitles[i];
            if (chapterLink && chapterTitle) {
                chapterUrls.push({
                    sourceUrl: chapterLink.href,
                    title: chapterTitle.textContent,
                });
            }
        }
        return chapterUrls.reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("article.blog");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("#extra-info dd");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("header h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.auto-rows-max");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#synopsis")];
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const mark = element.querySelector("a");
        mark?.remove();
        super.removeUnwantedElementsFromContentElement(element);
    }
}
