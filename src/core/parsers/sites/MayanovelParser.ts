import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("mayanovel.com", () => new MayanovelParser());

export class MayanovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll(".m-book-list li a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("#article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector(".m-infos a")?.textContent ?? null;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        let nextUrl = this.nextPageOfChapterUrl(dom);
        const oldContent = this.findContent(dom);
        while (nextUrl != null) {
            const nextDom = (await HttpClient.wrapFetch(nextUrl)).responseXML;
            const newContent = this.findContent(nextDom);
            if (oldContent !== null && newContent !== null) {
                util.moveChildElements(newContent, oldContent);
            }
            nextUrl = this.nextPageOfChapterUrl(nextDom);
        }
        return dom;
    }

    nextPageOfChapterUrl(dom: Document) {
        const nextUrl = dom.querySelector<HTMLAnchorElement>("a[rel='next']")?.href;
        return nextUrl != null && nextUrl.includes("_") ? nextUrl : null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".m-book_info p")];
    }
}
