import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("indowebnovel.id", () => new IndowebnovelParser());

export class IndowebnovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.lightnovel-episode");
        return util.hyperlinksToChapterList(menu).map(this.adjustChapterTitle).reverse();
    }

    adjustChapterTitle(chapter: Chapter) {
        let title = (chapter.title ?? "").replace(/\r\n|\r|\n|Bahasa Indonesia/g, "");
        const index = title.indexOf("Chapter");
        if (0 < index) {
            title = title.substring(index);
        }
        chapter.title = title.trim();
        return chapter;
    }

    override findContent(dom: Document) {
        return [...dom.querySelectorAll("div")].filter((d) => d.className === "123")[0] ?? null;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.lightnovel-thumb");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".lightnovel-info, .lightnovel-synopsis")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "script");
    }
}
