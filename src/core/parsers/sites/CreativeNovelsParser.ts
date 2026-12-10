import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("creativenovels.com", () => new CreativeNovelsParser());
export class CreativeNovelsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div#chapter_list_novel_page, div.post_box a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content.content");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeElements(
            element.querySelectorAll(
                "div.team, div.x-donate-1," + " div.navigation, div.navi, header.entry-header",
            ),
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("header.entry-header h1");
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("img.book_cover");
        return img === null ? util.getFirstImgSrc(dom, "header") : img.src;
    }

    makeHiddenNodesVisible(node: Element) {
        node.removeAttribute("style");
    }
}
