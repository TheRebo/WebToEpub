import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("aerialrain.com", () => new AerialrainParser());

export class AerialrainParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("ul.frame-links-list a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.entry-content");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.blog-detail-description p")];
    }
}
