import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import type { ChapterLink } from "../../util/dom";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface AzureChroniclesAjaxConfig {
    nonce: string;
    ajaxUrl: string;
}

interface AzureChroniclesTocResponse {
    success?: boolean;
    data?: {
        max_pages: string;
        html: string;
    };
}

export const AZURE_CHRONICLES_AJAX_URL = "https://azurechronicles.com/wp-admin/admin-ajax.php";
export const AZURE_CHRONICLES_CHAPTER_PAGE_ACTION = "ac_novel_chapter_page";
export const AZURE_CHRONICLES_CHAPTER_LINK_SELECTOR = ".chapter-row a";
export const AZURE_CHRONICLES_COVER_IMAGE_SELECTOR = 'meta[property="og:image"]';

parserFactory.register("azurechronicles.com", () => new AzureChroniclesParser());

export class AzureChroniclesParser extends Parser {
    constructor() {
        super();

        this.minimumThrottle = 3000;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUi: TocProgress = NULL_TOC_PROGRESS) {
        const chapters: ChapterLink[] = [];

        const ajaxConfig = this.extractAjaxConfiguration(dom);
        const novelId = this.extractNovelId(dom);

        if (!ajaxConfig || !novelId) {
            throw new Error("Failed to read data necessary for calling TOC api");
        }

        let pageNumber = 1;
        let maxPages = 1;

        while (pageNumber <= maxPages) {
            const responseJson = await this.fetchTableOfContentsPage(
                ajaxConfig,
                novelId,
                pageNumber,
            );

            if (!responseJson?.success || !responseJson.data) {
                break;
            }

            maxPages = Number.parseInt(responseJson.data.max_pages, 10) || 1;

            const fragmentDom = new DOMParser().parseFromString(
                responseJson.data.html,
                "text/html",
            );
            const pageChapters = AzureChroniclesParser.extractChapterUrlsFromDom(fragmentDom);

            chapters.push(...pageChapters);
            chapterUrlsUi.showTocProgress(chapters);

            pageNumber++;
        }

        return chapters;
    }

    async fetchTableOfContentsPage(
        ajaxConfig: AzureChroniclesAjaxConfig,
        novelId: string,
        pageNumber: number,
    ): Promise<AzureChroniclesTocResponse> {
        const formData = new URLSearchParams({
            action: AZURE_CHRONICLES_CHAPTER_PAGE_ACTION,
            nonce: ajaxConfig.nonce,
            novel_id: novelId,
            chapter_page: pageNumber.toString(),
            order: "ASC",
            search: "",
        });

        const response = await HttpClient.fetchJson<AzureChroniclesTocResponse>(
            ajaxConfig.ajaxUrl,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                },
                body: formData.toString(),
            },
        );

        return response.json;
    }

    static extractChapterUrlsFromDom(dom: Document) {
        const links = [...dom.querySelectorAll(AZURE_CHRONICLES_CHAPTER_LINK_SELECTOR)];

        return links.map((a) => ({
            ...util.hyperLinkToChapter(a),
            isIncludeable: !a.hasAttribute("data-ac-locked"),
        }));
    }

    extractAjaxConfiguration(dom: Document) {
        for (const script of dom.querySelectorAll("script:not([src])")) {
            const text = script.textContent;
            if (!text.includes("window.acData")) continue;

            const nonce = text.match(/nonce:\s*['"]([^'"]+)['"]/)?.[1] ?? "";
            const ajaxUrl =
                text.match(/ajaxUrl:\s*['"]([^'"]+)['"]/)?.[1] ?? AZURE_CHRONICLES_AJAX_URL;

            return { nonce, ajaxUrl };
        }

        return null;
    }

    extractNovelId(dom: Document) {
        const ratingEl = dom.querySelector<HTMLElement>("#ac-inline-rating");
        if (ratingEl?.dataset.id) {
            return ratingEl.dataset.id;
        }

        const modalEl = dom.querySelector<HTMLElement>("#ac-tl-modal");
        if (modalEl?.dataset.postId) {
            return modalEl.dataset.postId;
        }

        const postClass = [...dom.body.classList].find((c) => c.startsWith("postid-"));
        if (postClass) {
            return postClass.replace("postid-", "");
        }

        return null;
    }

    override findContent(dom: Document) {
        return dom.querySelector("#ac-r-body") || dom.querySelector(".ac-reader-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("#ac-novel-title") || dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        const cover = dom.querySelector<HTMLMetaElement>(AZURE_CHRONICLES_COVER_IMAGE_SELECTOR);
        return cover?.content || null;
    }
}
