import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("wfxs.tw", () => new WfxsParser());

export class WfxsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = this.makeTocUrl(dom.baseURI);
        const tocHtml = (await HttpClient.wrapFetch(tocUrl)).responseXML;
        const menu = [...tocHtml.querySelectorAll("#readerlists")].pop();
        return util.hyperlinksToChapterList(menu);
    }

    makeTocUrl(url: string) {
        return url.substring(0, url.length - 1).replace("xiaoshuo", "booklist") + ".html";
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".booktitle h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#bookimg");
    }

    override async fetchChapter(url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        let dom = (await HttpClient.wrapFetch(url)).responseXML;
        const firstContent = this.findRawContent(dom);
        if (firstContent) {
            newDoc.content.appendChild(firstContent);
        }
        let nextPageUrl = this.findNextPageUrl(dom);
        while (nextPageUrl != null) {
            dom = (await HttpClient.wrapFetch(nextPageUrl)).responseXML;
            const nextContent = this.findRawContent(dom);
            if (nextContent) {
                newDoc.content.appendChild(nextContent);
            }
            nextPageUrl = this.findNextPageUrl(dom);
        }
        return newDoc.dom;
    }

    findRawContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    findNextPageUrl(dom: Document) {
        const link = [...dom.querySelectorAll<HTMLAnchorElement>(".foot-nav a")].map(
            (l) => l.href,
        )[2];
        return link != null && link.endsWith(".html") ? link : null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#intro_win p")];
    }
}
