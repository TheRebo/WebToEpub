import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("zhenhunxiaoshuo.com", () => new ZhenhunxiaoshuoParser());

export class ZhenhunxiaoshuoParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.excerpts");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.focusbox-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.article-title");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.focusbox div.container")];
    }
}
