import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("m.qqxs.vip", () => new QqxsParser());

export class QqxsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocUrl = dom.querySelector<HTMLAnchorElement>("a.btn_toBookShelf")?.href;
        if (tocUrl) {
            dom = (await HttpClient.wrapFetch(tocUrl)).responseXML;
        }

        const tocPage1chapters = this.extractPartialChapterList(dom);
        const urlsOfTocPages = this.getUrlsOfTocPages(dom);
        return await this.getChaptersFromAllTocPages(
            tocPage1chapters,
            this.extractPartialChapterList,
            urlsOfTocPages,
            chapterUrlsUI,
        );
    }

    extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("#chapterlist p a")].map((a) => util.hyperLinkToChapter(a));
    }

    getUrlsOfTocPages(dom: Document) {
        return [...dom.querySelectorAll("option")].map((o) => "https://m.qqxs.vip/" + o.value);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("span.title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#nr_title");
    }

    override async fetchChapter(url: string) {
        const newDoc = (await HttpClient.wrapFetch(url)).responseXML;
        const content = this.findContent(newDoc);
        let nextPageUrl = this.findNextPageUrl(newDoc);
        while (nextPageUrl != null) {
            const dom = (await HttpClient.wrapFetch(nextPageUrl)).responseXML;
            const nextContent = this.findContent(dom);
            if (content && nextContent) {
                content.appendChild(nextContent);
            }
            nextPageUrl = this.findNextPageUrl(dom);
        }
        if (content) {
            this.fixImages(content);
        }
        return newDoc;
    }

    findNextPageUrl(dom: Document) {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("p.Readpage a.p4")].filter((a) =>
            a.href.includes("-"),
        );
        return links[0]?.href;
    }

    fixImages(element: Element) {
        const images = [...element.querySelectorAll("img")];
        for (const i of images) {
            if (i.src.includes("juhao.png")) {
                i.remove();
            } else if (i.src.includes("gantanhao.png")) {
                i.replaceWith("!");
            } else if (i.src.includes("douhao.png")) {
                i.replaceWith(",");
            } else if (i.src.includes("wenhao.png")) {
                i.replaceWith("?");
            }
        }
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".synopsisArea");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("p.review")];
    }
}
