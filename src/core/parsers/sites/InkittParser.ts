import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("inkitt.com", () => new InkittParser());

export class InkittParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 1000;
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[]> {
        const chapters = this.chaptersFromPageData(dom);
        if (0 < chapters.length) {
            return chapters;
        }
        const menu = dom.querySelector('nav[aria-label="Contents"], ul[role="listbox"]');
        if (menu !== null) {
            return util.hyperlinksToChapterList(menu, (link) =>
                (link as HTMLAnchorElement).href.includes("/chapters/"),
            );
        }
        const storyMatch = dom.baseURI.match(/^(https?:\/\/[^/]+\/stories\/[^/?#]+)/);
        if (storyMatch?.[1] && dom.baseURI.includes("/chapters/")) {
            const storyDom = (await HttpClient.wrapFetch(storyMatch[1])).responseXML;
            return this.getChapterUrls(storyDom);
        }
        return [];
    }

    // Chapter list is embedded in the Next.js payload, which may be split across several script tags
    chaptersFromPageData(dom: Document): Chapter[] {
        const storyId = dom.baseURI.match(/\/stories\/(\d+)/)?.[1];
        if (storyId === undefined) {
            return [];
        }
        const payload = [...dom.querySelectorAll("script:not([src])")]
            .map((script) => this.decodePayloadChunk(script.textContent))
            .join("");
        const entry = new RegExp(
            '"number":(\\d+),"name":"((?:[^"\\\\]|\\\\.)*)","original_name":"(?:[^"\\\\]|\\\\.)*","path":"(/stories/' +
                storyId +
                '/chapters/\\d+)"',
            "g",
        );
        const chapters = new Map<number, Chapter>();
        for (const match of payload.matchAll(entry)) {
            if (!match[3] || !match[1]) {
                continue;
            }
            const sourceUrl = new URL(match[3], dom.baseURI).href;
            const number = this.chapterNumber(sourceUrl);
            if (!chapters.has(number)) {
                chapters.set(number, {
                    sourceUrl: sourceUrl,
                    title: match[1] + ". " + this.unescapeJsonString(match[2] ?? "").trim(),
                });
            }
        }
        for (const link of dom.querySelectorAll<HTMLAnchorElement>(
            'a[href*="/stories/' + storyId + '/chapters/"]',
        )) {
            const number = this.chapterNumber(link.href);
            if (!chapters.has(number)) {
                const name = (link.textContent ?? "")
                    .replace(/\s+/g, " ")
                    .trim()
                    .replace(/^\d+\s+/, "");
                chapters.set(number, { sourceUrl: link.href, title: number + ". " + name });
            }
        }
        return [...chapters.values()].sort(
            (a, b) => this.chapterNumber(a.sourceUrl) - this.chapterNumber(b.sourceUrl),
        );
    }

    decodePayloadChunk(scriptText: string | null): string {
        if (!scriptText) {
            return "";
        }
        const arg = scriptText.match(/__next_f\.push\((\[[\s\S]*\])\)/)?.[1];
        if (!arg) {
            return "";
        }
        try {
            const chunk = (JSON.parse(arg) as unknown[])[1];
            return typeof chunk === "string" ? chunk : "";
        } catch {
            return "";
        }
    }

    unescapeJsonString(text: string): string {
        try {
            return JSON.parse('"' + text + '"') as string;
        } catch {
            return text;
        }
    }

    chapterNumber(url: string) {
        return Number(url.match(/\/chapters\/(\d+)/)?.[1] ?? 0);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapterText, #story-text-container, article.default-style");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(
            "#chapter-name, h2.chapter-head-title, #story-text-container > h2",
        );
    }

    override extractTitleImpl(dom: Document) {
        return (
            dom.querySelector("h1.story-title, h1") ?? dom.title.replace(/ by .+ at Inkitt$/, "")
        );
    }

    override extractAuthor(dom: Document) {
        const author =
            dom
                .querySelector<HTMLMetaElement>('meta[name="author"], meta[property="author"]')
                ?.content?.trim() ||
            [...dom.querySelectorAll("#storyAuthor, a.author-link")]
                .map((e) => e.textContent.trim())
                .find((text) => text !== "") ||
            dom.title.match(/ by (.+) at Inkitt$/)?.[1]?.trim();
        return author || super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return (
            dom
                .querySelector("div.story-cover-wrapper[data-cover-url]")
                ?.getAttribute("data-cover-url") ??
            dom.querySelector<HTMLMetaElement>('meta[property="og:image"], meta[itemprop="image"]')
                ?.content ??
            util.getFirstImgSrc(dom, "div.story-horizontal-cover")
        );
    }

    override extractDescription(dom: Document) {
        return (
            dom.querySelector('p.story-summary, p[data-quotable="summary"]')?.textContent?.trim() ??
            super.extractDescription(dom)
        );
    }

    override extractSubject(dom: Document) {
        const genres = [...dom.querySelectorAll('dd a[href*="/genres/"]')];
        return 0 < genres.length
            ? genres.map((g) => g.textContent.trim()).join(", ")
            : super.extractSubject(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "button, .inline-comment-bubble, .comment-count",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll('p.story-summary, p[data-quotable="summary"]')];
    }
}
