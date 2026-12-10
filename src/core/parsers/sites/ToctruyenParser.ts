import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface ToctruyenBookInfoResponse {
    data: {
        e: [unknown, unknown, string, string][];
    };
}

parserFactory.register("toctruyen.net", () => new ToctruyenParser());

export class ToctruyenParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const regex = /\/truyen\/.+/;
        const urlpart = dom.baseURI.match(regex)?.[0].slice(8) ?? "";
        const leaves = urlpart.split("/");
        const id = leaves[0] ?? "";
        const bookinfo = (
            await HttpClient.fetchJson<ToctruyenBookInfoResponse>(
                "https://toctruyen.net/content/subitems?pid=" + id,
            )
        ).json;
        const chapters = bookinfo.data.e.map((a) => ({
            sourceUrl: a[3],
            title: a[2],
        }));
        return chapters.reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector(".novel-reading-content .novel-reading-viewport");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".novel-reading-header h2");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".novel-header h1")?.textContent ?? null;
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".detail-genres a")].map((a) => a.textContent.trim());
        return tags.join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("#description")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        const test = dom.querySelector<HTMLElement>(".novel-thumb");
        return test?.dataset.original ?? null;
    }
}
