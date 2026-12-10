import { beforeEach, describe, expect, it } from "vitest";
import {
    SiteSelectorStore,
    emptySiteSelectorConfig,
    normaliseHostName,
    validateHostName,
    validateSiteSelectorConfig,
    type SiteSelectorStorage,
} from "../../src/core/storage/site-selectors-store";
import {
    findContentNode,
    generateSelector,
    isTableOfContents,
    scanDocument,
} from "../../src/core/parsers/heuristic-scanner";
import {
    escapeCssIdentifier,
    isParsableSelector,
    isSyntacticallyPlausible,
} from "../../src/core/util/css";

/** An in-memory stand-in for `browser.storage.local`. */
function memoryStorage(): SiteSelectorStorage & { data: Record<string, unknown> } {
    const data: Record<string, unknown> = {};
    return {
        data,
        async get(keys) {
            const names = typeof keys === "string" ? [keys] : (keys ?? []);
            const result: Record<string, unknown> = {};
            for (const name of names) {
                if (name in data) result[name] = data[name];
            }
            return result;
        },
        async set(items) {
            Object.assign(data, items);
        },
        async remove(keys) {
            for (const name of typeof keys === "string" ? [keys] : keys) delete data[name];
        },
    };
}

/** Parse an HTML fragment into a document. */
function parse(html: string): Document {
    return new DOMParser().parseFromString(html, "text/html");
}

describe("normaliseHostName", () => {
    it("lower-cases the name and drops the www prefix", () => {
        expect(normaliseHostName("WWW.Example.COM")).toBe("example.com");
        expect(normaliseHostName("  Example.com  ")).toBe("example.com");
    });

    it("leaves a name without a www prefix alone", () => {
        expect(normaliseHostName("example.com")).toBe("example.com");
    });
});

describe("validateHostName", () => {
    it("accepts a plain host name", () => {
        expect(validateHostName("example.com")).toBe("example.com");
        expect(validateHostName("sub.example.com")).toBe("sub.example.com");
        expect(validateHostName("example.co.uk")).toBe("example.co.uk");
    });

    it("canonicalises the name the way the URL parser does", () => {
        expect(validateHostName("EXAMPLE.com")).toBe("example.com");
        expect(validateHostName("  Example.com  ")).toBe("example.com");
        expect(validateHostName("example.com.")).toBe("example.com");
    });

    it("strips the www prefix, so www and the bare host are one site", () => {
        expect(validateHostName("www.example.com")).toBe("example.com");
        expect(validateHostName("WWW.Example.com")).toBe("example.com");
    });

    it("drops the port, which is not part of a host name", () => {
        expect(validateHostName("example.com:8080")).toBe("example.com");
    });

    it("rejects a whole URL", () => {
        expect(validateHostName("https://evil.example/")).toBeNull();
        expect(validateHostName("http://evil.example")).toBeNull();
        expect(validateHostName("javascript:alert(1)")).toBeNull();
    });

    it("rejects a name carrying a path, a query or a fragment", () => {
        expect(validateHostName("evil.example/path")).toBeNull();
        expect(validateHostName("evil.example?x=1")).toBeNull();
        expect(validateHostName("evil.example#f")).toBeNull();
    });

    it("rejects a wildcard, which would name every host", () => {
        expect(validateHostName("*.example.com")).toBeNull();
        expect(validateHostName("*")).toBeNull();
    });

    it("rejects credentials", () => {
        expect(validateHostName("user@evil.example")).toBeNull();
    });

    it("rejects an empty or malformed name", () => {
        expect(validateHostName("")).toBeNull();
        expect(validateHostName("   ")).toBeNull();
        expect(validateHostName("not a host")).toBeNull();
        expect(validateHostName("www..")).toBeNull();
    });
});

describe("validateSiteSelectorConfig", () => {
    it("accepts a usable configuration", () => {
        const config = validateSiteSelectorConfig({
            contentCss: "div.chapter",
            titleCss: "h1",
            removeCss: ".ad",
            testUrl: "https://example.com/1",
        });
        expect(config?.contentCss).toBe("div.chapter");
        expect(config?.titleCss).toBe("h1");
    });

    it("rejects a missing content selector", () => {
        expect(validateSiteSelectorConfig({ contentCss: "" })).toBeNull();
        expect(validateSiteSelectorConfig({})).toBeNull();
    });

    it("rejects a selector the browser cannot parse", () => {
        expect(validateSiteSelectorConfig({ contentCss: "[" })).toBeNull();
        expect(validateSiteSelectorConfig({ contentCss: "div[a=" })).toBeNull();
    });

    it("rejects a value that is not an object", () => {
        expect(validateSiteSelectorConfig("div.chapter")).toBeNull();
        expect(validateSiteSelectorConfig(null)).toBeNull();
        expect(validateSiteSelectorConfig([])).toBeNull();
    });

    it("defaults the optional fields to empty strings", () => {
        const config = validateSiteSelectorConfig({ contentCss: "div.chapter" });
        expect(config?.titleCss).toBe("");
        expect(config?.removeCss).toBe("");
    });

    it("clears unparsable optional selectors", () => {
        const config = validateSiteSelectorConfig({
            contentCss: "div.chapter",
            titleCss: "h1[",
            removeCss: ".ad(",
        });
        expect(config?.titleCss).toBe("");
        expect(config?.removeCss).toBe("");
    });
});

describe("SiteSelectorStore", () => {
    let storage: ReturnType<typeof memoryStorage>;
    let store: SiteSelectorStore;

    beforeEach(() => {
        storage = memoryStorage();
        store = new SiteSelectorStore(storage);
    });

    it("saves and reads back a configuration", async () => {
        await store.setForHost("example.com", {
            contentCss: "div.chapter",
            titleCss: "h1",
            removeCss: ".ad",
            testUrl: "https://example.com/1",
        });
        const config = await store.getForHost("example.com");
        expect(config?.contentCss).toBe("div.chapter");
    });

    it("normalises the host name, so www is the same site", async () => {
        await store.setForHost("WWW.Example.com", {
            ...emptySiteSelectorConfig(),
            contentCss: "div.chapter",
        });
        expect(await store.getForHost("example.com")).not.toBeNull();
    });

    it("refuses to save an unusable selector", async () => {
        await expect(
            store.setForHost("example.com", {
                ...emptySiteSelectorConfig(),
                contentCss: "[",
            }),
        ).rejects.toThrow();
    });

    it("ignores an empty host name", async () => {
        await expect(
            store.setForHost("   ", {
                ...emptySiteSelectorConfig(),
                contentCss: "div.chapter",
            }),
        ).rejects.toThrow();
        expect((await store.list()).size).toBe(0);
    });

    it("refuses a host name that is not a host name", async () => {
        // A whole URL, a path or a wildcard would file the configuration
        // under a key that no lookup would ever produce.
        for (const hostName of [
            "https://evil.example/",
            "evil.example/path",
            "*.example.com",
            "user@evil.example",
        ]) {
            await expect(
                store.setForHost(hostName, {
                    ...emptySiteSelectorConfig(),
                    contentCss: "div.chapter",
                }),
            ).rejects.toThrow();
        }
        expect((await store.list()).size).toBe(0);
    });

    it("files a configuration under the same key for www and the bare host", async () => {
        // The migrated parser looks a host name up with the raw host name,
        // `www.` and all. Both spellings have to land on one key, or the
        // saved selectors are silently ignored on every www site.
        await store.setForHost("www.example.com", {
            ...emptySiteSelectorConfig(),
            contentCss: "div.chapter",
        });
        expect(await store.getForHost("www.example.com")).not.toBeNull();
        expect(await store.getForHost("example.com")).not.toBeNull();
        expect((await store.list()).size).toBe(1);
    });

    it("keeps both configurations when two saves overlap", async () => {
        // Saving a configuration is a read-modify-write: the saved set is
        // read, one entry is changed, and the whole set is written back. Two
        // saves that overlap each read the same snapshot, so the second write
        // drops the first one's configuration — and the user is left with one
        // selector instead of two, with nothing to say so.
        await Promise.all([
            store.setForHost("a.example", {
                ...emptySiteSelectorConfig(),
                contentCss: "div.a",
            }),
            store.setForHost("b.example", {
                ...emptySiteSelectorConfig(),
                contentCss: "div.b",
            }),
        ]);

        const all = await store.list();
        expect(all.size).toBe(2);
        expect(all.get("a.example")?.contentCss).toBe("div.a");
        expect(all.get("b.example")?.contentCss).toBe("div.b");
    });

    it("drops a stored configuration whose key is not a host name", async () => {
        await store.hydrate();
        storage.data["kintsugi.siteSelectors"] = {
            "https://evil.example/": { contentCss: "div.chapter" },
        };
        await store.hydrate();
        expect((await store.list()).size).toBe(0);
    });

    it("removes a configuration", async () => {
        await store.setForHost("example.com", {
            ...emptySiteSelectorConfig(),
            contentCss: "div.chapter",
        });
        await store.removeForHost("example.com");
        expect(await store.getForHost("example.com")).toBeNull();
    });

    it("exposes the configurations synchronously once hydrated", async () => {
        await store.hydrate();
        await store.setForHost("example.com", {
            ...emptySiteSelectorConfig(),
            contentCss: "div.chapter",
        });
        expect(store.peek("example.com")?.contentCss).toBe("div.chapter");
    });

    it("drops a stored configuration that no longer validates", async () => {
        await store.hydrate();
        storage.data["kintsugi.siteSelectors"] = { "example.com": { contentCss: "[" } };
        await store.hydrate();
        expect((await store.list()).size).toBe(0);
    });

    it("does not report a configuration that was never written", async () => {
        // The cache is only replaced once the write has succeeded. A failed
        // write must not leave the store claiming a configuration that was
        // never saved.
        const failing: SiteSelectorStorage = {
            ...storage,
            async set() {
                throw new Error("the disk is full");
            },
        };
        const failingStore = new SiteSelectorStore(failing);
        await expect(
            failingStore.setForHost("example.com", {
                ...emptySiteSelectorConfig(),
                contentCss: "div.chapter",
            }),
        ).rejects.toThrow("the disk is full");

        expect(await failingStore.getForHost("example.com")).toBeNull();
        expect(failingStore.peek("example.com")).toBeNull();
    });
});

describe("the CSS helpers", () => {
    it("rejects an unbalanced bracket", () => {
        expect(isSyntacticallyPlausible("div[a")).toBe(false);
        expect(isSyntacticallyPlausible("div:not(.a")).toBe(false);
        expect(isSyntacticallyPlausible("div[a")).toBe(false);
    });

    it("rejects an unterminated string", () => {
        expect(isSyntacticallyPlausible('div[a="x]')).toBe(false);
    });

    it("rejects an empty selector", () => {
        expect(isSyntacticallyPlausible("   ")).toBe(false);
    });

    it("rejects mismatched bracket types and accepts escaped characters", () => {
        expect(isSyntacticallyPlausible('div[class="a")')).toBe(false);
        expect(isSyntacticallyPlausible("div.w-\\[100px\\]")).toBe(true);
        expect(isSyntacticallyPlausible('a[title="foo\\"bar"]')).toBe(true);
    });

    it("accepts the ordinary shapes", () => {
        for (const selector of [
            "div.chapter",
            "#chapter",
            "article .entry-content",
            "div:not(.ad)",
            'a[href^="/chapter"]',
        ]) {
            expect(isSyntacticallyPlausible(selector)).toBe(true);
            expect(isParsableSelector(selector)).toBe(true);
        }
    });

    it("escapes an identifier", () => {
        expect(escapeCssIdentifier("a b")).toBe("a\\ b");
    });
});

describe("isTableOfContents", () => {
    it("recognises a page that is mostly links", () => {
        const dom = parse(
            "<body><ul>" +
                Array.from(
                    { length: 20 },
                    (_, index) => `<li><a href='/c/${index}'>Chapter ${index}</a></li>`,
                ).join("") +
                "</ul></body>",
        );
        expect(isTableOfContents(dom)).toBe(true);
    });

    it("recognises a chapter page", () => {
        const dom = parse(
            "<body><h1>Chapter One</h1><div id='c'><p>" +
                "The story goes on and on and on, with plenty of prose in it. ".repeat(20) +
                "</p></div></body>",
        );
        expect(isTableOfContents(dom)).toBe(false);
    });

    it("says no for an empty page", () => {
        expect(isTableOfContents(parse("<body></body>"))).toBe(false);
    });
});

describe("findContentNode", () => {
    it("finds the element that holds the prose", () => {
        const dom = parse(
            "<body><div id='wrap'><div class='chapter-content'><p>one</p><p>two</p><p>three</p></div></div></body>",
        );
        const node = findContentNode(dom);
        expect(node?.className).toBe("chapter-content");
    });

    it("ignores an element that looks like navigation", () => {
        const dom = parse(
            "<body><div class='sidebar'><p>a</p><p>b</p><p>c</p><p>d</p></div>" +
                "<div class='text'><p>a</p><p>b</p><p>c</p><p>d</p></div></body>",
        );
        const node = findContentNode(dom);
        expect(node?.className).toBe("text");
    });
});

describe("generateSelector", () => {
    it("prefers an id", () => {
        const dom = parse("<body><div id='chapter'>x</div></body>");
        expect(generateSelector(dom.querySelector("#chapter") as Element)).toBe("#chapter");
    });

    it("falls back to the classes", () => {
        const dom = parse("<body><div class='a b'>x</div></body>");
        expect(generateSelector(dom.querySelector("div") as Element)).toBe(".a.b");
    });

    it("falls back to the tag name", () => {
        const dom = parse("<body><article>x</article></body>");
        expect(generateSelector(dom.querySelector("article") as Element)).toBe("article");
    });
});

describe("scanDocument", () => {
    it("proposes a content selector for a chapter page", () => {
        const dom = parse(
            "<body><h1>Chapter One</h1><div class='chapter-content'>" +
                "<p>The story goes on and on and on, with plenty of prose in it. ".repeat(20) +
                "</p></div></body>",
        );
        const result = scanDocument(dom);
        expect(result.status).toBe("success");
        expect(result.contentCss).toBe(".chapter-content");
        expect(result.titleCss).toBe("h1");
    });

    it("reports a table of contents instead of guessing", () => {
        const dom = parse(
            "<body><ul>" +
                Array.from(
                    { length: 20 },
                    (_, index) => `<li><a href='/c/${index}'>Chapter ${index}</a></li>`,
                ).join("") +
                "</ul></body>",
        );
        expect(scanDocument(dom).status).toBe("toc_detected");
    });

    it("proposes a selector that the browser can parse", () => {
        const dom = parse(
            "<body><div class='chapter-content'>" +
                "<p>The story goes on and on and on, with plenty of prose in it. ".repeat(20) +
                "</p></div></body>",
        );
        const result = scanDocument(dom);
        expect(() => document.querySelector(result.contentCss)).not.toThrow();
    });
});
