import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("novicetranslations.com", () => new NovicetranslationsParser());
export class NovicetranslationsParser extends WordpressBaseParser {
    constructor() {
        super();
    }
    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.entry");
        return util.hyperlinksToChapterList(menu);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.wp-block-image");
    }
}
