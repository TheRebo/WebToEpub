import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";

interface WattpadVnListResponse {
    data: string;
}

parserFactory.register("wattpad.com.vn", () => new WattpadVNParser());
HttpClient.blockedSites.add("wattpad.com");

export class WattpadVNParser extends Parser {
    novelId: string | null = null;

    constructor() {
        super();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }
    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        this.extractNovelId(dom);
        let chapters: Chapter[] = [];
        let page = 1;
        let maxPages = 1;
        while (page <= maxPages) {
            const url = `https://wattpad.com.vn/get/listchap/${this.novelId}?page=${page}`;
            const options = {
                headers: {
                    "X-Requested-With": "XMLHttpRequest",
                },
            };
            const json = (await HttpClient.fetchJson<WattpadVnListResponse>(url, options)).json;
            const html = json.data;
            const tempDom = new DOMParser().parseFromString(html, "text/html");
            const partialChapters: { sourceUrl: string; title: string }[] = [];
            const uls = tempDom.querySelectorAll("ul");
            for (const ul of uls) {
                const links = ul.querySelectorAll("a");
                for (const a of links) {
                    const href = a.getAttribute("href");
                    if (!href) {
                        continue;
                    }
                    const fullUrl = new URL(href, dom.baseURI).href;
                    partialChapters.push({
                        sourceUrl: fullUrl,
                        title: a.textContent.trim(),
                    });
                }
            }
            chapterUrlsUI.showTocProgress(partialChapters);
            chapters = chapters.concat(partialChapters);
            if (page === 1) {
                maxPages = this.extractMaxPages(tempDom);
            }
            page++;
            await this.rateLimitDelay();
        }
        return chapters;
    }

    extractNovelId(dom: Document) {
        const input = dom.querySelector<HTMLInputElement>(".findchap > input:nth-child(2)");
        this.novelId = input?.value ?? null;
    }

    extractMaxPages(tempDom: Document) {
        const paging = tempDom.querySelector(".paging");
        if (!paging) return 1;
        const links = paging.querySelectorAll("a");
        let max = 1;
        for (const a of links) {
            const onclick = a.getAttribute("onclick");
            if (onclick) {
                const match = onclick.match(/page\(\d+,(\d+)\)/);
                if (match) {
                    max = Math.max(max, parseInt(match[1] ?? "1"));
                }
            }
        }
        return max;
    }

    override findContent(dom: Document) {
        return dom.querySelector(".truyen");
    }
    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".mRightCol > h1:nth-child(1)");
    }
    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(
            ".book-info-text > ul:nth-child(1) > li:nth-child(1) > a:nth-child(2)",
        );
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang") ?? null;
    }
    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".li--genres > a:nth-child(2)")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }
    override extractDescription(dom: Document) {
        return dom.querySelector(".intro")?.textContent.trim() ?? "";
    }
    override findChapterTitle(dom: Document) {
        return dom.querySelector(".current-chapter > a:nth-child(1)");
    }
    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".book-3d");
    }
}
