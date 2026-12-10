import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("moonquill.com", () => new MoonqQillParser());

export class MoonqQillParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div#toc div.card-body div.col-1")].map((d) =>
            MoonqQillParser.divToChapter(d),
        );
    }

    static divToChapter(div: Element) {
        const link = div.querySelector<HTMLAnchorElement>("a");
        const title = div.nextElementSibling?.querySelector("a")?.textContent.trim() ?? "";
        return {
            sourceUrl: link?.href ?? "",
            title: (link?.textContent.trim().replace("#", "") ?? "") + ": " + title,
            newArc: null,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.card-header-title");
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        this.uncommentStoryText(content);
    }

    uncommentStoryText(content: Element) {
        const comments = [...content.childNodes].filter(
            (n): n is Comment => n.nodeType === Node.COMMENT_NODE,
        );
        for (const comment of comments) {
            const newDom = util.sanitize("<article>" + comment.data + "</article>");
            const newHtml = newDom.querySelector("article");
            if (newHtml !== null) {
                content.appendChild(newHtml);
            }
            break;
        }
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.main-content");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#syn div.card-body")];
    }
}
