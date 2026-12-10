import { Parser } from "../parser";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("fictionhunt.com", () => new FictionhuntParser());

export class FictionhuntParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("a.StoryContents__chapter-name")].map(
            this.linkToChapter,
        );
    }

    linkToChapter(link: HTMLAnchorElement) {
        const label = link.querySelector(".chapter-number")?.textContent ?? "";
        const title = link.querySelector(".chapter-title")?.textContent ?? "";
        return {
            sourceUrl: link.href,
            title: label + ": " + title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.StoryChapter__text");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector(".Story__meta a")?.textContent ?? null;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2.js-chapter-title");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.text-justify")];
    }
}
