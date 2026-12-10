import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("uaa.com", () => new UaaParser());

export class UaaParser extends Parser {
    constructor() {
        super();

        this.minimumThrottle = 3000; //Might not be necessary, but keeping it just to be safe.
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector(".catalog_ul");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".article");
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        [...content.querySelectorAll("div.line")].forEach(this.divToP);
    }

    divToP(div: Element) {
        const p = document.createElement("p");
        p.textContent = div.textContent;
        div.replaceWith(p);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".dizhi");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".title_box h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".novel_box");
    }

    override extractSubject(dom: Document) {
        const genres = [...dom.querySelectorAll("div.item:nth-child(5) a")];
        const tags = [...dom.querySelectorAll(".tag_box li a")];
        return [...genres, ...tags].map((e) => e.textContent).join(", ");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".info_box > h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".info_box > div:nth-child(4) a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.txt")?.textContent.trim() ?? "";
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".detail_box")];
    }
}
