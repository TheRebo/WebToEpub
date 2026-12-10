import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("woopread.com", () => new WoopreadParser());

export class WoopreadParser extends Parser {
    constructor() {
        super();
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.text-3xl");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.relative .text-text-secondary")];
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.mb-4:nth-of-type(4) a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.relative");
    }

    override async getChapterUrls(dom: Document) {
        let chapters = WoopreadParser.chaptersFromFlightData(dom);
        if (chapters.length === 0) {
            // DOM from the open tab is hydrated, so the embedded chapter list is gone
            const rawDom = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
            chapters = WoopreadParser.chaptersFromFlightData(rawDom);
        }
        return chapters
            .sort((a, b) => a.number - b.number)
            .map((c) => ({
                sourceUrl: new URL(`/series/${c.novelSlug}/${c.slug}`, dom.baseURI).href,
                title: c.title,
            }));
    }

    // Only the newest chapter group is rendered; the full list is in the Next.js flight data
    static chaptersFromFlightData(dom: Document) {
        let payload = "";
        for (const script of dom.querySelectorAll("script")) {
            const match = (script.textContent ?? "").match(
                /__next_f\.push\((\[[\s\S]*\])\)\s*;?\s*$/,
            );
            if (match === null) {
                continue;
            }
            try {
                const arr = JSON.parse(match[1] ?? "[]");
                if (typeof arr[1] === "string") {
                    payload += arr[1];
                }
            } catch (_e) {
                continue;
            }
        }

        const novelSlug = (payload.match(/"novelSlug":"([^"]+)"/) || [])[1];
        const listStart = payload.indexOf('"chapters":[{');
        if (!novelSlug || listStart < 0) {
            return [];
        }
        const listEnd = payload.indexOf('],"novelSlug"', listStart);
        const listText = payload.substring(listStart, listEnd > 0 ? listEnd : undefined);
        const chapterRegex =
            /\{"id":"[^"]*","title":"((?:[^"\\]|\\.)*)","number":(\d+),"slug":"((?:[^"\\]|\\.)*)"/g;
        const chapters: { title: string; number: number; slug: string; novelSlug: string }[] = [];
        let m: RegExpExecArray | null;
        while ((m = chapterRegex.exec(listText)) !== null) {
            chapters.push({
                title: JSON.parse(`"${m[1]}"`) as string,
                number: parseInt(m[2] ?? "0"),
                slug: JSON.parse(`"${m[3]}"`) as string,
                novelSlug: novelSlug,
            });
        }
        return chapters;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2.text-2xl");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "button[aria-label^='Play from paragraph']",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div[id^='chapter']");
    }
}
