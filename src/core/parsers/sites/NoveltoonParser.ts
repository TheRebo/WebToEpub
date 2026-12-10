import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("noveltoon.mobi", () => new NoveltoonParser());

export class NoveltoonParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("a.episodes-info-a-item")].map((a) =>
            NoveltoonParser.ToChapterInfo(a),
        );
    }

    static ToChapterInfo(link: HTMLAnchorElement) {
        const title =
            (link.querySelector(".episode-item-num")?.textContent ?? "").trim() +
            " " +
            (link.querySelector(".episode-item-title")?.textContent ?? "").trim();
        return {
            sourceUrl: link.href,
            title: title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.watch-chapter-detail");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.detail-title");
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector("p.detail-author")?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("p.watch-chapter-title")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.detail-top-right");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.detail-desc")];
    }
}
