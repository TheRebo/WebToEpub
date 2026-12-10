import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("transcendentaltls.com", () => new TranscendentalTlsParser());

interface TranscendentalChapterSummary {
    chapterNumber: number | string;
    title?: string;
    status?: { type?: string };
    isLocked?: boolean;
}

interface TranscendentalNovelDetailsResponse {
    chapters?: TranscendentalChapterSummary[];
}

interface TranscendentalChapterResponse {
    chapter: {
        title?: string;
        chapterNumber: number | string;
        content?: { html?: string };
    };
    novel: {
        name: string;
    };
}

export class TranscendentalTlsParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override async getChapterUrls(dom: Document) {
        // The table of contents uses tailscale css class names based on height,
        // so using them as css selectors will most likely break quickly. For
        // better stability, I'm creating the chapter urls from the api instead.
        const urlObj = new URL(dom.baseURI);
        const novelTag = urlObj.searchParams.get("novelTag");
        if (!novelTag) return [];

        const apiUrl = `https://transcendentaltls.com/api/general/novelDetails?novelTag=${novelTag}`;

        try {
            const response = await HttpClient.fetchJson<TranscendentalNovelDetailsResponse>(apiUrl);
            const { chapters = [] } = response.json;

            return (
                chapters
                    .filter((ch) => {
                        // Since the API highlights which chapters are available or
                        // locked, I chose to just filter the ones we can actually
                        // read
                        return ch.status?.type === "PUBLISHED" && !ch.isLocked;
                    })
                    .map((ch) => {
                        const chapterUrl = `https://transcendentaltls.com/novelDetails/chapter?novelTag=${novelTag}&chapterNumber=${ch.chapterNumber}`;

                        const cleanTitle =
                            ch.title && ch.title.trim() !== ""
                                ? `Chapter ${ch.chapterNumber} - ${ch.title.replace(/^—\s*/, "").trim()}`
                                : `Chapter ${ch.chapterNumber}`;

                        return {
                            sourceUrl: chapterUrl,
                            title: cleanTitle,
                            newArc: null,
                        };
                    })
                    // The API payload returns chapters inside reverse order (e.g.
                    // 315 down to 1) so I flipped it
                    .reverse()
            );
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            throw new Error(
                `TranscendentTLSParser aborted while generating TOC from API: ${message}`,
            );
        }
    }

    override async fetchChapter(url: string) {
        // Since the site uses CSR, I use the api to get the chapter content
        // instead
        const urlObj = new URL(url);
        const novelTag = urlObj.searchParams.get("novelTag");
        const chapterNumber = urlObj.searchParams.get("chapterNumber");

        if (!novelTag || !chapterNumber) {
            return super.fetchChapter(url);
        }

        const apiUrl = `https://transcendentaltls.com/api/general/chapter?novelTag=${novelTag}&chapterNumber=${chapterNumber}`;

        try {
            const response = await HttpClient.fetchJson<TranscendentalChapterResponse>(apiUrl);
            const { chapter, novel } = response.json;

            const chapterTitle =
                chapter.title || `${novel.name} - Chapter ${chapter.chapterNumber}`;
            const storyHtml = chapter.content?.html || "Failed to find content";

            const virtualHtml = `
                <html>
                    <body>
                        <h1 class="chapter-title">${chapterTitle}</h1>
                        <div class="chapter-content">${storyHtml}</div>
                    </body>
                </html>
            `;

            return util.sanitize(virtualHtml);
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            throw new Error(`TranscendentTLSParser aborted while fetching chapter: ${message}`);
        }
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".text-3xl");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".md\\:w-1\\/3 > div:nth-child(1)");
    }
}
