import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("novelhi.com", () => new NovelhiParser());

export class NovelhiParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.querySelector<HTMLAnchorElement>("div.bookChapter a.fr")?.href;
        if (!tocUrl) {
            return [];
        }
        const tocDom = (await HttpClient.wrapFetch(tocUrl)).responseXML;
        return [...tocDom.querySelectorAll<HTMLAnchorElement>("div.dirList a")].map((a) =>
            NovelhiParser.LinkToChapter(a),
        );
    }

    static LinkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector("span")?.textContent ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("#readcontent #showReading");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.tit h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#readcontent .book_title h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.bookCover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.intro_txt")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "a");
        return node;
    }
}
