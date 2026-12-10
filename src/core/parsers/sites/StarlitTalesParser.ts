// Ai generated Gemini 3.8 Flash
// Migrated from `plugin/js/parsers/StarlitTalesParser.js` on the `legacy` branch.
// The parser's logic is unchanged; only the module wiring is new.

import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface StarlitChapterItem {
    chapterNumber: number | string;
    title?: string;
    isFree?: boolean;
    isUnlocked?: boolean;
}

interface StarlitNovelData {
    slug?: string;
    title?: string;
    author?: string;
    coverImage?: string;
    synopsis?: string;
    genres?: string[];
    tags?: string[];
    originalLanguage?: string;
    createdAt?: string;
    chapters?: StarlitChapterItem[];
}

interface StarlitChapterResponse {
    chapterNumber: number | string;
    title?: string;
    content?: string;
    isUnlocked?: boolean;
    heartsCost?: number;
}

parserFactory.register("starlit-tales.com", () => new StarlitTalesParser());

export class StarlitTalesParser extends Parser {
    novelData: StarlitNovelData | null = null;

    constructor() {
        super();
        this.novelData = null;
        this.minimumThrottle = 1000;
    }

    async setupHeaders() {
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
                            value: "https://starlit-tales.com",
                        },
                        {
                            header: "Referer",
                            operation: "set",
                            value: "https://starlit-tales.com/",
                        },
                    ],
                },
                condition: {
                    urlFilter: "*://api.starlit-tales.com/*",
                },
            },
        ]);
    }

    extractSlug(
        source:
            | Document
            | string
            | { baseURI?: string; location?: { href?: string } }
            | null
            | undefined,
    ): string | null {
        const url =
            typeof source === "string"
                ? source
                : source?.baseURI ||
                  (source && "location" in source ? source.location?.href : "") ||
                  "";
        const match = url.match(/\/(?:api\/)?novels?\/([^/?#]+)/);
        return match ? (match[1] ?? null) : null;
    }

    async getNovelData(slug: string): Promise<StarlitNovelData | null> {
        if (this.novelData && this.novelData.slug === slug) {
            return this.novelData;
        }
        await this.setupHeaders();
        const apiUrl = `https://api.starlit-tales.com/api/novels/${slug}`;
        const response = await HttpClient.fetchJson<StarlitNovelData>(apiUrl);
        this.novelData = response.json;
        return this.novelData;
    }

    override async loadEpubMetaInfo(dom: Document) {
        const slug = this.extractSlug(dom);
        if (slug) {
            await this.getNovelData(slug);
        }
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const slug = this.extractSlug(dom);
        if (!slug) {
            return [];
        }
        const data = await this.getNovelData(slug);
        const chapters = data?.chapters ?? [];
        const chapterList = chapters.map((c) => {
            const chapterNum = c.chapterNumber;
            const rawTitle = (c.title || "").trim();
            let title;
            if (!rawTitle) {
                title = `Chapter ${chapterNum}`;
            } else if (/^chapter\b/i.test(rawTitle)) {
                title = rawTitle;
            } else {
                title = `Chapter ${chapterNum} - ${rawTitle}`;
            }
            const sourceUrl = `https://starlit-tales.com/novel/${slug}/chapter/${chapterNum}`;
            const isFree = Boolean(c.isFree || c.isUnlocked);
            return {
                sourceUrl: sourceUrl,
                title: title,
                isIncludeable: isFree,
            };
        });
        if (chapterUrlsUI) {
            chapterUrlsUI.showTocProgress(chapterList);
        }
        return chapterList;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        if (this.novelData?.title) {
            return this.novelData.title;
        }
        return dom.querySelector("h1, .novel-title");
    }

    override extractAuthor(dom: Document) {
        if (this.novelData?.author) {
            return this.novelData.author;
        }
        return super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        if (this.novelData?.coverImage) {
            const img = this.novelData.coverImage;
            return img.startsWith("http") ? img : `https://api.starlit-tales.com${img}`;
        }
        return super.findCoverImageUrl(dom);
    }

    override extractDescription(dom: Document) {
        if (this.novelData?.synopsis) {
            return this.novelData.synopsis;
        }
        return super.extractDescription(dom);
    }

    override extractSubject(dom: Document) {
        const subjects: string[] = [];
        if (Array.isArray(this.novelData?.genres)) {
            subjects.push(...this.novelData.genres);
        }
        if (Array.isArray(this.novelData?.tags)) {
            subjects.push(...this.novelData.tags);
        }
        if (subjects.length > 0) {
            return [...new Set(subjects)].join(", ");
        }
        return super.extractSubject(dom);
    }

    override extractLanguage(dom: Document) {
        if (this.novelData?.originalLanguage) {
            return this.novelData.originalLanguage;
        }
        return super.extractLanguage(dom);
    }

    override extractDatePublished(dom: Document) {
        if (this.novelData?.createdAt) {
            return this.novelData.createdAt;
        }
        return super.extractDatePublished(dom);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        if (this.novelData?.synopsis) {
            const div = dom.createElement("div");
            const sanitized = util.sanitize(this.novelData.synopsis);
            util.moveChildElements(sanitized.body, div);
            return [div];
        }
        return [];
    }

    override async fetchChapter(url: string) {
        const match = url.match(/\/novel\/([^/]+)\/chapter\/([^/?#]+)/);
        if (!match) {
            return (await HttpClient.wrapFetch(url)).responseXML;
        }
        const slug = match[1];
        const chapterNum = match[2];
        await this.setupHeaders();
        const apiUrl = `https://api.starlit-tales.com/api/chapters/${slug}/${chapterNum}`;
        const response = await HttpClient.fetchJson<StarlitChapterResponse>(apiUrl);
        const json = response.json;
        return this.buildChapter(json, url);
    }

    buildChapter(json: StarlitChapterResponse, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        const chapterNum = json.chapterNumber;
        const rawTitle = (json.title || "").trim();
        if (!rawTitle) {
            title.textContent = `Chapter ${chapterNum}`;
        } else if (/^chapter\b/i.test(rawTitle)) {
            title.textContent = rawTitle;
        } else {
            title.textContent = `Chapter ${chapterNum} - ${rawTitle}`;
        }
        newDoc.content.appendChild(title);

        if (json.content) {
            const sanitized = util.sanitize(json.content);
            this.fixRelativeImages(sanitized.body);
            util.moveChildElements(sanitized.body, newDoc.content);
        } else if (!json.isUnlocked) {
            const p = newDoc.dom.createElement("p");
            p.textContent = `[This chapter is locked and requires ${json.heartsCost || 0} stars/hearts to unlock.]`;
            newDoc.content.appendChild(p);
        }

        return newDoc.dom;
    }

    fixRelativeImages(element: Element) {
        for (const img of element.querySelectorAll("img[src]")) {
            const src = img.getAttribute("src");
            if (src && src.startsWith("/")) {
                img.setAttribute("src", "https://api.starlit-tales.com" + src);
            }
        }
    }
}
