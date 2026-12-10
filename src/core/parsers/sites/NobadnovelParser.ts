import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

/*
  Parses files on www.nobadnovel.com
*/

parserFactory.register("nobadnovel.com", () => new NobadnovelParser());

export class NobadnovelParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override async getChapterUrls(dom: Document) {
        const tocHtml = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
        const table = tocHtml.querySelector("#table");
        return util.hyperlinksToChapterList(table);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.text-base");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("title");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.content")?.textContent?.trim() ?? "";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>("img.object-cover")?.src ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.content")];
    }
}
