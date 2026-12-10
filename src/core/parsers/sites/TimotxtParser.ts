import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("timotxt.com", () => new TimotxtParser());

export class TimotxtParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.baseURI + "dir";
        const tocDom = (await HttpClient.fetchHtml(tocUrl)).responseXML;
        const menu = tocDom.querySelector("ul.all");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector("#detail span.author")?.textContent ?? super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#detail");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".intro")];
    }
}
