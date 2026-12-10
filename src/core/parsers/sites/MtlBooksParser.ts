import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface MtlBooksChapterItem {
    chapter_slug: string;
    chapter_title: string;
}

interface MtlBooksTocResponse {
    result: {
        total_chapters: number;
        pagination: {
            limit: number;
        };
        chapter_lists: MtlBooksChapterItem[];
    };
}

interface MtlBooksChapterReadResponse {
    result: {
        chapter: {
            chapter_title?: string;
            content: string;
        };
    };
}

interface MtlBooksTag {
    textContent?: string;
}

interface MtlBooksNovelResponse {
    result: {
        name: string;
        description: string;
        thumbnail: string;
        genres: MtlBooksTag[];
        tags: MtlBooksTag[];
    };
}

parserFactory.register("mtlbooks.com", () => new MtlBooksParser());

export class MtlBooksParser extends Parser {
    title: string = "";
    description: string = "";
    img: string = "";
    genres: MtlBooksTag[] = [];
    tags: MtlBooksTag[] = [];

    constructor() {
        super();
        //Optional Parameters:

        /*
        // Minimum delay (in ms) between page requests. Useful for 403 error prevention.
        // If the sites this parser accesses throttles requests or uses cloudflare, it is recommended to set this.
        this.minimumThrottle = 3000;
        */
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const novelSlug = new URL(dom.baseURI).pathname.split("/")[2] ?? "";
        let rawJson = await this.fetchToc(novelSlug, 1);
        const chapterList = this.restructureJsonTocList(rawJson, novelSlug);
        const maxChapter = Math.ceil(
            rawJson.result.total_chapters / rawJson.result.pagination.limit,
        );

        chapterUrlsUI.showTocProgress(chapterList);

        for (let i = 2; i <= maxChapter; i++) {
            rawJson = await this.fetchToc(novelSlug, i);
            const partial = this.restructureJsonTocList(rawJson, novelSlug);
            chapterUrlsUI.showTocProgress(partial);
            chapterList.push(...partial);
        }

        return chapterList;
    }

    fetchOptions(payload: Record<string, unknown>) {
        return {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        };
    }

    async fetchToc(slug: string, iteration: number): Promise<MtlBooksTocResponse> {
        const apiUrl = "https://alpha.mtlbooks.com/api/v1/chapters/list";

        const payload = {
            novel_slug: slug,
            page: iteration,
            order: "ASC",
        };

        return (await HttpClient.fetchJson<MtlBooksTocResponse>(apiUrl, this.fetchOptions(payload)))
            .json;
    }

    restructureJsonTocList(json: MtlBooksTocResponse, novelSlug: string) {
        const list = json.result.chapter_lists;
        return list.map(({ chapter_slug, chapter_title }) => ({
            // replace slug with full URL
            sourceUrl: `https://mtlbooks.com/novel/${novelSlug}/${chapter_slug}`,
            title: chapter_title,
        }));
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    jsonToHtml(url: string, apiJson: MtlBooksChapterReadResponse) {
        const chapter = apiJson.result.chapter;
        const newDoc = Parser.makeEmptyDocForContent(url);
        if (chapter.chapter_title) {
            this.appendElement(newDoc, "h1", chapter.chapter_title);
        }

        const paragraphs = chapter.content
            .split(/\r?\n/)
            .map((p) => p.trim())
            .filter((p) => !util.isNullOrEmpty(p));

        for (const text of paragraphs) {
            this.appendElement(newDoc, "p", text);
        }

        return newDoc.dom;
    }

    appendElement(newDoc: { dom: Document; content: Element }, tag: string, text: string) {
        const el = newDoc.dom.createElement(tag);
        el.textContent = text; // safe even if text has <, >, quotes, etc.
        newDoc.content.appendChild(el);
    }

    override extractTitleImpl() {
        return this.title;
    }

    override async loadEpubMetaInfo(dom: Document) {
        const slug = new URL(dom.baseURI).pathname.split("/");
        const apiUrl = `https://alpha.mtlbooks.com/api/v1/novels/${slug[2]}`;

        const data = (await HttpClient.fetchJson<MtlBooksNovelResponse>(apiUrl)).json.result;
        this.title = data.name;
        this.description = data.description;
        this.img = data.thumbnail;
        this.genres = data.genres;
        this.tags = data.tags;
        return;
    }

    // Genre of the story
    override extractSubject() {
        const genres = this.genres || [];
        const tags = this.tags || [];
        return [...genres, ...tags].map((e) => e.textContent).join(", ");
    }

    override extractDescription() {
        if (util.isNullOrEmpty(this.description)) {
            return "";
        }
        const text = this.description.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
        return text;
    }

    override findCoverImageUrl() {
        const imgUrl = `https://wsrv.nl/?url=https://cdn.mtlbooks.com/poster/${this.img}&w=300&h=400&fit=cover&output=jpg&maxage=3M`;
        return imgUrl;
    }

    // Optional, supply if need to chase hyperlinks in page to get all chapter content
    // or site can send challenge pages for some chapters

    override async fetchChapter(url: string) {
        const u = new URL(url);
        const parts = u.pathname.split("/").filter(Boolean);

        const novelSlug = parts[1];
        const chapterSlug = parts[2];
        const payload = {
            novel_slug: novelSlug,
            chapter_slug: chapterSlug,
        };
        const apiUrl = "https://alpha.mtlbooks.com/api/v1/chapters/read";
        const json = (
            await HttpClient.fetchJson<MtlBooksChapterReadResponse>(
                apiUrl,
                this.fetchOptions(payload),
            )
        ).json;
        return this.jsonToHtml(url, json);
    }
}
