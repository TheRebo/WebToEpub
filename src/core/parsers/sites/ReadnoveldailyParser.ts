import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url
parserFactory.register("readnoveldaily.com", () => new ReadnoveldailyParser());
parserFactory.register("allnovelbook.com", () => new ReadnoveldailyParser());

export class ReadnoveldailyParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            this.extractPartialChapterList,
            this.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    getUrlsOfTocPages(dom: Document) {
        const urls: string[] = [];
        const paginateUrls = [
            ...dom.querySelectorAll<HTMLAnchorElement>("ul.pagination li a:not([rel])"),
        ];
        const lastLink = paginateUrls.pop();
        if (lastLink) {
            const url = new URL(lastLink.href);
            const maxPage = parseInt(url.searchParams.get("page") ?? "0", 10);
            for (let i = 2; i <= maxPage; ++i) {
                url.searchParams.set("page", i.toString());
                urls.push(url.href);
            }
        }
        return urls;
    }

    extractPartialChapterList(dom: Document) {
        const menu = [...dom.querySelectorAll("#viewchapter .row a")];
        return menu.map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    isHTMLUnknownElement(element: Element) {
        return element instanceof HTMLUnknownElement;
    }
    //removes the watermark that is wraped in custom xml tag -> no valid HTML tag
    removeUnknownElement(element: Element) {
        for (const node of element.childNodes) {
            if (node instanceof Element) {
                if (this.isHTMLUnknownElement(node)) {
                    node.remove();
                } else {
                    this.removeUnknownElement(node);
                }
            }
        }
    }

    override removeUnwantedElementsFromContentElement(content: Element) {
        util.removeElements(content.querySelectorAll("div.box-ads"));
        this.removeUnknownElement(content);
        super.removeUnwantedElementsFromContentElement(content);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div.fiction-info span.tags .label")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".detail-post h2");
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector(".author a")?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".book");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".m-desc .inner")];
    }
}
