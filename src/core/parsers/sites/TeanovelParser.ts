import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("teanovel.com", () => new TeanovelParser());
//dead url
parserFactory.register("teanovel.net", () => new TeanovelParser());

export class TeanovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const storyName = new URL(dom.baseURI).pathname.split("/").pop();
        const tocUrl = `https://www.teanovel.com/novel/${storyName}/chapter-list`;
        const chapterDom = (await HttpClient.fetchHtml(tocUrl)).responseXML;
        return [...chapterDom.querySelectorAll<HTMLAnchorElement>("a.flex")]
            .map((a) => this.linkToChapter(a))
            .filter((a) => a.title);
    }

    linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector<HTMLElement>("p.text-sm")?.innerText?.trim(),
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.prose");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "flex");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>("main img")?.src ?? null;
    }
    getInformationEpubItemChildNodes(dom: Document) {
        return [dom.querySelector("article")];
    }
}
