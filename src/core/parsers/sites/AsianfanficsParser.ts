import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface AsianfanficsChapterJson {
    post?: string;
}

parserFactory.register("asianfanfics.com", () => new AsianfanficsParser());

export class AsianfanficsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("aside ul");
        return menu ? util.hyperlinksToChapterList(menu) : [];
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#user-submitted-body");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1#story-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1#chapter-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#bodyText");
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.fetchHtml(url)).responseXML;
        const postApi = this.findPostApi(dom);
        if (!util.isNullOrEmpty(postApi)) {
            const restUrl = "https://www.asianfanfics.com" + postApi;
            let json = (await HttpClient.fetchJson<AsianfanficsChapterJson>(restUrl)).json;
            if (!json.post) {
                json = (await HttpClient.fetchJson<AsianfanficsChapterJson>(restUrl + "?v=1")).json;
            }
            this.addJsonToContent(json, dom);
        }
        return dom;
    }

    findPostApi(dom: Document) {
        return [...dom.querySelectorAll("script")]
            .filter((s) => s.textContent.startsWith("var postApi"))
            .map((s) => s.textContent.split('"')[1])[0];
    }

    addJsonToContent(json: AsianfanficsChapterJson, dom: Document) {
        const content = this.findContent(dom);
        const post = util.sanitize("<div>" + (json.post ?? "") + "</div>").querySelector("div");
        if (content && post) {
            content.append(post);
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#story-description, #story-foreword")];
    }
}
