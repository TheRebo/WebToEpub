import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).startsWith("booktoki"),
    () => new Booktoki152Parser(),
);

export class Booktoki152Parser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 1500;
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("ul.list-body a")]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        util.removeChildElementsMatchingSelector(link, "span");
        return {
            sourceUrl: link.href,
            title: link.textContent.trim(),
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("#novel_content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.view-content span b");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.toon-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.view-title");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const nodes = [...dom.querySelectorAll("div.view-content div.view-content")];
        return nodes.length === 3 ? [nodes[1]] : [];
    }
}
