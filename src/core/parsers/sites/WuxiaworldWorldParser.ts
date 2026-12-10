import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
 */

//dead url/ parser
parserFactory.register("wuxiaworld.world", () => new WuxiaworldWorldParser());

export class WuxiaworldWorldParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.manga_chapter_list");
        return Promise.resolve(util.hyperlinksToChapterList(menu).reverse());
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.list_img");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.manga_name h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.manga_des a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.manga_view_name h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.manga_info_img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.manga_description")];
    }
}
