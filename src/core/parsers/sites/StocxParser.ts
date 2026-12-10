import { Parser, type Chapter, type WebPage } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("sto.cx", () => new StocxParser());

export class StocxParser extends Parser {
    static utf8decoder: TextDecoder | null = null;
    static utf8encoder: TextEncoder | null = null;
    static chapterGenTag = "ANP_goToPage(";

    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const scripts = StocxParser.findScriptElementWithChapterInfo(dom);
        const chapters: Chapter[] = [];
        const firstScript = scripts[0];
        if (firstScript !== undefined) {
            const chapInfo = StocxParser.extractChapterGenInfo(firstScript);
            for (let i = 1; i <= chapInfo.maxPage; ++i) {
                chapters.push({
                    sourceUrl: `https://www.sto.cx/book-${chapInfo.bookId}-${i}.html`,
                    title: `${i}`,
                });
            }
        }
        return Promise.resolve(chapters);
    }

    static findScriptElementWithChapterInfo(dom: Document) {
        return [...dom.querySelectorAll("script")]
            .filter((s) => s.textContent.includes(StocxParser.chapterGenTag))
            .map((s) => s.textContent);
    }

    static extractChapterGenInfo(script: string) {
        const index = script.indexOf(StocxParser.chapterGenTag);
        const split = script.substring(index).split(",");
        return {
            bookId: parseInt(split[1] ?? "0"),
            maxPage: parseInt(split[2] ?? "0"),
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#BookContent");
    }

    override extractLanguage() {
        return "cn";
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        const fix = StocxParser.getTextNodesToFixUp(content);
        for (const node of fix) {
            if (node.nodeValue !== null) {
                node.nodeValue = StocxParser.fixMangledText(node.nodeValue);
            }
        }
    }

    static getTextNodesToFixUp(content: Element) {
        let n: Node | null = null;
        const nodes: Node[] = [];
        const walk = document.createTreeWalker(content, NodeFilter.SHOW_TEXT, null);
        while ((n = walk.nextNode()) !== null) {
            if (n.nodeValue !== null && n.nodeValue.includes("%")) {
                nodes.push(n);
            }
        }
        return nodes;
    }

    static fixMangledText(text: string) {
        const bytes: number[] = [];
        let i = 0;
        while (i < text.length) {
            if (StocxParser.isEncodeddByte(text, i)) {
                bytes.push(StocxParser.decodeByte(text, i));
                i += 3;
            } else {
                const utf = StocxParser.getUtf8encoder().encode(text[i] ?? "");
                for (const u of utf) {
                    bytes.push(u);
                }
                ++i;
            }
        }
        return StocxParser.getUtf8decoder().decode(new Uint8Array(bytes));
    }

    static isEncodeddByte(text: string, index: number) {
        return (
            index + 2 < text.length &&
            text[index] === "%" &&
            StocxParser.isHexChar(text[index + 1] ?? "") &&
            StocxParser.isHexChar(text[index + 2] ?? "")
        );
    }

    static isHexChar(char: string) {
        return !isNaN(parseInt(char[0] ?? "", 16));
    }

    static decodeByte(text: string, index: number) {
        return parseInt(text.substring(index + 1, index + 3), 16);
    }

    static getUtf8decoder(): TextDecoder {
        if (StocxParser.utf8decoder === null) {
            StocxParser.utf8decoder = new TextDecoder("utf-8");
        }
        return StocxParser.utf8decoder;
    }

    static getUtf8encoder(): TextEncoder {
        if (StocxParser.utf8encoder === null) {
            StocxParser.utf8encoder = new TextEncoder();
        }
        return StocxParser.utf8encoder;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }
}
