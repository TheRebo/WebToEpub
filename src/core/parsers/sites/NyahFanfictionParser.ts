import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("fanfiction.com.br", () => new NyahFanfictionParser());

export class NyahFanfictionParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.container_chapter_list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.historia");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a.tooltip_userinfo");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#left_part");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("p.justify")];
    }
}
