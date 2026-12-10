import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("wuxiaworld.co", () => new WuxiaworldCoParser());
//dead url
parserFactory.register("m.wuxiaworld.co", () => new WuxiaworldCoParser());
//dead url
parserFactory.register("novelupdates.cc", () => new WuxiaworldCoParser());

export class WuxiaworldCoParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const list = dom.querySelector("ul.chapter-list");
        return util.hyperlinksToChapterList(list);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.section-list");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book-name");
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector("div.author span.name")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book-img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.synopsis")];
    }
}
