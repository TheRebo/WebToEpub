import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface FenrirChaptersResponse {
    success?: boolean;
    data?: {
        all_chapters?: Array<{
            url: string;
            title: string;
        }>;
    };
}

interface FenrirNonceResponse {
    nonce?: string;
}

parserFactory.register("fenrirscans.com", () => new FenrirScansParser());

export class FenrirScansParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.novel-title-main");
    }

    override extractAuthor(dom: Document) {
        const authorLink = dom.querySelector("a.author-link");
        return authorLink
            ? (authorLink.textContent?.trim() ?? super.extractAuthor(dom))
            : super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel-cover-large");
    }

    override extractLanguage() {
        return "tr";
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        super.removeUnwantedElementsFromContentElement(element);
        const titleElement = element.querySelector("h3.chapter-title, h4.chapter-title");
        if (titleElement) {
            titleElement.remove();
        }
    }

    override async getChapterUrls(dom: Document) {
        const chapters: Chapter[] = [];

        const paginationNav = dom.querySelector("div.chapters-pagination-nav");
        if (!paginationNav) {
            throw new Error("Unable to find chapter list on page.");
        }

        const novelId = paginationNav.getAttribute("data-novel-id") ?? "";
        const totalChapters = parseInt(paginationNav.getAttribute("data-total") ?? "0");
        const perPage = 100;

        const nonce = this.extractNonce(dom);
        if (!nonce) {
            throw new Error("Unable to find starlab_ajax nonce.");
        }

        const totalPages = Math.ceil(totalChapters / perPage);

        for (let page = 1; page <= totalPages; page++) {
            try {
                const body = new URLSearchParams({
                    action: "load_all_chapters",
                    novel_id: novelId,
                    page: String(page),
                    per_page: String(perPage),
                    sort_order: "oldest",
                    nonce: nonce,
                });

                const xhr = await HttpClient.wrapFetch(
                    "https://fenrirscans.com/wp-admin/admin-ajax.php",
                    {
                        fetchOptions: {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                                "X-Requested-With": "XMLHttpRequest",
                            },
                            credentials: "include",
                            body: body.toString(),
                        },
                    },
                );

                const responseText = xhr.text;
                if (!responseText || responseText.trim() === "-1") {
                    break;
                }

                let responseJson: FenrirChaptersResponse;
                try {
                    responseJson = JSON.parse(responseText) as FenrirChaptersResponse;
                } catch (_e) {
                    continue;
                }

                if (responseJson.success && responseJson.data?.all_chapters) {
                    for (const chapter of responseJson.data.all_chapters) {
                        chapters.push({
                            sourceUrl: chapter.url,
                            title: chapter.title,
                        });
                    }
                }

                if (page < totalPages) {
                    await new Promise((resolve) => setTimeout(resolve, 500));
                }
            } catch (_error) {
                // ignore failed page continue with next one
            }
        }

        return chapters;
    }

    extractNonce(dom: Document) {
        const ajaxScript = dom.querySelector("#starlab-main-js-extra");
        if (!ajaxScript) {
            return null;
        }
        const match = (ajaxScript.textContent ?? "").match(/var\s+starlab_ajax\s*=\s*(\{.*?\});/);
        if (!match?.[1]) {
            return null;
        }
        try {
            return (JSON.parse(match[1]) as FenrirNonceResponse).nonce ?? null;
        } catch (_e) {
            return null;
        }
    }
}
