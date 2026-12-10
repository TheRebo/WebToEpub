import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";

parserFactory.register("noveldex.io", () => new NoveldexParser());
HttpClient.blockedSites.add("noveldex.io");

/**
 * Parser for the http://noveldex.io/ site.
 */
export class NoveldexParser extends Parser {
    constructor() {
        super();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    /*
     * NOTE: As of 2026-03, it seems that classes and ids on this site can't be
     * trusted to remain stable. In a short timespan, over three separate
     * occurences, multiple classes and at least one id has been changed.
     */

    /**
     * Function for extracting a specific value from any of the schema/context
     * "scripts" in the main page dom.
     *
     * @param { Document } dom Source to extract from.
     * @param { string } key The property to find (first found).
     * @returns { unknown | null } The found property, or null.
     *
     * @private
     */
    extractFromContext(dom: Document, key: string): unknown {
        /** @type { NodeListOf<HTMLScriptElement> } */
        const contextContainers = dom.querySelectorAll("script[type='application/ld+json']");

        const property = Array.from(contextContainers, (contextContainer) => {
            let context: Record<string, unknown> | null = null;

            // Theoretically overkill but I have trust issues.
            try {
                context = JSON.parse(contextContainer.innerHTML) as Record<string, unknown>;
            } catch {
                context = null;
            }

            return context?.[key] ?? null;
        }).find((property) => property != null);

        return property;
    }

    /**
     * @param { Document } dom
     */
    override async getChapterUrls(dom: Document) {
        /**
         * SVG check excludes all locked chapters.
         *
         * @type { NodeListOf<HTMLAnchorElement> }
         */
        const chapterLinksElements = dom.querySelectorAll<HTMLAnchorElement>(
            "div[id] div[data-state] a[href*='chapter']:not(:has(svg.lucide-lock))",
        );

        const chapterLinks = Array.from(chapterLinksElements, (a) => {
            /**
             * The separate the queries are needed because the first-of-type
             * doesn't work in an all selector when the spans are are nested.
             *
             * @type { NodeListOf<HTMLSpanElement> }
             */
            const titleSpans = a.querySelector("div:first-of-type")?.querySelectorAll("span") ?? [];

            return {
                sourceUrl: a.href,
                title: Array.from(titleSpans, (span) => span.innerText.trim()).join(" "),
            };
        });

        return chapterLinks;
    }

    /**
     * @param { Document } dom
     */
    override findContent(dom: Document) {
        // Use query to narrow search down to raw script tag contents.
        const scripts = Array.from(
            dom.querySelectorAll("script:not([src])"),
            (script) => script.innerHTML,
        );

        // Look for blocks of text enclosed by invisible characters.
        const mainRegex = /(?:[\uFEFF\u200B\u200C\u200D]+)(.+?)(?:[\uFEFF\u200B\u200C\u200D]+)/;

        let foundContent = null;
        for (const script of scripts) {
            const match = mainRegex.exec(script);
            if (match) {
                foundContent = match[1];
                break;
            }
        }

        // FIXME: Error out?
        if (!foundContent) return null;

        // Undo JSON escape.
        const unescaped = (JSON.parse(`["${foundContent}"]`) as string[])[0];

        // Parse partially unescaped HTML.
        const sanitized = util.sanitize("<div>" + unescaped + "</div>");
        const elementified = sanitized.querySelector("div");
        if (!elementified) return null;

        // Unescape HTML-escaped tags, and remove nested <p> tags.
        Array.from(elementified.querySelectorAll("p"))
            .filter((p) => p.innerText.startsWith("<p>"))
            .forEach((p) => (p.textContent = p.textContent.substring(3, p.textContent.length - 5)));

        return elementified;
    }

    /**
     * @param { Document } dom
     */
    override extractTitleImpl(dom: Document) {
        /** @type { HTMLHeadingElement } */
        const storyTitle = dom.querySelector("main h1:first-of-type");

        return storyTitle;
    }

    /**
     * @param { Document } dom
     */
    override extractAuthor(dom: Document) {
        const rawAuthor = this.extractFromContext(dom, "author");

        /*
         * Null-check is needed since typeof null is object for some
         * unfathomable reason.
         */
        const author =
            (rawAuthor != null && typeof rawAuthor === "object" && "name" in rawAuthor
                ? (rawAuthor as { name?: string }).name
                : null) || null;

        /*
         * Translator team's name is stored in a massive escaped JSON blob under
         * team -> name.
         */
        const translator = /(?:\\"team\\":.+?\\"name\\":\\")(.*?)(?:\\")/.exec(dom.body.innerHTML);

        const combined = [author, translator?.[1]].filter((s) => s != null && s !== "").join(", ");

        return combined !== "" ? combined : super.extractAuthor(dom);
    }

    /**
     * @param { Document } dom
     */
    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang") ?? null;
    }

    /**
     * @param { Document } dom
     */
    override extractSubject(dom: Document) {
        /**
         * @param { Document } doc
         */
        const extractGenres = (doc: Document) => {
            const genres = this.extractFromContext(doc, "genre");

            if (!Array.isArray(genres)) return [];

            return genres.filter((property): property is string => typeof property === "string");
        };

        /**
         * @param { Document } doc
         */
        const extractTags = (doc: Document) => {
            /** @type { NodeListOf<HTMLAnchorElement> } */
            const tagAnchors = doc.querySelectorAll<HTMLAnchorElement>("a[href*='tag']");

            return Array.from(tagAnchors, (anchor) => anchor.innerText);
        };

        return extractGenres(dom).concat(extractTags(dom)).join(", ");
    }

    /**
     * @param { Document } dom
     */
    override extractDescription(dom: Document) {
        const description = this.extractFromContext(dom, "description");

        return typeof description === "string" ? description : "";
    }

    /**
     * @param { Document } dom
     */
    override findCoverImageUrl(dom: Document) {
        const url = this.extractFromContext(dom, "image");

        if (typeof url !== "string") return null;

        return url.startsWith("/") ? util.resolveRelativeUrl(dom.baseURI, url) : url;
    }
}
