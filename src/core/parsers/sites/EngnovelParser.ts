import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface EngnovelChapterListJson {
    list_chap: string;
}

//dead url/ parser
parserFactory.register("engnovel.com", () => new EngnovelParser());

export class EngnovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let chapters = EngnovelParser.extractPartialChapterList(dom);
        const formData = EngnovelParser.getTocFetchInfo(dom);
        chapterUrlsUI.showTocProgress(chapters);
        for (let i = 2; i <= formData.maxPage; ++i) {
            const partialList = await EngnovelParser.fetchPartialChapterList(formData.id, i);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    static getTocFetchInfo(dom: Document) {
        const pagination = [...dom.querySelectorAll("div#pagination a")].map((a) =>
            parseInt(a.getAttribute("data-page") ?? ""),
        );

        return {
            id: dom.querySelector("input#id_post")?.getAttribute("value") ?? "",
            maxPage: Math.max(1, ...pagination),
        };
    }

    static async fetchPartialChapterList(id: string, page: number) {
        const fetchUrl = "https://engnovel.com/wp-admin/admin-ajax.php";
        const options = {
            method: "POST",
            headers: {
                Accept: "application/json, text/javascript, */*; q=0.01",
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            },
            credentials: "include" as const,
            body: `action=tw_ajax&type=pagination&id=${id}&page=${page}`,
        };
        const json = (await HttpClient.fetchJson<EngnovelChapterListJson>(fetchUrl, options)).json;
        const dom = util.sanitize(json.list_chap);
        return EngnovelParser.extractPartialChapterList(dom);
    }

    static extractPartialChapterList(dom: Document) {
        const chapterlist = [...dom.querySelectorAll("ul.list-chapter")].pop();
        return chapterlist ? util.hyperlinksToChapterList(chapterlist) : [];
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3.title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("a.chapter-title")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.desc-text")];
    }
}
