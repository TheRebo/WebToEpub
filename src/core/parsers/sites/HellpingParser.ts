import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

/*
  parses hellping.org
*/

//dead url/ parser
parserFactory.register("hellping.org", () => new HellpingParser());

export class HellpingParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocEntries = [...dom.querySelectorAll("div.entry-content a")].filter(
            (a) => a.textContent.trim() !== "",
        );
        const menuEntries = [...dom.querySelectorAll("#primary-menu a")];
        return tocEntries.concat(menuEntries).map((a) => util.hyperLinkToChapter(a));
    }
}
