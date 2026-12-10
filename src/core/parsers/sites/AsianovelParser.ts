import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("asianovel.net", () => new AsianovelParser());

export class AsianovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll(".chapter-group__list a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".story__identity-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter__title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "article");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".story__summary")];
    }
}
