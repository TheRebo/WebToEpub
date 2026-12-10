import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface LightNovelWorldChapter {
    number: number | string;
    title: string;
}

interface LightNovelWorldChaptersResponse {
    chapters?: LightNovelWorldChapter[];
    has_more?: boolean;
}

parserFactory.register("lightnovelworld.org", () => new LightNovelWorldOrgParser());

export class LightNovelWorldOrgParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const url = dom.baseURI;
        const match = url.match(new RegExp("/novel/([^/]+)"));
        if (!match?.[1]) {
            throw new Error("Could not extract novel name from URL");
        }
        const novelName = match[1];
        return await this.getChapterUrlsFromApi(novelName);
    }

    async getChapterUrlsFromApi(novelName: string) {
        const baseUrl = `https://lightnovelworld.org/api/novel/${novelName}/chapters/`;
        const limit = 500; // max limit (more than 500 just defaults to 500)
        let offset = 0;
        const allChapters: Chapter[] = [];
        let hasMore = true;

        while (hasMore) {
            const apiUrl = `${baseUrl}?offset=${offset}&limit=${limit}`;
            const response = await HttpClient.fetchJson(apiUrl);
            const data = response.json as LightNovelWorldChaptersResponse;

            if (data.chapters) {
                const chapters = data.chapters.map((chapter) => ({
                    sourceUrl: `https://lightnovelworld.org/novel/${novelName}/chapter/${chapter.number}/`,
                    title: chapter.title,
                }));
                allChapters.push(...chapters);
            }

            hasMore = Boolean(data.has_more);
            offset += limit;
        }

        return allChapters;
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".novel-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".novel-author");
        const authorText = authorLabel?.textContent?.trim() ?? super.extractAuthor(dom) ?? "";
        // Remove "Author: " prefix if present
        return authorText.replace(/^Author:\s*/i, "");
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".genre-tags")];
        return tags.map((e) => (e.textContent ?? "").trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".summary-content")?.textContent?.trim();
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".novel-cover-container");
    }
}
