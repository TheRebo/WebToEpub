import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NovelsplTocInfo {
    id: string | number;
    novel: string | number;
    max: number;
}

parserFactory.register("novels.pl", () => new NovelsplParser());

export class NovelsplParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const toc = dom.querySelector("tbody#chapters");
        let chapters = util.hyperlinksToChapterList(toc);
        const tocInfo = NovelsplParser.getTocFetchInfo(dom);
        if (tocInfo != null) {
            chapterUrlsUI.showTocProgress(chapters);
            chapters = await NovelsplParser.fetchMultipleToc(chapters, tocInfo, chapterUrlsUI);
        }
        return chapters.reverse();
    }

    static getTocFetchInfo(dom: Document): NovelsplTocInfo | null {
        let script = [...dom.querySelectorAll("script")]
            .filter((s) => s.textContent.includes("function load(page)"))
            .map((s) => s.textContent)[0];
        if (script != null) {
            const index = script.indexOf("data:");
            const end = script.indexOf(", page:", index);
            script = script
                .substring(index, end)
                .replace("id:", '"id":')
                .replace("novel:", '"novel":')
                .replace("max:", '"max":')
                .replace(/'/g, '"');
            return util.locateAndExtractJson(script + "}", "data:") as NovelsplTocInfo | null;
        }
        return null;
    }

    static async fetchMultipleToc(
        chapters: ReturnType<typeof util.hyperlinksToChapterList>,
        tocInfo: NovelsplTocInfo,
        chapterUrlsUI: TocProgress,
    ) {
        const maxPage = Math.ceil(tocInfo.max / 50);
        for (let i = 2; i <= maxPage; ++i) {
            const partialList = await NovelsplParser.fetchTocData(i, tocInfo);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    static async fetchTocData(page: number, tocInfo: NovelsplTocInfo) {
        const formData = new FormData();
        formData.append("id", String(tocInfo.id));
        formData.append("novel", String(tocInfo.novel));
        formData.append("max", String(tocInfo.max));
        formData.append("page", String(page));

        const fetchUrl = "https://www.novels.pl/ajax/ajaxGetChapters.php";
        const options = {
            method: "POST",
            credentials: "include" as const,
            body: formData,
        };
        const xhr = await HttpClient.wrapFetch(fetchUrl, { fetchOptions: options });
        return util.hyperlinksToChapterList(xhr.responseXML.documentElement);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h4[itemprop='name>']");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        for (const p of [...element.querySelectorAll("p")]) {
            const c = p.textContent;
            if (
                c === "This chapter is updated by Novels.pl" ||
                c === "Liked it? Take a second to support Novels on Patreon!"
            ) {
                p.remove();
            }
        }
        util.removeChildElementsMatchingSelector(element, "ul.pager");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.imageCover");
    }

    override preprocessRawDom(chapterDom: Document) {
        if (chapterDom.documentElement !== null) {
            util.removeChildElementsMatchingSelector(
                chapterDom.documentElement,
                "a[href='https://www.patreon.com/novelspl']",
            );
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const description = NovelsplParser.getDescriptionMarker(dom);
        return description === null ? [] : [description];
    }

    static getDescriptionMarker(dom: Document) {
        const marker = dom.querySelector("p[itemprop='description']");
        return marker === null ? null : marker.parentElement;
    }
}
