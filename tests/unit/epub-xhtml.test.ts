/**
 * Turning a chapter's HTML into XHTML.
 *
 * A chapter is written into the book as XHTML, which is XML. HTML's
 * serialiser leaves the elements that have no content unclosed, so a chapter
 * with a line break, a horizontal rule or an image produced a file that was
 * not well-formed XML — and a reader that checks would refuse the whole
 * book, not just the chapter.
 *
 * These tests check the property that matters: the chapter parses as XML.
 */
import { describe, expect, it } from "vitest";
import { serializeAsXml } from "../../src/core/epub/xhtml";
import { packEpub } from "../../src/core/epub/packer";
import { sanitizeHtml } from "../../src/core/util/sanitize";

/** Parse a string as XML, failing loudly if it is not well formed. */
function parseXml(xml: string): Document {
    const dom = new DOMParser().parseFromString(xml, "application/xml");
    const error = dom.querySelector("parsererror");
    if (error) throw new Error(`Not well-formed XML: ${error.textContent}`);
    return dom;
}

/** The body of a packed chapter. */
function chapterBody(contentHtml: string): string {
    const packed = packEpub([{ sourceUrl: "https://example.com/one", title: "One", contentHtml }], {
        title: "A Story",
    });
    const file = packed.files.find((entry) => entry.path.endsWith("chapter-0001.xhtml"));
    return typeof file?.content === "string" ? file.content : "";
}

/**
 * Build a CDATA node.
 *
 * The HTML parser does not make one and the DOM in the tests does not have
 * `createCDATASection`, so the node is described by hand.
 */
function makeCdataNode(text: string): Node {
    return {
        nodeType: 4,
        nodeValue: text,
        childNodes: [],
    } as unknown as Node;
}

/** Build a fragment holding the given nodes. */
function makeFragment(children: Node[]): DocumentFragment {
    return { childNodes: children } as unknown as DocumentFragment;
}

describe("serializeAsXml", () => {
    it("closes the elements that have no content", () => {
        const document = new DOMParser().parseFromString(
            "<p>Hello</p><br><hr><img src='a.png' alt='x'>",
            "text/html",
        );
        const xml = serializeAsXml(document.body);

        expect(xml).toContain("<br />");
        expect(xml).toContain("<hr />");
        expect(xml).toContain('<img src="a.png" alt="x" />');
        expect(xml).not.toMatch(/<br>/);
        expect(xml).not.toMatch(/<hr>/);
    });

    it("escapes the characters XML reserves", () => {
        const document = new DOMParser().parseFromString(
            '<p>Tom &amp; Jerry said "<b>no</b>"</p>',
            "text/html",
        );
        const xml = serializeAsXml(document.body);

        expect(xml).toContain("&amp;");
        expect(xml).not.toContain("& ");
        parseXml(`<root>${xml}</root>`);
    });

    it("escapes an attribute's value", () => {
        const document = new DOMParser().parseFromString(
            `<a href="https://example.com/?a=1&amp;b=2">link</a>`,
            "text/html",
        );
        const xml = serializeAsXml(document.body);

        expect(xml).toContain("&amp;");
        parseXml(`<root>${xml}</root>`);
    });

    it("drops the comments", () => {
        const document = new DOMParser().parseFromString(
            "<p>Hello</p><!-- a note -->",
            "text/html",
        );
        expect(serializeAsXml(document.body)).not.toContain("a note");
    });

    it("keeps a CDATA section from ending early", () => {
        // The HTML parser never makes a CDATA section, so one is built by hand
        // here. A payload holding `]]>` would otherwise close the section and
        // leave the rest of the chapter outside it.
        const section = makeCdataNode("payload ]]> break");
        const xml = serializeAsXml(makeFragment([section]));

        // The canonical way to put `]]>` inside a CDATA section: close it,
        // open a second one, and carry the `>` over.
        expect(xml).toBe("<![CDATA[payload ]]]]><![CDATA[> break]]>");
        expect(xml.match(/<!\[CDATA\[/g)).toHaveLength(2);
        expect(xml.match(/\]\]>/g)).toHaveLength(2);
    });

    it("keeps the text of a CDATA section", () => {
        const section = makeCdataNode("just text");
        const xml = serializeAsXml(makeFragment([section]));

        expect(xml).toBe("<![CDATA[just text]]>");
    });

    it("keeps a namespace declaration that the chapter's root does not have", () => {
        // An `<svg>` inside a chapter carries the namespace that says what it
        // is. Without it, the element is in the XHTML namespace, where it
        // means nothing, and the reader shows a blank space where the
        // picture was.
        const document = new DOMParser().parseFromString(
            "<svg xmlns='http://www.w3.org/2000/svg'><path d='M0 0'/></svg>",
            "text/html",
        );
        const xml = serializeAsXml(document.body);

        expect(xml).toContain('xmlns="http://www.w3.org/2000/svg"');
        parseXml(`<root>${xml}</root>`);
    });

    it("keeps a prefixed namespace declaration", () => {
        // An SVG's `<use>` points at another file with `xlink:href`, and the
        // prefix has to be declared for the document to be well formed.
        const document = new DOMParser().parseFromString(
            "<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink'>" +
                "<use xlink:href='#shape'/></svg>",
            "text/html",
        );
        const xml = serializeAsXml(document.body);

        expect(xml).toContain('xmlns:xlink="http://www.w3.org/1999/xlink"');
        parseXml(`<root>${xml}</root>`);
    });

    it("keeps the case of an SVG element's name", () => {
        // SVG names are case-sensitive. `linearGradient` is not the same
        // element as `lineargradient`, and a reader that is given the
        // lower-cased name does not draw the gradient at all.
        const document = new DOMParser().parseFromString(
            "<svg xmlns='http://www.w3.org/2000/svg'>" +
                "<linearGradient id='g'><stop/></linearGradient>" +
                "<clipPath id='c'/><textPath>x</textPath></svg>",
            "text/html",
        );
        const xml = serializeAsXml(document.body);

        expect(xml).toContain("<linearGradient");
        expect(xml).toContain("<clipPath");
        expect(xml).toContain("<textPath");
        expect(xml).not.toContain("lineargradient");
        parseXml(`<root>${xml}</root>`);
    });

    it("leaves out an attribute whose name XML does not allow", () => {
        // A name carrying a `<` would start a tag where there should be none,
        // and the chapter would stop being well-formed XML — which a reader
        // refuses the whole book over, not just the one chapter.
        const document = new DOMParser().parseFromString(
            "<p foo<bar='1' ok='2'>x</p>",
            "text/html",
        );
        const xml = serializeAsXml(document.body);

        expect(xml).not.toContain("foo<bar");
        expect(xml).toContain('ok="2"');
        parseXml(`<root>${xml}</root>`);
    });

    it("does not repeat the namespace the chapter's root already declares", () => {
        const document = new DOMParser().parseFromString(
            "<div xmlns='http://www.w3.org/1999/xhtml'><p>Hello</p></div>",
            "text/html",
        );
        const xml = serializeAsXml(document.body);

        expect(xml).not.toContain("xmlns=");
    });

    it("drops invalid XML QName attributes and adds xmlns to HTML5 inline SVG", () => {
        const document = new DOMParser().parseFromString(
            '<p :click="x" a:b:c="1">ok</p><svg viewBox="0 0 10 10"><rect /></svg>',
            "text/html",
        );
        const xml = serializeAsXml(document.body);
        expect(xml).not.toContain(":click");
        expect(xml).not.toContain("a:b:c");
        expect(xml).toContain('xmlns="http://www.w3.org/2000/svg"');
        parseXml(`<root>${xml}</root>`);
    });

    it("preserves non-BMP emojis and CJK Extension B characters", () => {
        const body = chapterBody("<p>Hello 😀 𠀀 world</p>");
        expect(body).toContain("😀");
        expect(body).toContain("𠀀");
        parseXml(body);
    });
});

describe("a packed chapter", () => {
    it("is well-formed XML when the content has a line break", () => {
        const body = chapterBody("<p>Hello</p><br><p>Again</p>");
        expect(() => parseXml(body)).not.toThrow();
    });

    it("is well-formed XML when the content has an image", () => {
        const body = chapterBody(
            sanitizeHtml('<p>Look.</p><img src="https://example.com/a.png" alt="x">'),
        );
        expect(() => parseXml(body)).not.toThrow();
    });

    it("is well-formed XML when the content has a horizontal rule", () => {
        const body = chapterBody("<p>Before</p><hr><p>After</p>");
        expect(() => parseXml(body)).not.toThrow();
    });

    it("is well-formed XML when the content has an ampersand", () => {
        const body = chapterBody("<p>Tom &amp; Jerry</p>");
        expect(() => parseXml(body)).not.toThrow();
    });

    it("is well-formed XML when the content has a control character", () => {
        // XML does not allow most control characters at all — not even the
        // ones HTML is happy with. A chapter that carries one produces a file
        // that is not well-formed XML, and a reader that checks refuses the
        // whole book.
        const body = chapterBody("<p>Before\u000BAfter</p>");
        expect(() => parseXml(body)).not.toThrow();
        expect(body).not.toContain("\u000B");
    });

    it("is well-formed XML when a control character is in an attribute", () => {
        const body = chapterBody('<p><a href="https://example.com/?a=\u000Bb">link</a></p>');
        expect(() => parseXml(body)).not.toThrow();
        expect(body).not.toContain("\u000B");
    });

    it("keeps the characters XML does allow", () => {
        // The tab, the line feed and the carriage return are legal in XML, and
        // a chapter that uses them for indentation must keep them.
        const body = chapterBody("<p>One\ttwo</p>");
        expect(body).toContain("\t");
    });

    it("does not repeat the author above the chapter", () => {
        // The metadata names the author; a byline on every chapter is the
        // same line as many times as there are chapters (ADR-0046).
        const packed = packEpub(
            [{ sourceUrl: "https://example.com/one", title: "One", contentHtml: "<p>Hello</p>" }],
            { title: "A Story", author: "A & B" },
        );
        const file = packed.files.find((entry) => entry.path.endsWith("chapter-0001.xhtml"));
        const body = typeof file?.content === "string" ? file.content : "";
        expect(() => parseXml(body)).not.toThrow();
        expect(body).not.toContain("A &amp; B");
        expect(body).not.toContain("chapter-author");
    });

    it("keeps the chapter's text", () => {
        const body = chapterBody("<p>The first chapter.</p>");
        expect(body).toContain("The first chapter.");
    });

    it("rewrites an image's srcset to the packaged copy", () => {
        const imageUrl = "https://example.com/a.png";
        const packed = packEpub(
            [
                {
                    sourceUrl: "https://example.com/one",
                    title: "One",
                    contentHtml: `<img srcset="${imageUrl} 2x" alt="x">`,
                    images: new Map([
                        [
                            imageUrl,
                            {
                                data: new Uint8Array([1, 2, 3]),
                                mediaType: "image/png",
                                url: imageUrl,
                            },
                        ],
                    ]),
                },
            ],
            { title: "A Story" },
        );
        const file = packed.files.find((entry) => entry.path.endsWith("chapter-0001.xhtml"));
        const body = typeof file?.content === "string" ? file.content : "";

        expect(body).not.toContain("https://example.com/a.png");
        expect(body).toContain("../images/");
        expect(body).toContain("2x");
    });

    it("removes an image that was not downloaded", () => {
        const body = chapterBody('<img src="https://example.com/other.png" alt="x">');
        // The image is not in the book. Leaving the reference would point the
        // reader at the site's own servers — which are not in the book, and
        // which the reader's copy of the book has no business calling.
        expect(body).not.toContain("https://example.com/other.png");
        expect(body).not.toContain("<img");
    });

    it("drops unbound attribute prefixes, sanitizes unbound element colons, and preserves nested XHTML/xlink", () => {
        const document = new DOMParser().parseFromString(
            `<p v-bind:class="x">ok</p><foo:bar>text</foo:bar>` +
                `<svg><use xlink:href="#shape"></use><foreignObject></foreignObject></svg>`,
            "text/html",
        );
        const inside = document.createElementNS("http://www.w3.org/1999/xhtml", "p");
        inside.textContent = "inside";
        document.querySelector("foreignObject")?.appendChild(inside);
        const xml = serializeAsXml(document.body);

        expect(xml).not.toContain("v-bind:class");
        expect(xml).toContain("<foo-bar>text</foo-bar>");
        expect(xml).toContain('xmlns:xlink="http://www.w3.org/1999/xlink"');
        expect(xml).toContain('<p xmlns="http://www.w3.org/1999/xhtml">inside</p>');
        parseXml(`<root xmlns="http://www.w3.org/1999/xhtml">${xml}</root>`);
    });
});
