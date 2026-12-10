import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("quanben.io", () => new QuanbenParser());

export class QuanbenParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        if (!dom.baseURI.endsWith("/list.html")) {
            const tocUrl = dom.baseURI + "/list.html";
            dom = (await HttpClient.wrapFetch(tocUrl)).responseXML;
        }
        return [...dom.querySelectorAll("div.box li a")].map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document) {
        const span = dom.querySelector("span[itemprop='name']");
        return span === null ? null : span.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.headline");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div[itemscope]");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.description")];
    }
}
