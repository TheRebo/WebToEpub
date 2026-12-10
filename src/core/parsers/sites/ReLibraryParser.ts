import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("re-library.com", () => new ReLibraryParser());

export class ReLibraryParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [
            ...dom.querySelectorAll(
                "div.su-accordion div.su-spoiler-content li a:not(:has(>span.rl-unlock-text))",
            ),
        ].map((a) => util.hyperLinkToChapter(a));
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#synopsis+div div.su-box-content")];
    }
}
