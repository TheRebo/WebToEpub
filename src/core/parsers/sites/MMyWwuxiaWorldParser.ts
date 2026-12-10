import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("m.mywuxiaworld.com", () => new MMyWwuxiaWorldParser());

export class MMyWwuxiaWorldParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const newDom = (await HttpClient.wrapFetch(dom.baseURI + "dir.html")).responseXML;
        return [...newDom.querySelectorAll("div.chapter-list a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.pt-read-cont");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.pt-bookdetail a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.pt-read div")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.pt-bookdetail");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.pt-bookdetail > div.flex-item, span.pt-book-intro")];
    }
}
