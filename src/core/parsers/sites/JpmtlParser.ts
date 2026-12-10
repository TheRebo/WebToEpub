import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("jpmtl.com", () => new JpmtlParser());

export class JpmtlParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll<HTMLAnchorElement>("a.book-ccontent__content")];
        return chapters.map(this.linkToChapter);
    }

    linkToChapter(link: HTMLAnchorElement) {
        const chapterNum = link.querySelector("div.book-ccontent__index")?.textContent ?? "";
        const titleText = link.querySelector("div.book-ccontent__title")?.textContent ?? "";
        return {
            sourceUrl: link.href,
            title: `${chapterNum}: ${titleText}`,
            newArc: null,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content__content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.book-sidebar__title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        [...element.querySelectorAll("p")]
            .filter((p) => p.textContent.includes("This novel has been translated by JPMTL.com"))
            .forEach((p) => p.remove());
        [...element.querySelectorAll("p")].forEach(this.removeWatermark);
        super.removeUnwantedElementsFromContentElement(element);
    }

    removeWatermark(paragraph: Element) {
        const rawText = paragraph.textContent ?? "";
        const text = rawText.substring(0, 80).toLowerCase();
        let index = text.indexOf("y");
        if (index === -1) {
            return;
        }
        const watermark = text.substring(0, index + 1).replace(/\s+/g, "");
        const watermarkLength = 21;
        if (watermark === "translatedby") {
            let count = 12;
            while (index < text.length) {
                if (text[++index] !== " ") {
                    if (++count === watermarkLength) {
                        paragraph.textContent = rawText.substring(index + 1);
                        return;
                    }
                }
            }
        }
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.chapter-content__title")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book-sidebar__cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.main-book__container")];
    }

    override cleanInformationNode(node: Element) {
        [...node.querySelectorAll("svg")].forEach((p) => p.remove());
        return node;
    }
}
