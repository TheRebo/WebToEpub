import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("asstr.org", () => new AsstrParser());

export class AsstrParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("body tbody");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("body pre");
    }

    override extractTitleImpl(dom: Document) {
        return [...dom.querySelectorAll("h1")].pop();
    }

    override customRawDomToContentStep(chapter: WebPage, content: Element) {
        if (content.tagName.toLowerCase() === "pre" && chapter.rawDom) {
            util.convertPreTagToPTags(chapter.rawDom, content, "\n\n");
        }
    }
}
