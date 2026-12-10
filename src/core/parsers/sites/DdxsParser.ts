import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("ddxs.com", () => new DdxsParser());

export class DdxsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("table:nth-of-type(2) tr a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("#contents");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".book h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("dd h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".pic");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".intro")];
    }
}
