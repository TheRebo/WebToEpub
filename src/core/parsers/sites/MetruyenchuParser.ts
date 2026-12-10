import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface MeTruyenChuListChapResponse {
    data: string;
}

parserFactory.register("metruyenchuvn.com", () => new MeTruyenChuParser());

export class MeTruyenChuParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const chapters: Chapter[] = [];
        const bid = dom.querySelector<HTMLInputElement>("input[name='bid']")?.value;
        const baseUrl = "https://metruyenchuvn.com";
        let maxPage = 1;

        dom.querySelectorAll(".paging a[onclick]").forEach((a) => {
            const match = a.getAttribute("onclick")?.match(/page\(\d+,\s*(\d+)\)/);
            if (match?.[1]) {
                maxPage = Math.max(maxPage, parseInt(match[1], 10));
            }
        });

        if (bid && maxPage > 1) {
            for (let i = 1; i <= maxPage; i++) {
                try {
                    const json = (
                        await HttpClient.fetchJson<MeTruyenChuListChapResponse>(
                            `${baseUrl}/get/listchap/${bid}?page=${i}`,
                            {
                                headers: {
                                    "X-Requested-With": "XMLHttpRequest",
                                    Accept: "application/json",
                                },
                            },
                        )
                    ).json;
                    const sanitized = util.sanitize(json.data);
                    const tempDiv = sanitized.querySelector("div");

                    if (tempDiv) {
                        chapters.push(
                            ...Array.from(tempDiv.querySelectorAll("li a")).map((link) => ({
                                title: (link.textContent ?? "").trim(),
                                sourceUrl: new URL(link.getAttribute("href") ?? "", baseUrl).href,
                            })),
                        );
                    }
                } catch {
                    continue;
                }
            }
        } else {
            chapters.push(
                ...Array.from(dom.querySelectorAll("#chapter-list .clearfix ul li a")).map(
                    (link) => ({
                        title: (link.textContent ?? "").trim(),
                        sourceUrl: new URL(link.getAttribute("href") ?? "", baseUrl).href,
                    }),
                ),
            );
        }

        return chapters;
    }

    override extractTitleImpl(dom: Document) {
        return (
            dom.querySelector("h1[itemprop='name']")?.textContent?.trim() ||
            dom.querySelector(".chapter-title h1 a")?.textContent?.trim() ||
            super.extractTitleImpl(dom)
        );
    }

    override extractSubject(dom: Document) {
        return Array.from(dom.querySelectorAll(".li--genres a"))
            .map((g) => (g.textContent ?? "").trim())
            .join(", ");
    }

    override extractAuthor(dom: Document) {
        return (
            dom.querySelector("a[itemprop='author']")?.textContent?.trim() ||
            super.extractAuthor(dom)
        );
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".book-info-pic") || super.findCoverImageUrl(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2.current-chapter")?.textContent?.trim();
    }

    override findContent(dom: Document) {
        return dom.querySelector(".truyen");
    }
}
