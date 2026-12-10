import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("mtlreader.com", () => new MtlreaderParser());

export class MtlreaderParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("table.table-responsive");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.agent-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.text-center")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.container");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#editdescription")];
    }
}
