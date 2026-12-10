import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("queenrosenovel.blogspot.com", () => new QueenrosenovelblogspotParser());

export class QueenrosenovelblogspotParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.epcheck li a")]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector(".chapternum")?.textContent ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.Novel");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("header h1");
    }

    override findChapterTitle(dom: Document) {
        const title = dom.querySelector("h1");
        if (title) {
            util.removeChildElementsMatchingSelector(title, "script");
        }
        return title;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "figure");
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        const script = content?.querySelector("script")?.textContent;
        if (!content || !script) {
            return;
        }
        const html = script.substring(script.indexOf("`") + 1, script.length - 1);
        const doc = util.sanitize("<div id='start'>" + html + "</div>");
        const startDiv = doc.querySelector("div#start");
        if (startDiv) {
            content.appendChild(startDiv);
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#synopsis")];
    }
}
