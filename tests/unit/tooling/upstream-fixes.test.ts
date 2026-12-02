/**
 * The site fixes taken from upstream, checked against the rewrite's runtime.
 *
 * Four parsers were changed on the `legacy` branch to match what the sites
 * now do, and the codemod carried them into `src/core/parsers/legacy/sites/`.
 * The migration is mechanical, so the risk is not that the code was copied
 * wrongly — it is that the copy depends on something the rewrite does not
 * have, or that it silently does nothing.
 *
 * So each fix is checked for its effect, not for its shape:
 *
 *  - Wuxiaworld.eu rebuilt, so its chapter list comes from the URLs on the
 *    page and its text is read from the new element;
 *  - Alicesw moved to a JSON chapter list, and its locked chapters start
 *    unticked;
 *  - Wattpad asked not to be scraped, so its parsers refuse;
 *  - Pawchive posts carry a file, and it is in the chapter.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { registerAllParsers } from "../../../src/core/parsers/register-all";
import { legacyRegistry } from "../../../src/core/parsers/compat/legacy-factory";
import { setParserServices } from "../../../src/core/parsers/services-context";
import {
    HttpClient,
    installFetchClient,
} from "../../../src/core/parsers/compat/legacy-http-client";
import { FetchClient } from "../../../src/core/net/fetch-client";
import type { ParserServices } from "../../../src/core/parsers/parser";

/** The URL the fetch is asked for, and the JSON it answers with. */
interface StubbedResponse {
    /** The URL that was fetched. */
    url: string;
    /** The JSON body that is returned. */
    json: unknown;
}

/** The responses the stubbed fetch will give. */
let stubbed: StubbedResponse[] = [];

/** The services every parser is given. */
const services: ParserServices = {
    fetchHtml: async (url: string) => ({
        dom: new DOMParser().parseFromString("<html><body></body></html>", "text/html"),
        url,
    }),
    fetchJson: async () => ({ json: null }),
    util: {} as ParserServices["util"],
    imageCollector: { images: new Map(), addImage: async () => undefined },
};

/**
 * The fetch client the legacy parsers fetch through.
 *
 * The environment's `fetch` is the seam: the parsers call `HttpClient`, the
 * shim delegates to the installed client, and the client performs the request.
 */
const client = new FetchClient({
    async fetch(input: RequestInfo | URL): Promise<Response> {
        const url = String(input);
        const found = stubbed.find((entry) => url.includes(entry.url));
        const body = found === undefined ? "{}" : JSON.stringify(found.json);
        return new Response(body, {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    },
    sleep: async () => undefined,
});

/**
 * A document built from the given HTML.
 *
 * @param html The page's markup.
 * @param url The page's address, so that `baseURI` is right.
 * @returns The parsed document.
 */
function page(html: string, url: string): Document {
    const dom = new DOMParser().parseFromString(html, "text/html");
    Object.defineProperty(dom, "baseURI", { value: url, configurable: true });
    return dom;
}

describe("the site fixes taken from upstream", () => {
    beforeAll(async () => {
        installFetchClient(client);
        setParserServices(services);
        await registerAllParsers();
    });

    it("builds the Wuxiaworld.eu chapter list from the URLs on the page", async () => {
        const parser = legacyRegistry.fetchByUrl("https://wuxiaworld.eu/novel/my-story");
        expect(parser).not.toBeNull();

        const dom = page(
            `<html><body>
                <a href="/chapter/my-story-1">One</a>
                <a href="/chapter/my-story-2">Two</a>
                <a href="/chapter/my-story-3">Three</a>
            </body></html>`,
            "https://wuxiaworld.eu/novel/my-story",
        );

        const chapters = (await parser!.getChapterUrls(dom)) as Array<{
            sourceUrl: string;
            title: string;
        }>;

        expect(chapters.map((c) => c.sourceUrl)).toEqual([
            "https://wuxiaworld.eu/chapter/my-story-1",
            "https://wuxiaworld.eu/chapter/my-story-2",
            "https://wuxiaworld.eu/chapter/my-story-3",
        ]);
    });

    it("reads the Wuxiaworld.eu chapter text from where the site now puts it", () => {
        const parser = legacyRegistry.fetchByUrl("https://wuxiaworld.eu/novel/my-story");
        const dom = page(
            `<html><body><div id="chapter-content"><p>The words.</p></div></body></html>`,
            "https://wuxiaworld.eu/chapter/my-story-1",
        );

        const content = parser!.findContent(dom);
        expect(content).not.toBeNull();
        expect(content!.id).toBe("chapter-content");
    });

    it("reads the Alicesw chapter list from its JSON, and leaves the locked ones unticked", async () => {
        stubbed = [
            {
                url: "/api/v1/books/42/chapters",
                json: {
                    data: [
                        { chapter_no: 1, title: "First", is_unlocked: true },
                        { chapter_no: 2, title: "Second", is_unlocked: false },
                    ],
                },
            },
        ];

        const parser = legacyRegistry.fetchByUrl("https://alicesw.com/book/42");
        expect(parser).not.toBeNull();

        const dom = page(
            `<html><body><script>{"bookId\\":42}</script></body></html>`,
            "https://alicesw.com/book/42",
        );

        const chapters = (await parser!.getChapterUrls(dom)) as Array<{
            sourceUrl: string;
            title: string;
            isIncludeable?: boolean;
        }>;

        expect(chapters.map((c) => c.sourceUrl)).toEqual([
            "https://www.alicesw.com/read/1",
            "https://www.alicesw.com/read/2",
        ]);
        // A chapter that can be read is one to include; a locked one is not.
        expect(chapters[0]!.isIncludeable).toBe(true);
        expect(chapters[1]!.isIncludeable).toBe(false);
    });

    it("keeps the Alicesw books' language", () => {
        const parser = legacyRegistry.fetchByUrl("https://alicesw.com/book/42");
        expect(parser).not.toBeNull();
        expect((parser as unknown as { extractLanguage(): string }).extractLanguage()).toBe(
            "zh-CN",
        );
    });

    it("refuses to read Wattpad, which asked not to be scraped", () => {
        for (const host of ["wattpad.com", "wattpad.com.vn"]) {
            const parser = legacyRegistry.fetchByUrl(`https://${host}/`);
            expect(parser).not.toBeNull();

            const message = (parser as unknown as { disabled(): unknown }).disabled();
            const text = typeof message === "function" ? (message as () => unknown)() : message;

            expect(typeof text).toBe("string");
            expect(String(text)).not.toBe("");
        }

        expect(HttpClient.blockedSites.has("wattpad.com")).toBe(true);
    });

    it("puts the file a Pawchive post carries into the chapter", () => {
        // Pawchive is chosen by a rule that reads the page, so it needs the
        // document as well as the address.
        const dom = page("<html><body></body></html>", "https://pawchive.pw/post/7");
        const parser = legacyRegistry.fetch("https://pawchive.pw/post/7", dom);
        expect(parser).not.toBeNull();

        const built = (
            parser as unknown as {
                buildChapter(post: unknown, url: string): Document;
            }
        ).buildChapter(
            {
                title: "A post",
                content: "<p>The words.</p>",
                attachments: [],
                file: { name: "art.png", path: "/x/art.png", server: "https://img.pawchive.pw" },
            },
            "https://pawchive.pw/post/7",
        );

        const heading = [...built.querySelectorAll("h2")].map((h) => h.textContent);
        expect(heading).toContain("File");

        const image = built.querySelector("img");
        expect(image).not.toBeNull();
        expect(image!.getAttribute("alt")).toBe("art.png");
        expect(image!.getAttribute("src")).toContain("/thumbnail/data/x/art.png");

        // The image is linked to the full-size copy.
        const link = built.querySelector("a");
        expect(link).not.toBeNull();
        expect(link!.getAttribute("href")).toBe("https://img.pawchive.pw/data/x/art.png");
    });
});
