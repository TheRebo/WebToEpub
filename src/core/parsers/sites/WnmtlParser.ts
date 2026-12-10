import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("wnmtl.com", () => new WnmtlParser());
export class WnmtlParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const items = [...dom.querySelectorAll("article div.t a")]
            .filter((link) => link.parentElement?.parentElement?.className !== "text-mutedxxx")
            .map((link) => util.hyperLinkToChapter(link));
        return Promise.resolve(items);
    }

    override findContent(dom: Document) {
        util.removeElements(dom.querySelectorAll("div#ct div.article-social"));
        return dom.querySelector("div#ct");
    }

    // title of the story  (not to be confused with title of each chapter)
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("article header h2, article header h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.article-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "p.focus");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("article p.time, article p.note")];
    }
}
