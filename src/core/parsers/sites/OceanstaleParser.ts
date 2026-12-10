import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("oceanstale.com", () => new OceanstaleParser());

export class OceanstaleParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.chapter-list");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("article");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            ".chapter-nav, #chapter-dropdown, .darkmode-toggle-container, #font-size-controls, .post-navigation",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".bs-blog-thumb");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector(".bs-author");
        return author?.textContent.trim().replace(/^By\s+/i, "") ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        return [...dom.querySelectorAll(".blogdata-tags.tag-links a")]
            .map((a) => a.textContent.trim())
            .join(", ");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("article p")];
    }

    override extractDescription(dom: Document) {
        return [...dom.querySelectorAll("article p")]
            .map((p) => p.textContent.trim())
            .filter((text) => text.length > 0)
            .join("\n\n");
    }
}
