import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface FlyingLinesChapterData {
    path: string;
    chapter_number: string | number;
    chapter_title: string;
    chapter_content: string;
}

interface FlyingLinesChapterResponse {
    data: FlyingLinesChapterData;
}

parserFactory.register("flying-lines.com", () => new FlyingLinesParser());

export class FlyingLinesParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.chapter-container");
        return Promise.resolve(menu ? util.hyperlinksToChapterList(menu) : []);
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.title h2");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("ul.profile li");
        if (authorLabel === null) {
            return super.extractAuthor(dom);
        }
        util.removeChildElementsMatchingSelector(authorLabel, "span");
        return authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel-thumb");
    }

    // this is basically identical to NovelSpread
    override fetchChapter(url: string) {
        return HttpClient.wrapFetch(url)
            .then(function (xhr) {
                const restUrl = FlyingLinesParser.extractRestUrl(xhr.responseXML);
                return HttpClient.fetchJson<FlyingLinesChapterResponse>(restUrl);
            })
            .then(function (handler) {
                return FlyingLinesParser.buildChapter(handler.json.data);
            });
    }

    static extractRestUrl(dom: Document) {
        const chapterId = dom.querySelector("div.main_body")?.getAttribute("data-chapter-id") ?? "";
        return `https://www.flying-lines.com/chapter/${chapterId}`;
    }

    static buildChapter(json: FlyingLinesChapterData) {
        const base = "https://www.flying-lines.com" + json.path;
        const newDoc = Parser.makeEmptyDocForContent(base);
        const title = newDoc.dom.createElement("h1");
        title.textContent = `${json.chapter_number}. ${json.chapter_title}`;
        newDoc.content.appendChild(title);
        const content = util.sanitize(json.chapter_content);
        for (const n of [...content.body.childNodes]) {
            if (!(n instanceof Element && n.className === "siteCopyrightInfo")) {
                newDoc.content.appendChild(n);
            }
        }
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel-info, div.synopsis-detail")];
    }
}
