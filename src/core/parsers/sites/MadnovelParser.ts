import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface MadnovelBookSeries {
    "@type"?: string;
    name?: string;
    author?: { name?: string };
    image?: string;
}

interface MadnovelLdJson {
    "@graph"?: MadnovelBookSeries[];
}

interface MadnovelChapter {
    url: string;
    name: string;
}

interface MadnovelChaptersResponse {
    data: {
        chapters: MadnovelChapter[];
    };
}

parserFactory.register("madnovel.com", () => new MadnovelParser());
parserFactory.register("novelbuddy.com", () => new MadnovelParser());
parserFactory.register("novelbuddy.io", () => new MadnovelParser());
parserFactory.register("novelbuddy.me", () => new MadnovelParser());

export class MadnovelParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    extractBookSeriesJson(dom: Document): MadnovelBookSeries | null {
        const scripts = dom.querySelectorAll("script[type='application/ld+json']");
        for (const script of scripts) {
            try {
                const json = JSON.parse(script.textContent) as MadnovelLdJson;
                const bookSeries = (json["@graph"] || []).find(
                    (item) => item["@type"] === "BookSeries",
                );
                if (bookSeries) {
                    return bookSeries;
                }
            } catch {
                // ignore invalid json and try next script
            }
        }
        return null;
    }

    override extractTitleImpl(dom: Document) {
        return this.extractBookSeriesJson(dom)?.name ?? dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const bookSeries = this.extractBookSeriesJson(dom);
        if (bookSeries?.author?.name) {
            return bookSeries.author.name;
        }

        const authorLink = [...dom.querySelectorAll("span")]
            .find((span) => span.textContent.trim() === "Author:")
            ?.nextElementSibling?.querySelector("a");
        if (authorLink) {
            return authorLink.textContent.trim();
        }

        return super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        const bookSeries = this.extractBookSeriesJson(dom);
        if (bookSeries?.image) {
            return bookSeries.image;
        }

        const ogImage = dom.querySelector<HTMLMetaElement>("meta[property='og:image']");
        if (ogImage?.content) {
            return ogImage.content;
        }

        return util.getFirstImgSrc(dom, ".img-cover");
    }

    override async getChapterUrls(dom: Document) {
        const response = await HttpClient.fetchHtml(dom.baseURI);
        const freshDom = response.responseXML ?? response;

        const nextDataText = freshDom.querySelector("script#__NEXT_DATA__")?.textContent ?? "";
        const match = nextDataText.match(/"initialManga"\s*:\s*\{\s*"id"\s*:\s*"([^"]+)"/);

        if (!match) {
            throw new Error("Unable to find novel id in __NEXT_DATA__.");
        }

        const apiUrl = `https://api.novelbuddy.me/titles/${match[1]}/chapters?cv=`;
        const chaptersResponse = await HttpClient.fetchJson<MadnovelChaptersResponse>(apiUrl);

        return chaptersResponse.json.data.chapters
            .map((chapter) => ({
                sourceUrl: "https://novelbuddy.me" + chapter.url,
                title: chapter.name,
            }))
            .reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.novel-tts-content");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".ads-banner, .my-4");
        util.removeElements(
            [...element.querySelectorAll("div")].filter(
                (div) => div.children.length === 0 && util.isNullOrEmpty(div.textContent.trim()),
            ),
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#chapter__content h1");
    }
}
