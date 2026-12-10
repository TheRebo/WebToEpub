import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("lightnovels.me", () => new LightnovelsmeParser());
//dead url
parserFactory.register("pandapama.com", () => new LightnovelsmeParser());
//dead url
parserFactory.register("lightnovels.live", () => new LightnovelsmeParser());

export class LightnovelsmeParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.chapter-list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "main");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [dom.querySelector("main div.overflow-hidden")];
    }
}
