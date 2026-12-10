import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("lorenovels.com", () => new LoreNovelsParser());

export class LoreNovelsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const toc = dom.querySelector("ul.wp-block-latest-posts__list");
        if (!toc) {
            return [];
        }

        const items = [
            ...toc.querySelectorAll<HTMLAnchorElement>("a.wp-block-latest-posts__post-title"),
        ];

        return this.buildChapterList(items);
    }

    buildChapterList(items: HTMLAnchorElement[]) {
        return items
            .reverse() // newest → oldest → reading order
            .map((a) => ({
                sourceUrl: a.href,
                title: a.textContent.trim(),
            }));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content.wp-block-post-content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeElements(element.querySelectorAll("div.wp-block-buttons"));
        super.removeUnwantedElementsFromContentElement(element);
    }
}
