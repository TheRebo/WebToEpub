import { Parser } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("rtenzo.net", () => new RtenzoParser());

export class RtenzoParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>(".entry-content a")].filter(
            (a) => a.querySelector("img") != null,
        );
        return links.map(this.linkToChapter);
    }

    linkToChapter(link: HTMLAnchorElement) {
        const path = new URL(link.href).pathname.split("/");
        const title = (path[path.length - 2] ?? "").replace(/-/g, " ");
        return {
            sourceUrl: link.href,
            title: title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector(".entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }
}
