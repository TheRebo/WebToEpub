import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("chaleuria.com", () => new ChaleuriaParser());

export class ChaleuriaParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const rows = dom.querySelectorAll("table.toctable tr.tocrow");
        if (rows.length > 0) {
            return [...rows].map((row) => this.rowToChapter(row));
        } else {
            const menu = dom.querySelector(".entry-content");
            return util.hyperlinksToChapterList(menu);
        }
    }

    rowToChapter(row: Element) {
        const title = row.querySelector("td.toctitle")?.textContent ?? "";
        const link = row.querySelector("button")?.getAttribute("formaction") ?? "";
        return {
            sourceUrl: link,
            title: title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector(
            ".entry-content, div.elementor-widget-theme-post-content div.elementor-widget-container",
        );
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.entry-title, h1.elementor-heading-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.entry-title, h1.elementor-heading-title");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [
            ...dom.querySelectorAll(
                ".entry-content p, div.elementor-widget-theme-post-content div.elementor-widget-container p",
            ),
        ];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "img");
    }
}
