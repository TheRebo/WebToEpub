import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("dragonholictranslations.com", () => new DragonholictranslationsParser());

export class DragonholictranslationsParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    override async getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("div#chapter-list-container a")];
        return links.reverse().map((l) => this.linkToChapter(l));
    }

    linkToChapter(link: HTMLAnchorElement) {
        const extract = (css: string) => link.querySelector(css)?.textContent.trim() ?? "";
        const num = extract("span.text-foreground");
        const title = extract("span.text-muted-foreground");
        return {
            sourceUrl: link.href,
            title: num + ": " + title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.prose");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "main");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("[x-ref='synopsis']")];
    }
}
