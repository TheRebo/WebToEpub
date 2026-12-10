import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//broken url
parserFactory.register("230book.net", () => new _230BookParser());
parserFactory.register("38xs.com", () => new _38xsParser());

export class _230BookBaseParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const menu = dom.querySelector("#list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document): Element | null {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("#info h1")?.textContent;
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return dom.querySelector(".bookname h1");
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "#fmimg");
    }

    makeOptions() {
        return {
            makeTextDecoder: () => new TextDecoder("gbk"),
        };
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#intro")];
    }
}

export class _230BookParser extends _230BookBaseParser {
    constructor() {
        super();
    }

    override async fetchChapter(url: string) {
        // site does not tell us gbk is used to encode text
        return (await HttpClient.wrapFetch(url, this.makeOptions())).responseXML;
    }
}

export class _38xsParser extends _230BookBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("#list dd a")];
        return this.removeDuplicatesFromFrontOfList(links).map((a) => util.hyperLinkToChapter(a));
    }

    removeDuplicatesFromFrontOfList(list: HTMLAnchorElement[]) {
        const keys = new Set<string>();
        const filtered: HTMLAnchorElement[] = [];
        while (0 < list.length) {
            const item = list.pop();
            if (item && !keys.has(item.href)) {
                keys.add(item.href);
                filtered.push(item);
            }
        }
        return filtered.reverse();
    }

    override async fetchChapter(url: string) {
        return this.walkPagesOfChapter(url, this.moreChapterTextUrl);
    }

    moreChapterTextUrl(dom: Document) {
        const nextUrl = dom.querySelector<HTMLAnchorElement>("a#pager_next");
        return nextUrl != null && nextUrl.href.includes("_") ? nextUrl.href : null;
    }
}
