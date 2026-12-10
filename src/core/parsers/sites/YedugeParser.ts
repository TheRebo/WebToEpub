import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("yeduge.com", () => new YedugeParser());

export class YedugeParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = [...dom.querySelectorAll<HTMLAnchorElement>(".chapter-list a")];

        return menu.map(YedugeParser.linkToChapter);
    }

    static linkToChapter(link: HTMLAnchorElement) {
        let title = link.textContent.trim();

        const isIncludeable = !title.endsWith("VIP");

        if (title.endsWith("VIP")) {
            title = title.slice(0, -3).trim();
        } else if (title.endsWith("免费")) {
            title = title.slice(0, -2).trim();
        }

        return {
            sourceUrl: link.href,
            title: title,
            isIncludeable: isIncludeable,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector(".content");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "lock");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".cover");
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang") ?? null;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".info > h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".info > p:nth-child(2)");
        return authorLabel?.textContent.replace("作者：", "").trim() ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const genres = [...dom.querySelectorAll(".info > p:nth-child(4) a")];
        const tags = [...dom.querySelectorAll(".info > p:nth-child(5) a")];
        return [...genres, ...tags].map((e) => e.textContent).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".desc")?.textContent.trim() ?? "";
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".novel")];
    }
}
