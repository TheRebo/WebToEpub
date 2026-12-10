import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("lightnovelbox.com", () => new LightnovelboxParser());

interface LightnovelboxChaptersResponse {
    chapters: string;
}

export class LightnovelboxParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let links = [...dom.querySelectorAll<HTMLAnchorElement>("ul.chapter-list a")];
        let chapters = LightnovelboxParser.linksToChapters(links);
        const urls = LightnovelboxParser.getUrlsOfTocPages(dom);
        for (const url of urls) {
            const rawDom = (await HttpClient.fetchJson<LightnovelboxChaptersResponse>(url)).json
                .chapters;
            links = [...util.sanitize(rawDom).querySelectorAll<HTMLAnchorElement>("a")];
            const partialList = LightnovelboxParser.linksToChapters(links);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    static getUrlsOfTocPages(dom: Document) {
        const ids = [...dom.querySelectorAll("div.pagination-container a[id]")].map((a) =>
            parseInt(a.id),
        );
        const last = Math.max(...ids);
        const urls = [];
        if (last !== null) {
            const name = new URL(dom.baseURI).pathname.split("/").pop();
            const prefix = `https://lightnovelbox.com/api/novels/${name}/chapters?page=`;
            for (let i = 2; i <= last; ++i) {
                urls.push(prefix + i);
            }
        }
        return urls;
    }

    static linksToChapters(links: HTMLAnchorElement[]) {
        return links.map((link) => ({
            sourceUrl: "https://lightnovelbox.com" + new URL(link.href).pathname,
            title: (link.querySelector(".chapter-title")?.textContent ?? "").trim(),
        }));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter__content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.main-head h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "figure.cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.summary")];
    }
}
