import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("hiscension.com", () => new HiscensionParser());

export class HiscensionParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("table.wp-block-table td a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
        return Promise.resolve(chapters);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.blog-post-single-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("article h1");
    }
}
