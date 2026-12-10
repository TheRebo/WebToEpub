import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("webnovelonline.com", () => new WebNovelOnlineParser());

export class WebNovelOnlineParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("div.chapter-list a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
        return Promise.resolve(chapters.reverse());
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.novel-dexc h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(
            "div.novel-desc > div.info > p:nth-child(1) > span:nth-child(2)",
        );
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book");
    }

    override async fetchChapter(url: string) {
        const xhr = await HttpClient.wrapFetch(url);
        return WebNovelOnlineParser.buildContentHtml(xhr.responseXML, url);
    }

    static buildContentHtml(dom: Document, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = dom.querySelector("div.chapter-info h3");
        if (title !== null) {
            newDoc.content.appendChild(title);
        }
        const text = WebNovelOnlineParser.getStringWithContent(dom);
        if (text.includes("</p>")) {
            WebNovelOnlineParser.addHtmlToDocument(newDoc.content, text);
        } else {
            WebNovelOnlineParser.addTextToDocument(newDoc, text);
        }
        return newDoc.dom;
    }

    static addTextToDocument(newDoc: { dom: Document; content: Element }, text: string) {
        const paragraphs = text.split("\n").filter((p) => p !== null && 0 < p.length);
        for (const text of paragraphs) {
            const p = newDoc.dom.createElement("p");
            p.appendChild(newDoc.dom.createTextNode(text));
            newDoc.content.appendChild(p);
        }
    }

    static addHtmlToDocument(content: Element, text: string) {
        text = '<div id="raw">' + text + "</div>";
        const rawDom = util.sanitize(text);
        const raw = rawDom.querySelector("div#raw");
        if (raw !== null) {
            content.appendChild(raw);
        }
    }

    static getStringWithContent(dom: Document): string {
        const script = [...dom.querySelectorAll("script")]
            .map((s) => s.textContent)
            .filter((t) => t.includes("window._INITIAL_DATA_"))[0];
        if (!script) {
            return "";
        }
        const index = script.indexOf("[");
        const json = script.substring(index, script.length - 1);
        const content = (JSON.parse(json) as Array<{ chapter?: string } | null>).filter(
            (o): o is { chapter: string } => o != null && o.chapter !== undefined,
        );
        return content[0]?.chapter ?? "";
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel-desc, div.summary")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "div.action");
    }
}
