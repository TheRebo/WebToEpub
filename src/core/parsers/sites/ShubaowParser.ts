import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("shubaow.net", () => new ShubaowParser());

export class ShubaowParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("div#list dd a")];
        return this.removeDuplicates(links).map((a) => util.hyperLinkToChapter(a));
    }

    removeDuplicates(links: HTMLAnchorElement[]) {
        const unique = new Set<string>();
        const dedup: HTMLAnchorElement[] = [];
        while (0 < links.length) {
            const link = links.pop();
            if (link && !unique.has(link.href)) {
                dedup.push(link);
                unique.add(link.href);
            }
        }
        return dedup.reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div#info h1");
    }

    override extractLanguage() {
        return "cn";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.bookname h1")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#fmimg");
    }

    override async fetchChapter(url: string) {
        return (await HttpClient.wrapFetch(url, this.makeOptions())).responseXML;
    }

    makeOptions() {
        return {
            makeTextDecoder: () => new TextDecoder("gbk"),
        };
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#intro")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "script, .adsbygoogle");
    }
}
