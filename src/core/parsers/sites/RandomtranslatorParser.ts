import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface RandomtranslatorChapterItem {
    id: number | string;
    sequence_number: number;
    translated_title: string;
    is_restricted: boolean;
}

interface RandomtranslatorTag {
    translated_name: string;
}

interface RandomtranslatorBookInfo {
    chapters: RandomtranslatorChapterItem[];
    translated_title: string;
    translated_author: string;
    tags: RandomtranslatorTag[];
    translated_category: string;
    ai_description: string;
    image_url: string;
}

interface RandomtranslatorChapterContent {
    translated_title: string;
    translated_content: string;
}

parserFactory.register("randomtranslator.com", () => new RandomtranslatorParser());

export class RandomtranslatorParser extends Parser {
    title: string = "";
    author: string = "";
    tags: string[] = [];
    description: string = "";
    img: string | null = null;

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const regex = /\/novel\/.+/;
        const bookhash = dom.baseURI.match(regex)?.[0]?.slice(7) ?? "";
        const bookinfo = (
            await HttpClient.fetchJson("https://api.randomtranslator.com/api/v1/novels/" + bookhash)
        ).json as RandomtranslatorBookInfo;
        const chapterssorted = [...bookinfo.chapters].sort(
            (a, b) => a.sequence_number - b.sequence_number,
        );
        const chapters = chapterssorted.map((a) => ({
            sourceUrl: "https://www.randomtranslator.com/chapter/" + a.id,
            title: a.translated_title,
            isIncludeable: !a.is_restricted,
        }));
        return chapters;
    }

    override async loadEpubMetaInfo(dom: Document) {
        const regex = /\/novel\/.+/;
        const bookhash = dom.baseURI.match(regex)?.[0]?.slice(7) ?? "";
        const bookinfo = (
            await HttpClient.fetchJson("https://api.randomtranslator.com/api/v1/novels/" + bookhash)
        ).json as RandomtranslatorBookInfo;
        this.title = bookinfo.translated_title;
        this.author = bookinfo.translated_author;
        this.tags = bookinfo.tags.map((a) => a.translated_name);
        this.tags = this.tags.concat(bookinfo.translated_category);
        this.description = bookinfo.ai_description;
        this.img = bookinfo.image_url;
        return;
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractAuthor() {
        return this.author;
    }

    override extractSubject() {
        const tags = this.tags;
        return tags.join(", ");
    }

    override extractDescription() {
        return this.description.trim();
    }

    override findCoverImageUrl() {
        return this.img;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override async fetchChapter(url: string) {
        const restUrl = this.toRestUrl(url);
        const json = (await HttpClient.fetchJson(restUrl)).json as RandomtranslatorChapterContent;
        return this.buildChapter(json, url);
    }

    toRestUrl(url: string) {
        const leaves = url.split("/");
        const id = leaves[leaves.length - 1];
        return "https://api.randomtranslator.com/api/v1/chapters/" + id;
    }

    buildChapter(json: RandomtranslatorChapterContent, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json.translated_title;
        newDoc.content.appendChild(title);
        const text = json.translated_content.replace("\n\n", "\n").split("\n");
        const br = newDoc.dom.createElement("br");
        for (const element of text) {
            const pnode = newDoc.dom.createElement("p");
            pnode.textContent = element;
            newDoc.content.appendChild(pnode);
            newDoc.content.appendChild(br);
        }
        return newDoc.dom;
    }
}
