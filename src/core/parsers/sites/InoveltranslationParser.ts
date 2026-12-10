import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("inoveltranslation.com", () => new InoveltranslationParser());

export class InoveltranslationParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [
            ...dom.querySelectorAll(
                "section[class^='styles_chapter_list'] div:has(>a):not(:has(> div))",
            ),
        ]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: Element) {
        const a = link.querySelector("a");

        return {
            sourceUrl: a?.href ?? "",
            title: a?.textContent ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("section[data-sentry-component='RichText']");
    }

    override preprocessRawDom(webPageDom: Document) {
        // notes can preceed content.  Move them into content
        const notes = [...webPageDom.body.querySelectorAll("div.rounded-xl")];
        if (0 < notes.length) {
            notes.forEach((n) => n.remove());
            const content = this.findContent(webPageDom);
            if (content) {
                const footnoteTitle = webPageDom.createElement("h2");
                footnoteTitle.appendChild(webPageDom.createTextNode("Author Notes"));
                content.appendChild(footnoteTitle);
                notes.forEach((n) => content.appendChild(n));
            }
        }
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "article");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [
            ...dom.querySelectorAll("section[class^='styles_details_container'] dl:last-child"),
        ];
    }
}
