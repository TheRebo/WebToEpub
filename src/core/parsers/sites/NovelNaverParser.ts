import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { ImageCollector } from "../image-collector";

//dead url/ parser
parserFactory.register("novel.naver.com", () => new NovelNaverParser());

export class NovelNaverImageCollector extends ImageCollector {
    constructor() {
        super();
    }

    //  Ignore address of hyperlink that wraps an image tag
    override extractWrappingUrl(element: Element): string {
        const tagName = element.tagName.toLowerCase();
        const img =
            tagName === "img"
                ? (element as HTMLImageElement)
                : element.querySelector<HTMLImageElement>("img");
        return img?.src ?? "";
    }
}

export class NovelNaverParser extends Parser {
    constructor() {
        super(new NovelNaverImageCollector());
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const chapters = this.extractPartialChapterList(dom);
        const urlsOfTocPages = await this.extractTocPageUrls(dom);
        return await this.getChaptersFromAllTocPages(
            chapters,
            this.extractPartialChapterList,
            urlsOfTocPages,
            chapterUrlsUI,
        );
    }

    async extractTocPageUrls(dom: Document) {
        const found = new Set<string>();
        let urls = this.extractPartialTocPages(dom, found);
        let nextTocPageUrl: string | undefined;
        while (
            (nextTocPageUrl = dom.querySelector<HTMLAnchorElement>(
                "div.default_paging a.ico_next",
            )?.href) != null
        ) {
            dom = (await HttpClient.wrapFetch(nextTocPageUrl)).responseXML;
            urls = urls.concat(this.extractPartialTocPages(dom, found));
        }
        return urls;
    }

    extractPartialTocPages(dom: Document, found: Set<string>) {
        const urls = [...dom.querySelectorAll<HTMLAnchorElement>("div.default_paging a")]
            .map((l) => l.href)
            .filter((u) => !found.has(u));
        for (const u of urls) {
            found.add(u);
        }
        return urls;
    }

    extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("div.cont_sub > ul.list_type2");
        if (menu === null) {
            return [];
        }
        return [...menu.querySelectorAll("a")].map((a) => ({
            sourceUrl: a.href,
            title: a.querySelector("p.subj")?.textContent?.trim() ?? "",
        }));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.viewer_container");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2.book_title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.section_area_info");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#summaryText")];
    }
}
