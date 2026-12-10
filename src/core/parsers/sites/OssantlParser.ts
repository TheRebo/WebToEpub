import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("ossantl.com", () => new OssantlParser());

export class OssantlParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.eplister a")].map((a) =>
            this.linkToChapter(a),
        );
    }

    linkToChapter(link: HTMLAnchorElement) {
        const title = this.concatTextContent(link, ".epl-num, .epl-title");
        return {
            sourceUrl: link.href,
            title: title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override findChapterTitle(dom: Document) {
        return this.concatTextContent(dom, "h1.entry-title, div.cat-series");
    }

    concatTextContent(element: ParentNode, selector: string) {
        return [...element.querySelectorAll(selector)].map((e) => e.textContent.trim()).join(" ");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.thumb");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.entry-content")];
    }
}
