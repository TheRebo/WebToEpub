import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelhall.com", () => new NovelhallParser());

export class NovelhallParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("div.book-catalog")]
            .map((c) => [...c.querySelectorAll("a")])
            .reduce((a, c) => (a.length < c.length ? c : a), [])
            .map((a) => util.hyperLinkToChapter(a));
        return Promise.resolve(chapters);
    }

    override findContent(dom: Document) {
        return dom.querySelector("article div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book-info h1");
    }

    override extractAuthor(dom: Document) {
        const meta =
            dom.querySelector("meta[property='books:author']")?.getAttribute("content") ?? null;
        return meta === null ? super.extractAuthor(dom) : meta;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("article div.single-header h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book-img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.book-info div.intro")];
    }
}
