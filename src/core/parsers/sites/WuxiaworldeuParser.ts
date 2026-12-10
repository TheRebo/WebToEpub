import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

// Patched for the wuxiaworld.eu rebuild of 2026-11-27:
//  - /api/chapters/<slug>/ no longer exists, so the chapter list is built from the
//    chapter URL pattern /chapter/<slug>-<n> for n = 1..last
//  - chapter text is now in #chapter-content (was #chapterText)

type WuxiaworldTrpcResponse = Array<{
    result: {
        data: {
            json: {
                last: number;
            };
        };
    };
}>;

parserFactory.register("wuxiaworld.eu", () => new WuxiaworldeuParser());
parserFactory.register("wuxia.click", () => new WuxiaworldeuParser());

export class WuxiaworldeuParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const url = new URL(dom.baseURI);
        const slug = WuxiaworldeuParser.findNovelSlug(url);
        let last = WuxiaworldeuParser.findLastChapterNumber(dom, slug);
        if (last === null) {
            last = await WuxiaworldeuParser.fetchLastChapterNumber(dom, url.origin);
        }
        const chapters = [];
        for (let n = 1; n <= last; ++n) {
            chapters.push({
                sourceUrl: `${url.origin}/chapter/${slug}-${n}`,
                title: `Chapter ${n}`,
            });
        }
        return chapters;
    }

    // works from either /novel/<slug> or /chapter/<slug>-<n>
    static findNovelSlug(url: URL) {
        const parts = url.pathname.split("/").filter((s) => s !== "");
        const slug = parts[1] ?? "";
        return parts[0] === "chapter" ? slug.replace(/-\d+$/, "") : slug;
    }

    static findLastChapterNumber(dom: Document, slug: string): number | null {
        const escaped = slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`/chapter/${escaped}-(\\d+)(?:[/?#]|$)`);
        const numbers = [...dom.querySelectorAll("a[href*='/chapter/']")]
            .map((a) => re.exec(a.getAttribute("href") ?? ""))
            .filter((m): m is RegExpExecArray => m !== null)
            .map((m) => parseInt(m[1] ?? "0"));
        // chapter pages show "Chapter 91 of 158"
        const ofMatch = /Chapter\s+\d+\s+of\s+(\d+)/.exec(dom.body?.textContent ?? "");
        if (ofMatch !== null) {
            numbers.push(parseInt(ofMatch[1] ?? "0"));
        }
        return 0 < numbers.length ? Math.max(...numbers) : null;
    }

    static async fetchLastChapterNumber(dom: Document, origin: string): Promise<number> {
        let novelId: number | string | null = null;
        for (const script of dom.querySelectorAll("script[type='application/json']")) {
            try {
                const parsed = JSON.parse(script.textContent ?? "{}") as {
                    props?: { pageProps?: { novel?: { id?: number | string } } };
                };
                novelId = parsed?.props?.pageProps?.novel?.id ?? null;
            } catch (_e) {
                // not the script we want
            }
            if (novelId !== null) {
                break;
            }
        }
        if (novelId === null) {
            throw new Error(
                "Unable to find the novel's chapter count on this page. Open the novel's main page (the one with /novel/ in the address) and try again.",
            );
        }
        const input = encodeURIComponent(JSON.stringify({ "0": { json: { novelId: novelId } } }));
        const url = `${origin}/api/trpc/chapter.runs?batch=1&input=${input}`;
        const json = (await HttpClient.fetchJson<WuxiaworldTrpcResponse>(url)).json;
        return json[0]?.result.data.json.last ?? 0;
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "div.mantine-Group-root, div.mantine-Container-root",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector("img[src*='/covers/']");
        return img?.getAttribute("src") ?? null;
    }
}
