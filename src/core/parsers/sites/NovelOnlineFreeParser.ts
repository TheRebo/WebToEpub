import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Parser for http://novelonlinefree.com/
*/

parserFactory.register("novelonlinefree.com", () => new NovelOnlineFreeParser());
//dead url
parserFactory.register("novelonlinefree.info", () => new NovelOnlineFreeParser());
parserFactory.register("novelonlinefull.com", () => new NovelOnlineFreeParser());
parserFactory.register("wuxiaworld.online", () => new NovelOnlineFreeParser());
//dead url
parserFactory.register("chinesewuxia.world", () => new NovelOnlineFreeParser());
parserFactory.register("bestlightnovel.com", () => new NovelOnlineFreeParser());
//dead url
parserFactory.register("wuxia-world.online", () => new NovelOnlineFreeParser());
parserFactory.register("wuxiaworld.live", () => new NovelOnlineFreeParser());

export class NovelOnlineFreeParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menuItems = [...dom.querySelectorAll<HTMLAnchorElement>("div.chapter-list a")];
        return Promise.resolve(this.buildChapterList(menuItems));
    }

    buildChapterList(menuItems: HTMLAnchorElement[]) {
        return menuItems
            .reverse()
            .map((a) => ({ sourceUrl: a.href, title: a.getAttribute("title") ?? undefined }));
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div.vung_doc") || dom.querySelector("div.content-area");
        return content;
    }

    // title of the story
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const link = dom.querySelector("a[href*='search_author']");
        return link == null ? super.extractAuthor(dom) : link.textContent;
    }

    // individual chapter titles are not inside the content element
    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.entry-header");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#noidungm, ul.truyen_info_right")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(
            node,
            "span.rate_star, .fb_iframe_widget, div.google, button, script",
        );
    }
}
