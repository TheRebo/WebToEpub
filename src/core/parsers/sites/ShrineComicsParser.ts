import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("shrinecomics.com", () => new ShrineComicsParser());

export class ShrineComicsParser extends Parser {
    constructor() {
        super();
    }

    static extractImageUrls(dom: Document) {
        let text =
            dom.querySelector("script#__NUXT_DATA__")?.textContent ?? dom.documentElement.outerHTML;
        // Nuxt serializers may emit JSON-escaped forward slashes (\/); normalise them
        // so the URL regex matches regardless of how the payload was serialized.
        text = text.replace(/\\\//g, "/");
        const regex =
            /https?:\/\/cdn2\.zetrofm\.com\/[^"'\\\s]*?chapter_images\/[^"'\\\s]*?\.webp/g;
        const urls = text.match(regex) ?? [];
        return urls.filter((u, i, a) => a.indexOf(u) === i);
    }

    override async getChapterUrls(dom: Document) {
        const anchors = [...dom.querySelectorAll<HTMLAnchorElement>("a[href^='/comic/']")].filter(
            (a) => a.getAttribute("href")?.includes("/chapter/") ?? false,
        );
        const chapters = anchors.map((a) => {
            const p = a.querySelector("p");
            const img = a.querySelector("img");
            const title = (
                p?.textContent ??
                img?.getAttribute("alt") ??
                a.textContent ??
                ""
            ).trim();
            return {
                sourceUrl: a.href,
                title: title,
            };
        });
        const seen = new Set<string>();
        return chapters.filter((c) => {
            if (seen.has(c.sourceUrl)) {
                return false;
            }
            seen.add(c.sourceUrl);
            return true;
        });
    }

    override async fetchChapter(url: string) {
        const responseXML = (await HttpClient.wrapFetch(url)).responseXML;
        const newDoc = Parser.makeEmptyDocForContent(url);
        const imgUrls = ShrineComicsParser.extractImageUrls(responseXML);
        if (imgUrls.length === 0) {
            throw new Error("No page images found for chapter " + url);
        }
        return this.buildPageWithImageTags(imgUrls, newDoc);
    }

    async buildPageWithImageTags(imgUrls: string[], newDoc: { dom: Document; content: Element }) {
        for (const u of imgUrls) {
            const img = newDoc.dom.createElement("img");
            img.src = u;
            newDoc.content.appendChild(img);
        }
        return newDoc.dom;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    extractTitleFromMetadata(dom: Document) {
        const og = dom.querySelector("meta[property='og:title']");
        const title = og?.getAttribute("content") ?? dom.title ?? "";
        return title.replace(/\s*\|\s*Shrine Comics\s*$/, "").trim();
    }

    override extractTitleImpl(dom: Document) {
        const h1 = dom.querySelector("h1");
        if (h1 !== null) {
            return h1;
        }
        return this.extractTitleFromMetadata(dom);
    }

    override findChapterTitle(dom: Document) {
        const h1 = dom.querySelector("h1");
        if (h1 !== null) {
            return h1;
        }
        return this.extractTitleFromMetadata(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector("meta[property='og:image']")?.getAttribute("content") ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const meta = dom.querySelector("meta[name='description']");
        if (meta) {
            const p = dom.createElement("p");
            p.textContent = meta.getAttribute("content");
            return [p];
        }
        return [];
    }
}
