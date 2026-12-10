import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("mimihui.com", () => new MimihuiParser());

export class MimihuiParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.querySelector<HTMLAnchorElement>(".chapter-more a")?.href;
        if (!tocUrl) {
            return [];
        }

        const tocPage = (await HttpClient.wrapFetch(tocUrl)).responseXML;

        const menu = [...tocPage.querySelectorAll<HTMLAnchorElement>(".chapter-list a")];

        return menu.map(MimihuiParser.linkToChapter);
    }

    static linkToChapter(link: HTMLAnchorElement) {
        let title = (link.textContent ?? "").trim();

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

    override extractSubject(dom: Document) {
        const genres = [...dom.querySelectorAll(".info > dl:nth-child(4) > dd a")];
        const tags = [...dom.querySelectorAll(".info > dl:nth-child(5) > dd a")];
        return [...genres, ...tags].map((e) => e.textContent).join(", ");
    }

    override findContent(dom: Document) {
        return dom.querySelector(".content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".cover");
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang") ?? undefined;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".info > h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".info > dl:nth-child(2) > dd");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".desc > p")?.textContent?.trim();
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".info")];
    }
}
