import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("zeonic-republic.net", () => new ZeonicrepublicParser());

export class ZeonicrepublicParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        let links = [...dom.querySelectorAll("div.info a")];
        if (links.length === 0) {
            links = [...dom.querySelectorAll("div.entry a")];
        }
        return links.map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2.title");
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector("div.book-info .cover img");
        return img === null
            ? util.getFirstImgSrc(dom, "div.entry")
            : util.getFirstImgSrc(dom, "div.book-info .cover");
    }
}
