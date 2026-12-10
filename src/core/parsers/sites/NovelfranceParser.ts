import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NovelfranceChapter {
    slug: string;
    chapterNumber: number;
    title: string;
}

interface NovelfranceChaptersResponse {
    hasMore: boolean;
    skip: number;
    take: number;
    chapters: NovelfranceChapter[];
}

parserFactory.register("novelfrance.fr", () => new NovelfranceParser());

export class NovelfranceParser extends Parser {
    constructor() {
        super();
    }

    /**
     * @override
     * @param { Document } dom
     * @param { ChapterUrlsUI } chapterUrlsUI
     */
    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const name = /\/(?<name>[^/]+)\/?(?:\?|$)/.exec(dom.baseURI)?.groups?.["name"];

        if (!name) return null;

        const found: { sourceUrl: string; title: string }[] = [];

        let hasMore = true;
        let current = 0;

        while (hasMore) {
            await this.rateLimitDelay();

            const partial = (
                await HttpClient.fetchJson<NovelfranceChaptersResponse>(
                    // Take is arbitrary large number as API limits it.
                    `https://novelfrance.fr/api/chapters/${name}?skip=${current}&take=69420`,
                )
            ).json;

            hasMore = partial.hasMore;
            current = partial.skip + partial.take;

            found.push(
                ...partial.chapters.map((chapter) => ({
                    sourceUrl: `https://novelfrance.fr/novel/${name}/${chapter.slug}`,
                    title: `Chapitre ${chapter.chapterNumber}: ${chapter.title}`,
                })),
            );

            chapterUrlsUI.showTocProgress(found);
        }

        return found;
    }

    /**
     * @override
     * @param { Document } dom
     */
    override findContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    /**
     * @override
     * @param { Document } dom
     */
    override findChapterTitle(dom: Document) {
        const container = dom.querySelector("article:has(.chapter-content) > header")?.children;

        if (!container) return null;

        return Array.from(container, (node) => node.textContent).join(": ");
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractTitleImpl(dom: Document) {
        return dom
            .querySelector<HTMLMetaElement>("meta[property='og:title']")
            ?.content?.replace(/\s*\|\s*NovelFrance\s*$/, "")
            ?.trim();
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractAuthor(dom: Document) {
        /** @type { HTMLMetaElement | null } */
        return (
            dom.querySelector<HTMLMetaElement>("meta[name='og:book:author']")?.content ??
            super.extractAuthor()
        );
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractSubject(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("meta[name='og:book:tag']")?.content;
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractDescription(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("meta[property='og:description']")?.content;
    }

    /**
     * @override
     * @param { Document } dom
     */
    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("meta[property='og:image']")?.content ?? null;
    }
}
