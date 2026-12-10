import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("crushnovelpo.blog", () => new CrushnovelParser());
parserFactory.register("crushnovel6.blog", () => new CrushnovelParser());
parserFactory.register("crushnovels.net", () => new CrushnovelParser());

export class CrushnovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const numPages = this.getNumberOfPages(dom);
        const urlRoot = dom.baseURI.replace("/novel/", "/read/") + "/chapter-";
        if (50 < numPages) {
            const chapters = [];
            for (let i = 1; i < numPages; ++i) {
                chapters.push({
                    title: "Chapter " + i,
                    sourceUrl: urlRoot + i,
                });
            }
            return chapters;
        }

        return [...dom.querySelectorAll<HTMLAnchorElement>("#chapters a")].map((a) => ({
            title: a.querySelector("h4")?.textContent ?? "",
            sourceUrl: a.href,
        }));
    }

    getNumberOfPages(dom: Document) {
        const script = [...dom.querySelectorAll("script")]
            .map((s) => s.textContent)
            .filter((s) => s.includes("numberOfPages"))[0];
        if (script) {
            const json = JSON.parse(script) as { numberOfPages?: number };
            return json.numberOfPages ?? 0;
        }
        return 0;
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("main h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".container h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".book-cover");
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        if (content === null) {
            return;
        }
        const toKeep = [...content.querySelectorAll(".prose")];
        content.replaceChildren();
        toKeep.forEach((e) => content.appendChild(e));
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#story-full")];
    }
}
