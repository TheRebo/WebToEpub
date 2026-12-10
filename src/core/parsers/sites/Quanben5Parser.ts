import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("quanben5.io", () => new Quanben5Parser());

export class Quanben5Parser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("span.author");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.pic_txt_list");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("p.description")];
    }
}
