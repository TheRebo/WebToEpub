import { Parser } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("mydramanovel.com", () => new MydramanovelParser());

export class MydramanovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [
            ...dom.querySelectorAll<HTMLAnchorElement>(
                "#tdi_47 .td-module-thumb a,#tdi_54 h3.entry-title a",
            ),
        ].map((a) => this.hyperLinkToChapter(a));
    }

    hyperLinkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.getAttribute("title") ?? undefined,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.td-post-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.tdb-title-text");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        const span = dom.querySelector(".td-module-thumb a span[data-img-url]");
        return span?.getAttribute("data-img-url") ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.tdb_category_description .tdb-block-inner")];
    }
}
