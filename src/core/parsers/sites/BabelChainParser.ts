import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface BabelChainChapterItem {
    canonicalName: string;
    name: string;
}

interface BabelChainChaptersJson {
    data: BabelChainChapterItem[];
}

interface BabelChainContentJson {
    data: {
        name?: string;
        canonicalName: string;
        content: string;
    };
}

//dead url/ parser
parserFactory.register("novel.babelchain.org", () => new BabelChainParser());
//dead url
parserFactory.register("babelnovel.com", () => new BabelChainParser());

export class BabelChainParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        let chapters = this.extractChapterList(dom);
        if (chapters.length === 0) {
            const url = dom.baseURI + "/chapters";
            const chapterDom = (await HttpClient.wrapFetch(url)).responseXML;
            chapters = this.extractChapterList(chapterDom);
        }
        return chapters;
    }

    findDiv(element: ParentNode, classPrefix: string) {
        const candidates = [...element.querySelectorAll("div")].filter((e) =>
            e.className.startsWith(classPrefix),
        );
        return 0 < candidates.length ? (candidates[0] ?? null) : null;
    }

    extractChapterList(dom: Document) {
        const menu = this.findDiv(dom, "chapters_list__ttW1Q");
        return menu === null ? [] : util.hyperlinksToChapterList(menu);
    }

    static jsonToChapters(json: BabelChainChaptersJson, chapterUrlBase: string) {
        return json.data.map((e) => ({
            sourceUrl: chapterUrlBase + e.canonicalName,
            title: e.name,
            newArc: null,
        }));
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override findCoverImageUrl(dom: Document) {
        const coverImage = this.findDiv(dom, "book-info_wrapper");
        return coverImage?.querySelector("img")?.src ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const synopsis = this.findDiv(dom, "book-info_synopsis-wrapper");
        return synopsis === null ? [] : [synopsis];
    }

    override async fetchChapter(url: string) {
        const rateLimitTo20PagePerMinute = 3000;
        await util.sleep(rateLimitTo20PagePerMinute);
        const contentUrl =
            url.replace("//babelnovel.com/", "//api.babelnovel.com/v1/") + "/content";
        const xhr = await HttpClient.fetchJson<BabelChainContentJson>(contentUrl);
        const doc = BabelChainParser.jsonToHtml(xhr.json, contentUrl);
        return doc;
    }

    static jsonToHtml(json: BabelChainContentJson, contentUrl: string) {
        const newDoc = Parser.makeEmptyDocForContent(contentUrl);
        const header = newDoc.dom.createElement("h1");
        header.textContent = json.data.name || json.data.canonicalName;
        newDoc.content.appendChild(header);
        const paragraphs = json.data.content.split("\n\n").filter((p) => !util.isNullOrEmpty(p));
        for (const text of paragraphs) {
            const p = newDoc.dom.createElement("p");
            p.appendChild(newDoc.dom.createTextNode(text));
            newDoc.content.appendChild(p);
        }
        return newDoc.dom;
    }
}
