import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelingua.com", () => new NovelinguaParser());

export class NovelinguaParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll(".pagelayer-text-holder a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        // More specific selectors are not consistently reliable even though these have more junk than I'd like
        return dom.querySelector(".entry-content") || dom.querySelector("article");
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        this.cleanup(content);
    }

    override cleanInformationNode(node: Element) {
        this.cleanup(node);
    }

    cleanup(content: Element) {
        content.querySelectorAll("*").forEach((element) => {
            element.removeAttribute("dir");
            util.replaceSemanticInlineStylesWithTags(element, true);
            if (element.id?.startsWith("docs-internal-guid-")) {
                element.removeAttribute("id");
            }
        });
    }

    // title of the story (not title of each chapter)
    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".pagelayer-heading-holder h2");
    }

    override findChapterTitle(dom: Document) {
        const canonical = (
            dom.querySelector<HTMLLinkElement>("link[rel='canonical']")?.href ?? ""
        ).split("/");
        let title = canonical.pop() ?? "";
        if (title === "") {
            title = canonical.pop() ?? "";
        }
        title = title
            .split("-")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
        return title;
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("img.pagelayer-img");
        return img === null ? img : img.src;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeElements(
            element.querySelectorAll(
                "style, .pagelayer-btn-holder, .pagelayer-share, .pagelayer-image_slider, .pagelayer-embed",
            ),
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".entry-content .pagelayer-text-holder")];
    }
}
