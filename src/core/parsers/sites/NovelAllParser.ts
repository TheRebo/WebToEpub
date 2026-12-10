import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Parser for www.novelall.com
*/

parserFactory.register("novelall.com", () => new NovelAllParser());

export class NovelAllParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menuItems = [...dom.querySelectorAll<HTMLAnchorElement>("ul.detail-chlist a")];
        return Promise.resolve(this.buildChapterList(menuItems));
    }

    buildChapterList(menuItems: HTMLAnchorElement[]) {
        return menuItems
            .reverse()
            .map((a) => ({ sourceUrl: a.href, title: a.getAttribute("title") ?? undefined }));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.reading-box");
    }

    override extractAuthor(dom: Document) {
        const link = dom.querySelector("a[href*='author']");
        return link == null ? super.extractAuthor(dom) : link.textContent;
    }

    // title of the story
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    // individual chapter titles are not inside the content element
    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.manga-detailtop");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.manga-detailtop, div.manga-detailmiddle")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "script");
    }
}
