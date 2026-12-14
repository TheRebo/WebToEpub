import { describe, expect, it } from "vitest";
import { normalizeUrlForCompare, safeForFileName } from "../../src/core/util/primitives";

describe("safeForFileName", () => {
    it("replaces characters that are illegal on Windows", () => {
        expect(safeForFileName('a/b\\c:d*e?f"g<h>i|j')).toBe("a-b-c-d-e-f-g-h-i-j");
    });

    it("keeps the name usable on every platform", () => {
        expect(safeForFileName("  ...The Story...  ")).toBe("The Story");
        expect(safeForFileName("What Do You Mean?")).toBe("What Do You Mean");
        expect(safeForFileName("???")).toBe("untitled");
        expect(safeForFileName("")).toBe("untitled");
        expect(safeForFileName("   ")).toBe("untitled");
    });

    it("escapes the reserved device names", () => {
        expect(safeForFileName("CON")).toBe("_CON");
        expect(safeForFileName("nul")).toBe("_nul");
        expect(safeForFileName("COM1")).toBe("_COM1");
        expect(safeForFileName("LPT9.txt")).toBe("_LPT9.txt");
        // A name that merely contains a reserved word is fine.
        expect(safeForFileName("CONAN")).toBe("CONAN");
    });

    it("removes control characters", () => {
        expect(safeForFileName("a\u0000b\u001fc\u007fd")).toBe("abcd");
    });

    it("truncates without leaving a trailing dot or space", () => {
        const name = safeForFileName("abcdefghij. klmnop", 12);
        expect(name.length).toBeLessThanOrEqual(12);
        expect(name.endsWith(".")).toBe(false);
        expect(name.endsWith(" ")).toBe(false);
    });
});

describe("normalizeUrlForCompare", () => {
    it("ignores the protocol, the trailing slash and the fragment", () => {
        expect(normalizeUrlForCompare("https://example.com/story/")).toBe(
            normalizeUrlForCompare("http://example.com/story"),
        );
        expect(normalizeUrlForCompare("https://example.com/story#chapter-3")).toBe(
            normalizeUrlForCompare("https://example.com/story"),
        );
    });

    it("keeps the host case-insensitive but the path case-sensitive", () => {
        expect(normalizeUrlForCompare("https://EXAMPLE.com/Story")).toBe(
            normalizeUrlForCompare("https://example.com/Story"),
        );
        expect(normalizeUrlForCompare("https://example.com/story")).not.toBe(
            normalizeUrlForCompare("https://example.com/Story"),
        );
    });

    it("drops tracking parameters but keeps meaningful ones", () => {
        expect(normalizeUrlForCompare("https://example.com/a?utm_source=x&id=7")).toBe(
            "example.com/a?id=7",
        );
        expect(normalizeUrlForCompare("https://example.com/a?id=7")).toBe("example.com/a?id=7");
    });

    it("falls back to a string comparison for a malformed URL", () => {
        expect(normalizeUrlForCompare("  Not A URL  ")).toBe("not a url");
    });
});
