import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("tiemtruyenchu.com", () => new TiemTruyenChuParser());

export class TiemTruyenChuParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return Array.from(
            dom.querySelectorAll<HTMLAnchorElement>(".chapter-page a.chapter-item-link"),
        ).map((link) => {
            const parent = link.parentElement || link;
            const isLocked =
                parent.querySelector(
                    ".fa-lock, .fa-lock-keyhole, [class*='vip'], [class*='lock']",
                ) !== null || parent.innerHTML.includes("fa-lock");

            return {
                title: link.textContent.trim(),
                sourceUrl: link.href,
                isIncludeable: !isLocked,
            };
        });
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1")?.textContent.trim() || super.extractTitleImpl(dom);
    }

    override extractAuthor(dom: Document) {
        const authorNode = dom.querySelector("a[href*='/tac-gia/']");
        return authorNode ? authorNode.textContent.trim() : super.extractAuthor(dom);
    }

    override extractDescription(dom: Document) {
        const descNode = dom.querySelector<HTMLElement>(".content-text");
        return descNode ? descNode.innerText.trim() : super.extractDescription(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".story-header");
    }

    override findChapterTitle(dom: Document) {
        const titleNode = dom.querySelector(".chapter-title") || dom.querySelector("h2");
        return titleNode ? titleNode.textContent.trim() : super.findChapterTitle(dom);
    }

    override findContent(dom: Document) {
        return (
            dom.querySelector("#chapter-content") ||
            dom.querySelector(".chapter-content") ||
            dom.querySelector(".content-text")
        );
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".ads");
        super.removeUnwantedElementsFromContentElement(element);
    }
}
