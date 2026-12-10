import { Parser } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("vynovel.com", () => new VynovelParser());

export class VynovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.list");
        const links = [...(menu?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];
        return this.chaptersFromList(links).reverse();
    }

    chaptersFromList(list: HTMLAnchorElement[]) {
        return list.map((a) => ({
            sourceUrl: a.href,
            title: a.querySelector("span")?.innerText.trim() ?? "",
        }));
    }

    override findContent(dom: Document) {
        return dom.querySelector(".content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>("div.img-manga > img")?.src ?? null;
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector("div.fic-header h4 span a");
        return author?.textContent?.trim() ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll<HTMLAnchorElement>("div.div-manga a")].filter((a) =>
            a.href.includes("https://www.vynovel.com/genre"),
        );
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.summary > .content")?.textContent.trim() ?? "";
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.div-manga")];
    }
}
