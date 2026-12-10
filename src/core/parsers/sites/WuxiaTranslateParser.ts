import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

interface WuxiaTranslateNovelRow {
    id: number | string;
    title: string;
    author: string;
    cover_image?: string;
}

interface WuxiaTranslateNovelData extends WuxiaTranslateNovelRow {
    slug: string;
}

interface WuxiaTranslateChapterRow {
    id: number | string;
    title: string;
    sort_order: number;
}

interface WuxiaTranslateChapterContent {
    content?: string;
}

parserFactory.register("wuxiatranslate.com", () => new WuxiaTranslateParser());

export class WuxiaTranslateParser extends Parser {
    apiKey: string = "";
    apiBase: string = "";
    novelData: WuxiaTranslateNovelData | null = null;

    constructor() {
        super();
        this.minimumThrottle = 500;
        this.apiKey = "sb_publishable_rs7n1XJd6XdyQQGZjggufQ_lnDleqqr";
        this.apiBase = "https://efrkglhpnooqmqhwfkfb.supabase.co/rest/v1";
        this.novelData = null;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = [...dom.querySelectorAll("span")].find(
            (span) => (span.textContent ?? "").trim() === "Author:",
        );
        const authorValue = authorLabel?.nextElementSibling;
        return authorValue ? (authorValue.textContent ?? "").trim() : super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        const coverImg = [...dom.querySelectorAll("img")].find(
            (img) => img.src.includes("supabase.co/storage") && img.src.includes("novel-covers"),
        );
        return coverImg ? coverImg.src : super.findCoverImageUrl(dom);
    }

    extractSlug(dom: { baseURI: string }): string {
        const match = dom.baseURI.match(/\/series\/([^/?#]+)/);
        if (!match?.[1]) {
            throw new Error("Unable to find novel slug in url.");
        }
        return match[1];
    }

    async fetchSupabaseGet<T>(path: string): Promise<T> {
        const response = await fetch(`${this.apiBase}${path}`, {
            headers: {
                apikey: this.apiKey,
            },
        });
        if (!response.ok) {
            throw new Error("api error " + response.status + " for " + path);
        }
        return response.json() as Promise<T>;
    }

    async fetchSupabaseRpc<T>(functionName: string, body: Record<string, unknown>): Promise<T> {
        const response = await fetch(`${this.apiBase}/rpc/${functionName}`, {
            method: "POST",
            headers: {
                apikey: this.apiKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        if (!response.ok) {
            throw new Error("rpc error " + response.status + " for " + functionName);
        }
        return response.json() as Promise<T>;
    }

    async fetchNovelData(dom: { baseURI: string }): Promise<WuxiaTranslateNovelData> {
        if (this.novelData) {
            return this.novelData;
        }
        const slug = this.extractSlug(dom);
        const novels = await this.fetchSupabaseGet<WuxiaTranslateNovelRow[]>(
            `/novels?select=id,title,author,cover_image&slug=eq.${encodeURIComponent(slug)}&publish_status=eq.Published`,
        );
        const firstNovel = Array.isArray(novels) ? novels[0] : undefined;
        if (!firstNovel) {
            throw new Error("Unable to find novel data for slug " + slug);
        }
        this.novelData = { slug: slug, ...firstNovel };
        return this.novelData;
    }

    override async getChapterUrls(dom: Document) {
        const novelData = await this.fetchNovelData(dom);

        const chapters = await this.fetchSupabaseGet<WuxiaTranslateChapterRow[]>(
            `/chapters?select=id,title,sort_order&novel_id=eq.${novelData.id}`,
        );
        if (!Array.isArray(chapters)) {
            throw new Error("unexpected chapter response.");
        }

        chapters.sort((a, b) => a.sort_order - b.sort_order);

        return chapters.map((chapter) => ({
            sourceUrl: `https://wuxiatranslate.com/series/${novelData.slug}/chapter-${chapter.sort_order}`,
            title: chapter.title,
        }));
    }

    extractChapterSlug(url: string): string {
        const match = url.match(/\/series\/[^/]+\/([^/?#]+)/);
        if (!match?.[1]) {
            throw new Error("unable to find chapter slug in " + url);
        }
        return match[1];
    }

    override async fetchChapter(url: string) {
        const novelData = await this.fetchNovelData({ baseURI: url });
        const chapterSlug = this.extractChapterSlug(url);

        const result = await this.fetchSupabaseRpc<
            WuxiaTranslateChapterContent | WuxiaTranslateChapterContent[]
        >("get_chapter_by_slug", {
            p_novel_slug: novelData.slug,
            p_chapter_slug: chapterSlug,
        });

        const chapterData = Array.isArray(result) ? result[0] : result;
        if (!chapterData || !chapterData.content) {
            throw new Error("unexpected chapter response for " + url);
        }

        const newDoc = Parser.makeEmptyDocForContent(url);
        const content = util.sanitize(chapterData.content);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const emptyParagraphs = [...element.querySelectorAll("p")].filter((p) => {
            const text = (p.textContent ?? "").replace(/\u00A0/g, "").trim();
            return text === "";
        });
        util.removeElements(emptyParagraphs);
        super.removeUnwantedElementsFromContentElement(element);
    }
}
