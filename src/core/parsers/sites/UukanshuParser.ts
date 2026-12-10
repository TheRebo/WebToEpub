import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("uukanshu.cc", () => new UukanshuParser());

export class UukanshuParser extends Parser {
    constructor() {
        super();
    }

    /**
     * @override
     * @param { Document } dom
     */
    override async getChapterUrls(dom: Document) {
        /** @type { NodeListOf<HTMLAnchorElement> } */
        const anchors = dom.querySelectorAll("#list-chapterAll div a");

        return Array.from(anchors, (anchor) => util.hyperLinkToChapter(anchor));
    }

    /**
     * @override
     * @param { Document } dom
     */
    override findContent(dom: Document) {
        return dom.querySelector("div.readcotent");
    }

    /**
     * @override
     * @param { Document } dom
     */
    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.pt10");
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractTitleImpl(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("meta[property='og:title")?.content ?? null;
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractDescription(dom: Document) {
        return dom
            .querySelector<HTMLMetaElement>("meta[property='og:description")
            ?.content?.replace(/<span.*?>/, "");
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractSubject(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("meta[property='og:novel:category")?.content;
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractAuthor(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("meta[property='og:novel:author")?.content;
    }

    /**
     * @override
     */
    override extractLanguage() {
        return "zh";
    }

    /**
     * @override
     * @param { Document } dom
     */
    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("meta[property='og:image']")?.content ?? null;
    }
}
