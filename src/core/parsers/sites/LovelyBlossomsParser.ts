import { util } from "../util";
import { parserFactory } from "../registry";
import { MadaraParser } from "./MadaraParser";

parserFactory.register("lovelyblossoms.com", () => new LovelyBlossomsParser());

export class LovelyBlossomsParser extends MadaraParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("li.wp-manga-chapter a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override findContent(dom: Document) {
        const content =
            dom.querySelector(".reading-content.text-left") ||
            dom.querySelector(".reading-content") ||
            super.findContent(dom);
        return content;
    }

    override findChapterTitle(dom: Document) {
        const title = dom.querySelector("h1#chapter-heading");
        return title ? title.textContent.trim() : super.findChapterTitle(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".summary_image img") || super.findCoverImageUrl(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            ".nav-previous, .nav-next, .breadcrumb, h1#chapter-heading, .c-ads, .code-block, img[alt*='Advertise'], .wp-manga-chapter-img",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".summary__content p")];
    }
}
