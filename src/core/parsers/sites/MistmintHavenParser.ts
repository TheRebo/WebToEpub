import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("mistminthaven.com", () => new MistmintHavenParser());

export class MistmintHavenParser extends Parser {
    chapterTitles: Map<string, string | undefined>;

    constructor() {
        super();
        this.chapterTitles = new Map();
    }

    override async getChapterUrls(dom: Document) {
        // Free chapters are in the first tab panel, inside a grid of <a> elements
        let chapters = [
            ...dom.querySelectorAll<HTMLAnchorElement>(
                "[role='tabpanel'] a[href*='/novels/'][title^='Chapter']",
            ),
        ].map((a) => ({
            sourceUrl: a.href,
            title: a.title || a.querySelector(".font-semibold")?.textContent?.trim(),
            isIncludeable: true,
        }));

        // If no tab panel found, try broader selector
        if (chapters.length === 0) {
            chapters = [
                ...dom.querySelectorAll<HTMLAnchorElement>("a[href*='/novels/'][title^='Chapter']"),
            ]
                .filter((a) => !a.closest("[aria-hidden='true']"))
                .map((a) => ({
                    sourceUrl: a.href,
                    title: a.title || a.querySelector(".font-semibold")?.textContent?.trim(),
                    isIncludeable: true,
                }));
        }

        for (const c of chapters) {
            this.chapterTitles.set(c.sourceUrl, c.title);
        }
        return chapters;
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const startString = "self.__next_f.push(";
        const scriptElements = [...dom.querySelectorAll("script")]
            .map((el) => el.textContent)
            .filter((text) => text.includes(startString));

        const parsedChunks = scriptElements
            .map((script) => {
                const jsonText = script.slice(startString.length, -1);
                try {
                    return JSON.parse(jsonText);
                } catch {
                    return null;
                }
            })
            .filter(Boolean);

        const htmlChunk = parsedChunks.find(
            ([type, data]) =>
                type === 1 &&
                typeof data === "string" &&
                /<p\b[^>]*>/i.test(data) &&
                data.length > 1000,
        );

        if (!htmlChunk) throw new Error("No HTML chapter content found.");

        const newDoc = Parser.makeEmptyDocForContent(url);
        const content = util.sanitize(htmlChunk[1]);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        // Index page: h1 in the novel info section
        return dom.querySelector("h1.text-text-primary-button") || dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        // The author name is in a span next to a person/user SVG icon
        // Look for the SVG with the person icon path, then get the adjacent span
        const personIcons = dom.querySelectorAll("svg");
        for (const svg of personIcons) {
            const path =
                svg.querySelector("path[d*='M8 6.66667']") ||
                svg.querySelector("path[d*='M2 13.6']");
            if (path) {
                const container = svg.closest("div");
                const authorSpan = container?.querySelector("span");
                if (authorSpan?.textContent?.trim()) {
                    return authorSpan.textContent.trim();
                }
            }
        }
        return super.extractAuthor(dom);
    }

    override extractDescription(dom: Document) {
        const altName = dom.querySelector(".text-text-badge")?.textContent?.trim() || "";
        const desc = dom.querySelector(".whitespace-pre-line")?.textContent?.trim() || "";

        return altName + "\n\n" + desc;
    }

    override findChapterTitle(_dom: Document, webPage?: Chapter) {
        return webPage ? this.chapterTitles.get(webPage.sourceUrl) : undefined;
    }

    override findCoverImageUrl(dom: Document) {
        // The cover image on the index page has aspect-[2/3] parent
        const img =
            dom.querySelector<HTMLImageElement>(".aspect-\\[2\\/3\\] img") ||
            dom.querySelector<HTMLImageElement>("img[alt][data-nimg='fill']");
        if (!img) return null;

        // Extract the actual S3 URL from the Next.js image srcset
        const srcset = img.getAttribute("srcset");
        if (srcset) {
            const match = srcset.match(/url=([^&]+)/);
            if (match && match[1]) {
                return decodeURIComponent(match[1]);
            }
        }
        return img.src || null;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeElements(
            element.querySelectorAll("ins.adsbygoogle, section:has(ins.adsbygoogle)"),
        );
        util.removeElements(element.querySelectorAll("span.inline-block:has(svg)"));
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const nodes = [];

        // Build a clean info block with title, metadata, and synopsis
        const infoDiv = document.createElement("div");

        // Title
        const title = dom.querySelector("h1.text-text-primary-button");
        if (title) {
            const h2 = document.createElement("h2");
            h2.textContent = title.textContent.trim();
            infoDiv.appendChild(h2);
        }

        // Other name / alt title
        const altName = dom.querySelector(".text-text-badge");
        if (altName) {
            const p = document.createElement("p");
            p.textContent = altName.textContent.trim();
            infoDiv.appendChild(p);
        }

        // Author, status, and metadata from the info line
        const metaItems = dom.querySelectorAll(
            "h1.text-text-primary-button ~ div .flex.items-center.gap-1 span",
        );
        if (metaItems.length > 0) {
            const p = document.createElement("p");
            const texts = [...metaItems].map((s) => s.textContent.trim()).filter((t) => t);
            p.textContent = texts.join(" | ");
            infoDiv.appendChild(p);
        }

        // Translator badge
        const translator = dom.querySelector("span.bg-\\[\\#5EA0FE\\]");
        if (translator) {
            const p = document.createElement("p");
            p.textContent = "Translator: " + translator.textContent.trim();
            infoDiv.appendChild(p);
        }

        // Genres
        const genres = [...dom.querySelectorAll("a[href*='?genres=']")];
        if (genres.length > 0) {
            const p = document.createElement("p");
            p.textContent = "Genres: " + genres.map((g) => g.textContent.trim()).join(", ");
            infoDiv.appendChild(p);
        }

        if (infoDiv.children.length > 0) {
            nodes.push(infoDiv);
        }

        // Synopsis
        const synopsis = dom.querySelector(".whitespace-pre-line");
        if (synopsis) {
            const synDiv = document.createElement("div");
            const h3 = document.createElement("h3");
            h3.textContent = "Synopsis";
            synDiv.appendChild(h3);
            for (const line of synopsis.textContent.split("\n")) {
                const trimmed = line.trim();
                if (trimmed) {
                    const p = document.createElement("p");
                    p.textContent = trimmed;
                    synDiv.appendChild(p);
                }
            }
            nodes.push(synDiv);
        }

        return nodes;
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("a[href*='?genres=']")];
        return tags.map((t) => t.textContent?.trim()).join(", ");
    }
}
