import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("reddit.com", () => new RedditParser());

export class RedditParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.wiki a")]
            .filter(RedditParser.IsChapterLink)
            .map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return RedditParser.getPost(dom)?.querySelector("[slot='text-body']") ?? null;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".toc a");
    }

    static IsChapterLink(link: HTMLAnchorElement) {
        const pathname = new URL(link.href).pathname;
        return pathname.startsWith("/r/HFY/comments/");
    }

    static getPost(dom: Document) {
        return dom.querySelector("main shreddit-post");
    }

    override findChapterTitle(dom: Document) {
        return RedditParser.getPost(dom)?.querySelector("h1") ?? null;
    }
}
