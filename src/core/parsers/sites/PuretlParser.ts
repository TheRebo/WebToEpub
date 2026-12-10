import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("puretl.com", () => new PuretlParser());

export class PuretlParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu =
            dom.querySelector("ul.accordion-items-container") ||
            dom.querySelector("ul.archive-group-list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return [...dom.querySelectorAll("div.sqs-html-content")][1] ?? null;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".content .sqs-html-content p");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".content .sqs-html-content")];
    }
}
