import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface FanficusChapterResponse {
    value: {
        title: string;
        text: string;
    };
}

parserFactory.register("fanficus.com", () => new FanficusParser());

export class FanficusParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector(".ff-chapters-body");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override async fetchChapter(url: string) {
        const path = new URL(url).pathname;
        const contentUrl =
            "https://fanficus-server-mirror-879c30cd977f.herokuapp.com/api/v1" + path;
        const xhr = await HttpClient.fetchJson(contentUrl);
        const doc = this.jsonToHtml(xhr.json as FanficusChapterResponse);
        return doc;
    }

    jsonToHtml(json: FanficusChapterResponse) {
        const newDoc = Parser.makeEmptyDocForContent();
        const header = newDoc.dom.createElement("h1");
        header.textContent = json.value.title;
        newDoc.content.appendChild(header);
        const doc = util.sanitize("<div id='start'>" + json.value.text + "</div>");
        const startEl = doc.querySelector("div#start");
        if (startEl) {
            newDoc.content.appendChild(startEl);
        }
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("app-post-main-info")];
    }
}
