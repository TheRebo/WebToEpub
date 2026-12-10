import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface KKPNovelRef {
    slug?: string;
}

interface KKPChapterItem {
    id: string | number;
    slug: string;
    title: string;
    is_locked?: boolean;
    user_has_access?: boolean;
    sort_order: number;
    volume?: number;
}

interface KKPVolume {
    id: string | number;
    title: string;
    chapters?: KKPChapterItem[];
}

interface KKPPagination {
    last_page?: number;
}

interface KKPDataPayload {
    slug?: string;
    title?: string;
    description?: string;
    author_name?: string;
    author_user_name?: string;
    featured_image_key?: string;
    content?: string;
    is_locked?: boolean;
    user_has_access?: boolean;
    novel?: KKPNovelRef;
    volumes?: KKPVolume[];
    chapters_pagination?: KKPPagination;
}

interface KKPApiResponse {
    data?: KKPDataPayload;
}

parserFactory.register(
    "konkon.ink",
    () => new KonkonKuupressParser("https://konkon.ink", "https://api-k.konkon.ink", "Konkon"),
);
parserFactory.register(
    "kuupress.com",
    () =>
        new KonkonKuupressParser("https://kuupress.com", "https://api-kp.kuupress.com", "Kuupress"),
);

export class KKPFetchCache {
    cache: Record<string, KKPApiResponse> = {};
    siteUrl: string;
    apiUrl: string;

    constructor(siteUrl: string, apiUrl: string) {
        this.cache = {};
        this.siteUrl = siteUrl;
        this.apiUrl = apiUrl;
    }

    async fetch(url: string | URL): Promise<KKPApiResponse> {
        const urlStr = url.toString();
        // If we already have it, return the cached value
        if (this.cache[urlStr]) return this.cache[urlStr];
        // Apply "Origin" header (without it, the backend won't let us get chapters the user unlocks)
        await HttpClient.setDeclarativeNetRequestRules([
            {
                id: 1,
                priority: 1,
                action: {
                    type: "modifyHeaders",
                    requestHeaders: [
                        {
                            header: "Origin",
                            operation: "set",
                            value: this.siteUrl,
                        },
                    ],
                },
                condition: {
                    requestDomains: [new URL(this.apiUrl).hostname],
                    resourceTypes: ["xmlhttprequest"],
                },
            },
        ]);
        const contents = (await HttpClient.fetchJson<KKPApiResponse>(urlStr)).json;
        this.cache[urlStr] = contents;
        return contents;
    }
}

export class KonkonKuupressParser extends Parser {
    siteUrl: string;
    apiUrl: string;
    publisher: string;
    fetchCache: KKPFetchCache;
    novelUrl: string = "";
    novelTitle: string = "";
    noveldata: KKPDataPayload | null = null;

    constructor(siteUrl: string, apiUrl: string, publisher: string) {
        super();
        this.siteUrl = siteUrl;
        this.apiUrl = apiUrl;
        this.publisher = publisher;
        this.fetchCache = new KKPFetchCache(siteUrl, apiUrl);
    }

    dispatchOnChapterOrNovel<T>(
        url: string,
        chapterBranch: (apiUrl: URL) => T,
        novelBranch: (apiUrl: URL) => T,
    ): T {
        // Make sure we're using a chapter or novel page
        const urlAsURL = new URL(url);
        if (!urlAsURL.pathname.startsWith("/read/")) {
            throw new Error("Must use either a novel page or a chapter page!");
        }
        // Logic changes from here depending on whether we have a novel or a chapter
        // Pass in the URL to the API instead (since otherwise that'd be the first thing we do)
        if (urlAsURL.pathname.startsWith("/read/chapter/")) {
            return chapterBranch(this.chapterUrlToAPI(urlAsURL));
        } else {
            return novelBranch(this.novelUrlToAPI(urlAsURL));
        }
    }

    chapterUrlToAPI(url: URL) {
        // `<0: empty>/<1: always "read">/<2: always "chapter">/<3: the chapter id>/<4: the slug>`
        return new URL(this.apiUrl + "/api/public/chapters/" + url.pathname.split("/")[3]);
    }

    novelAPIFromSlug(slug: string) {
        return new URL(this.apiUrl + "/api/public/novels/" + slug);
    }

    novelUrlToAPI(url: URL) {
        // `<0: empty>/<1: always "read">/<2: the slug>`
        return this.novelAPIFromSlug(url.pathname.split("/")[2] ?? "");
    }

    override async getChapterUrls() {
        return this.dispatchOnChapterOrNovel(
            this.state.chapterListUrl ?? "",
            this.getChapterUrlsFromChapter.bind(this),
            this.getChapterUrlsFromNovel.bind(this),
        );
    }

    async getChapterUrlsFromChapter(url: URL): Promise<Chapter[]> {
        // Get chapter JSON object
        const data = await this.fetchCache.fetch(url);
        // Make sure we have data.data
        if (!data.data) {
            throw new Error("Something changed on the site backend (no chapter info)");
        }
        // Get novel slug
        const novelSlug = data.data.novel?.slug;
        if (novelSlug === undefined) {
            throw new Error("Something changed on the site backend (no novel info in chapter)");
        }
        // Converge on novel flow
        return this.getChapterUrlsFromNovel(this.novelAPIFromSlug(novelSlug));
    }

    async getChapterUrlsFromNovel(url: URL): Promise<Chapter[]> {
        // Get novel JSON object
        const data = await this.fetchCache.fetch(url);
        // Make sure we have data.data
        if (!data.data) {
            throw new Error("Something changed on the site backend (no novel info)");
        }
        // Store novel URL and title on parser (used in addFirstPageUrlToWebPages below)
        this.novelUrl = this.siteUrl + "/read/" + data.data.slug;
        this.novelTitle = data.data.title ?? "";
        // Collect chapters (will be turned into URLs later)
        const chapters: KKPChapterItem[] = [];
        // First pass: all unlocked chapters
        const volumes = data.data.volumes;
        if (volumes === undefined) {
            throw new Error("Something changed on the site backend (no volumes)");
        }
        for (const [volumeIndex, volume] of volumes.entries()) {
            // Set volume ID
            url.searchParams.set("volume_id", String(volume.id));
            // Page by 100s (highest value the site normally lets you)
            let pageNumber = 1;
            url.searchParams.set("page", String(pageNumber));
            url.searchParams.set("per_page", "100");
            // Get first page
            let page = await this.fetchCache.fetch(url);
            // Extract number of pages
            const pageCount = page.data?.chapters_pagination?.last_page;
            if (pageCount === undefined) {
                throw new Error("Something changed on the site backend (no page count)");
            }
            do {
                const pageChapters = page.data?.volumes?.[volumeIndex]?.chapters;
                if (pageChapters === undefined) {
                    // This *really* shouldn't be possible, since even the volume not being paginated has an empty list here
                    // So something big must have changed for us to get here
                    throw new Error(
                        "Something changed on the site backend (no chapters in volume)",
                    );
                }
                pageChapters.forEach((chapter) => {
                    // If the chapter is locked and we don't have access, skip it
                    if (chapter.is_locked && !chapter.user_has_access) return;
                    // Store index of volume (used in final sort)
                    chapter.volume = volumeIndex;
                    chapters.push(chapter);
                });
                // Add 1 to page count
                pageNumber += 1;
                // Fetch next page if we're still continuing
                if (pageNumber <= pageCount) {
                    url.searchParams.set("page", String(pageNumber));
                    page = await this.fetchCache.fetch(url);
                }
            } while (pageNumber <= pageCount);
        }
        // Final pass: sort the chapters and convert them to URLs we can put in the UI
        chapters.sort((a, b) => {
            return (a.volume ?? 0) - (b.volume ?? 0) || a.sort_order - b.sort_order;
        });
        return chapters.map((chapter) => {
            return {
                sourceUrl: this.siteUrl + `/read/chapter/${chapter.id}/${chapter.slug}`,
                title: chapter.title,
            };
        });
    }

    override addFirstPageUrlToWebPages(_url: string, _firstPageDom: Document, webPages: Chapter[]) {
        // What this is meant to do: add Table of Contents page (if that was our first page)
        // What we're going to do instead: add the novel URL to the list of pages (which we'll catch in fetchChapter
        // and handle accordingly)
        const present = webPages.find((e) => e.sourceUrl === this.novelUrl);
        if (present) {
            return webPages;
        } else {
            return [
                {
                    sourceUrl: this.novelUrl,
                    title: this.novelTitle,
                },
                ...webPages,
            ];
        }
    }

    override async fetchChapter(url: string) {
        return this.dispatchOnChapterOrNovel(
            url,
            this.fetchActualChapter.bind(this, url),
            this.generateTableOfContentsPage.bind(this, url),
        );
    }

    static createElementWithTextContent(dom: Document, tagName: string, textContent: string) {
        const element = dom.createElement(tagName);
        element.textContent = textContent;
        return element;
    }

    async fetchActualChapter(baseUrl: string, dataUrl: URL) {
        // Get chapter JSON object
        const data = await this.fetchCache.fetch(dataUrl);
        // Make sure we have data.data
        if (!data.data) {
            throw new Error("Something changed on the site backend (no chapter info)");
        }
        // Make doc for content
        const doc = Parser.makeEmptyDocForContent(baseUrl);
        // Chapter title (if we can't get the title from the chapter, no big deal)
        if (data.data.title) doc.dom.title = data.data.title;
        // Make sure we have chapter content
        if (data.data.content === undefined) {
            throw new Error("Something changed on the site backend (no content)");
        } else if (data.data.content === "") {
            // Empty content usually means a locked chapter.
            if (data.data.is_locked && !data.data.user_has_access) {
                throw new Error("Locked chapter!");
            } else {
                // Something else must be causing this, which will need looked into.
                throw new Error("Something changed on the site backend (empty content)");
            }
        }
        // Chapter content into doc
        util.parseHtmlAndInsertIntoContent(data.data.content, doc.content, true);
        return doc.dom;
    }

    async generateTableOfContentsPage(baseUrl: string, dataUrl: URL) {
        // Get novel JSON object
        const data = await this.fetchCache.fetch(dataUrl);
        // Make sure we have data.data
        if (!data.data) {
            throw new Error("Something changed on the site backend (no novel info)");
        }
        // Make doc for content
        const doc = Parser.makeEmptyDocForContent(baseUrl);
        // Generate table of contents based on the novel
        const createElementWithTextContent = KonkonKuupressParser.createElementWithTextContent.bind(
            null,
            doc.dom,
        );
        // Title
        if (data.data.title) doc.dom.title = data.data.title;
        // Description (nested in blockquote)
        if (data.data.description) {
            const description = createElementWithTextContent("blockquote", "");
            util.parseHtmlAndInsertIntoContent(data.data.description, description);
            doc.content.appendChild(description);
        }
        // Each volume gets a h2 header and a ul of links to chapters.
        for (const [volumeIndex, volume] of (data.data.volumes ?? []).entries()) {
            // Create header and ul
            doc.content.appendChild(createElementWithTextContent("h2", volume.title));
            const chaptersUL = createElementWithTextContent("ul", "");
            // Set volume ID
            dataUrl.searchParams.set("volume_id", String(volume.id));
            // Page by 100s (highest value the site normally lets you)
            let pageNumber = 1;
            dataUrl.searchParams.set("page", String(pageNumber));
            dataUrl.searchParams.set("per_page", "100");
            // Get first page
            let page = await this.fetchCache.fetch(dataUrl);
            // Extract number of pages
            const pageCount = page.data?.chapters_pagination?.last_page;
            if (pageCount === undefined) {
                throw new Error("Something changed on the site backend (no page count)");
            }
            do {
                const pageChapters = page.data?.volumes?.[volumeIndex]?.chapters;
                if (pageChapters === undefined) {
                    // This *really* shouldn't be possible, since even the volume not being paginated has an empty list here
                    // So something big must have changed for us to get here
                    throw new Error(
                        "Something changed on the site backend (no chapters in volume)",
                    );
                }
                pageChapters.forEach((chapter) => {
                    // Create li (empty for now) and link for chapter
                    const chapterLI = createElementWithTextContent("li", "");
                    const chapterA = doc.dom.createElement("a");
                    chapterA.textContent = chapter.title;
                    // If the chapter is locked, add lock emoji (open for user unlock, close for still locked)
                    if (chapter.is_locked) {
                        if (chapter.user_has_access) {
                            chapterA.innerText += " (🔓)";
                        } else {
                            chapterA.innerText += " (🔒)";
                        }
                    }
                    chapterA.href = new URL(
                        this.siteUrl + `/read/chapter/${chapter.id}/${chapter.slug}`,
                    ).href;
                    chapterLI.appendChild(chapterA);
                    chaptersUL.appendChild(chapterLI);
                });
                // Add 1 to page count
                pageNumber += 1;
                // Fetch next page if we're still continuing
                if (pageNumber <= pageCount) {
                    dataUrl.searchParams.set("page", String(pageNumber));
                    page = await this.fetchCache.fetch(dataUrl);
                }
            } while (pageNumber <= pageCount);
            doc.content.appendChild(chaptersUL);
        }
        return doc.dom;
    }

    override removeNextAndPreviousChapterHyperlinks() {
        return; // NO-OP: We'll never have previous and next chapter hyperlinks.
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.title;
    }

    override async loadEpubMetaInfo(dom: Document) {
        // Get the canonical URL from the DOM
        const url = dom.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        // Get the API URL for the novel
        const apiUrl = await this.dispatchOnChapterOrNovel(
            url?.href ?? dom.baseURI,
            async (chapterUrl) => {
                // Get chapter JSON object
                const data = await this.fetchCache.fetch(chapterUrl);
                // Make sure we have data.data
                if (!data.data) {
                    throw new Error("Something changed on the site backend (no chapter info)");
                }
                // Get novel slug
                const novelSlug = data.data.novel?.slug;
                if (novelSlug === undefined) {
                    throw new Error(
                        "Something changed on the site backend (no novel info in chapter)",
                    );
                }
                return this.novelAPIFromSlug(novelSlug);
            },
            async (novelUrl) => novelUrl,
        );
        // Fetch the novel data
        const response = await this.fetchCache.fetch(apiUrl);
        if (response.data === undefined) {
            throw new Error("Something changed on the site backend (no novel info)");
        }
        this.noveldata = response.data;
    }

    override extractTitle() {
        return this.noveldata?.title ?? "";
    }

    override extractAuthor() {
        const authorName = this.noveldata?.author_name ?? "";
        const authorUserName = this.noveldata?.author_user_name ?? "";
        if (authorName === authorUserName) return authorName;
        return `${authorName} (TL by ${authorUserName})`;
    }

    override extractDescription() {
        if (!this.noveldata?.description) return "";
        const descDom = util.sanitize(this.noveldata.description);
        return descDom.body.textContent;
    }

    override extractPublisher() {
        return this.publisher;
    }

    override findCoverImageUrl() {
        const cover_key = this.noveldata?.featured_image_key;
        if (cover_key === undefined) {
            return this.siteUrl + "/images/default-cover.jpg";
        } else {
            return this.apiUrl + "/api/media/k/" + btoa(cover_key);
        }
    }
}
