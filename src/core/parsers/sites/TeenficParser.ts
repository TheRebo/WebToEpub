import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("teenfic.net", () => new TeenficParser());

export class TeenficParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = [...dom.querySelectorAll("ul.chapters")].pop();
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a[itemprop='author']");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#story-detail");
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const content = this.findContent(dom);
        const pageUrls = this.findOtherPagesOfChapter(dom);
        for (const nextUrl of pageUrls) {
            const newDom = (await HttpClient.wrapFetch(nextUrl)).responseXML;
            const newContent = this.findContent(newDom);
            if (newContent && content) {
                util.moveChildElements(newContent, content);
            }
        }
        return dom;
    }

    findOtherPagesOfChapter(dom: Document) {
        const seen = new Set<string>();
        const urls: string[] = [];
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("ul.page li:not(.active) a")].map(
            (link) => link.href,
        );
        for (const link of links) {
            if (!seen.has(link)) {
                urls.push(link);
                seen.add(link);
            }
        }
        return urls;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [dom.querySelector("div.description")];
    }
}
