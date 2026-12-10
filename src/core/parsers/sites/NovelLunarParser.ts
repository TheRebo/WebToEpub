import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novellunar.com", () => new NovelLunarParser());
// Use this function if site's URL is sufficient
parserFactory.registerUrlRule(
    (url: string) => NovelLunarParser.urlMeetsSelectionCriteria(url),
    () => new NovelLunarParser(),
);

export class NovelLunarParser extends Parser {
    constructor() {
        super();
    }

    static urlMeetsSelectionCriteria(url: string) {
        try {
            const parsedUrl = new URL(url);
            return (
                parsedUrl.hostname.endsWith("novellunar.com") &&
                parsedUrl.pathname.includes("/novel/")
            );
        } catch (_err) {
            return false;
        }
    }

    override getChapterUrls(dom: Document) {
        const baseUrl = new URL(dom.baseURI);
        const novelUrl = baseUrl.origin + baseUrl.pathname.replace(/\/$/, "");
        const chapterCountElement = dom.querySelector(
            "div.gap-1\\.5:nth-child(2) > span:nth-child(2)",
        );
        const chapterCount = parseInt(
            chapterCountElement?.textContent?.trim().replace(/[^0-9]/g, "") ?? "",
            10,
        );

        if (!Number.isInteger(chapterCount) || chapterCount <= 0) {
            return [];
        }

        return Array.from({ length: chapterCount }, (_, index) => {
            const chapterNumber = index + 1;
            return {
                sourceUrl: `${novelUrl}/chapter/${chapterNumber}`,
                title: `Chapter ${chapterNumber}`,
            };
        });
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.text-gray-800");
    }

    override customRawDomToContentStep(chapter: WebPage, content: Element) {
        if (chapter.rawDom) {
            this.convertEmptySpansToBreak(chapter.rawDom, content);
        }
    }

    convertEmptySpansToBreak(rawDom: Document, content: Element) {
        [...content.querySelectorAll("span")]
            .filter((s) => s.attributes.length === 0 && (s.textContent ?? "").trim() === "")
            .forEach((s) => s.replaceWith(rawDom.createElement("br")));
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".text-2xl");
    }
    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a.text-blue-500");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }
    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang");
    }
    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".inline-block")];
        return tags.map((e) => (e.textContent ?? "").trim()).join(", ");
    }
    override extractDescription(dom: Document) {
        return dom.querySelector("p.text-gray-600:nth-child(1)")?.textContent?.trim();
    }
    override findChapterTitle(dom: Document) {
        // typical implementation is find node with the Title
        // Return Title element, OR the title as a string
        return dom.querySelector("h1.text-lg");
    }
    override findCoverImageUrl(dom: Document) {
        // Most common implementation is get first image in specified container. e.g.
        return util.getFirstImgSrc(dom, "div[class*='aspect-[3/4]'] > img");
    }
}
