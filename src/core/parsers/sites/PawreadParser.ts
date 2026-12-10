import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("pawread.com", () => new PawreadParser());

export class PawreadParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const rootUrl = dom.baseURI;
        const items = [...dom.querySelectorAll("div.filtr-item .item-box")];
        return items.map((i) => this.itemToChapter(i, rootUrl));
    }

    itemToChapter(item: Element, rootUrl: string) {
        const pathTip = (item.getAttribute("onclick") ?? "").split("'")[1] ?? "";
        return {
            sourceUrl: rootUrl + pathTip + ".html",
            title: item.querySelector(".c_title")?.textContent ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapter_item");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h3");
    }

    override findCoverImageUrl(dom: Document) {
        const div = dom.querySelector(".comic-view [style*=background-image]");
        return util.extractUrlFromBackgroundImage(div);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("p.txtDesc")];
    }
}
