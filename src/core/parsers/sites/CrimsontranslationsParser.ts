import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface CrimsonChapterContent {
    title: string;
    content: string;
    footnote?: string | null;
    chapter_author_note?: string | null;
    chapter_tl_note?: string | null;
}

interface CrimsonChapterResponse {
    chapterContent: CrimsonChapterContent;
}

parserFactory.register("crimsontranslations.com", () => new CrimsontranslationsParser());

export class CrimsontranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ol.grid");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#root");
    }

    override async fetchChapter(url: string) {
        const contentUrl = url.replace(".com/", ".com/api/");
        const xhr = await HttpClient.fetchJson<CrimsonChapterResponse>(contentUrl);
        const doc = this.jsonToHtml(xhr.json.chapterContent);
        return doc;
    }

    jsonToHtml(json: CrimsonChapterContent) {
        const newDoc = Parser.makeEmptyDocForContent();
        const header = newDoc.dom.createElement("h1");
        header.textContent = json.title;
        newDoc.content.appendChild(header);
        this.insertParagraphs(json.content, newDoc.content, newDoc.dom);
        this.addSection(json.footnote, newDoc.content, newDoc.dom, "Footnote:");
        this.addSection(json.chapter_author_note, newDoc.content, newDoc.dom, "Author Note:");
        this.addSection(json.chapter_tl_note, newDoc.content, newDoc.dom, "TL Note:");
        return newDoc.dom;
    }

    addSection(
        paragraphs: string | null | undefined,
        content: Element,
        dom: Document,
        title: string,
    ) {
        if (paragraphs != null) {
            const header = dom.createElement("h2");
            header.textContent = title;
            content.appendChild(header);
            this.insertParagraphs(paragraphs, content, dom);
        }
    }

    insertParagraphs(paragraphs: string, content: Element, dom: Document) {
        for (const text of paragraphs.replace(/\n\n/g, "\r\n").split("\r\n")) {
            const p = dom.createElement("p");
            p.appendChild(dom.createTextNode(text));
            content.appendChild(p);
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.border-2.text-tertiary")];
    }
}
