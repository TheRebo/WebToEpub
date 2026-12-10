import { Parser, type Chapter, type WebPage } from "../parser";
import { util } from "../util";
import { HttpClient, type JsonResponse } from "../http-client";
import { parserFactory } from "../registry";

interface LnmtlVolume {
    id: number | string;
}

interface LnmtlChapterItem {
    site_url: string;
    number: number | string;
    title: string;
}

interface LnmtlChapterPageJson {
    last_page: number;
    data: LnmtlChapterItem[];
}

/*
  parses lnmtl.com
*/

//dead url/ parser
parserFactory.register("lnmtl.com", () => new LnmtlParser());

export class LnmtlParser extends Parser {
    constructor() {
        super();
    }

    override populateUIImpl() {
        const originalRow = document.getElementById("removeOriginalRow");
        if (originalRow) {
            originalRow.hidden = false;
        }
        const translatedRow = document.getElementById("removeTranslatedRow");
        if (translatedRow) {
            translatedRow.hidden = false;
        }
    }

    override getChapterUrls(dom: Document) {
        const volumesList = LnmtlParser.findVolumesList(dom);
        if (volumesList.length !== 0) {
            return LnmtlParser.fetchChapterLists(volumesList, HttpClient.fetchJson).then(
                function (lists) {
                    return LnmtlParser.mergeChapterLists(lists);
                },
            );
        }

        const table = dom.querySelector("#volumes-container table");
        return Promise.resolve(util.hyperlinksToChapterList(table));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-body");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h3.dashhead-title");
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        for (const s of content.querySelectorAll<HTMLElement>("sentence")) {
            if (this.userPreferences.removeOriginal.value && s.className === "original") {
                s.remove();
            } else if (
                this.userPreferences.removeTranslated.value &&
                s.className === "translated"
            ) {
                s.remove();
            } else {
                const p = s.ownerDocument.createElement("p");
                p.innerText = s.innerText;
                s.replaceWith(p);
            }
        }
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.jumbotron.novel");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.description")];
    }

    static findVolumesList(dom: Document): LnmtlVolume[] {
        const startString = "lnmtl.volumes = ";
        const scriptElement = util.getElement(
            dom,
            "script",
            (e) => 0 <= (e.textContent ?? "").indexOf(startString),
        );
        if (scriptElement !== null) {
            return (
                (util.locateAndExtractJson(scriptElement.textContent ?? "", startString) as
                    | LnmtlVolume[]
                    | null) ?? []
            );
        }
        return [];
    }

    static fetchChapterLists(
        volumesList: LnmtlVolume[],
        fetchJson: (url: string) => Promise<JsonResponse>,
    ) {
        return Promise.all(
            volumesList.map((volume) => LnmtlParser.fetchChapterListsForVolume(volume, fetchJson)),
        );
    }

    static fetchChapterListsForVolume(
        volumeInfo: LnmtlVolume,
        fetchJson: (url: string) => Promise<JsonResponse>,
    ) {
        const restUrl = LnmtlParser.makeChapterListUrl(volumeInfo.id, 1);
        return fetchJson(restUrl).then(function (handler) {
            const firstPage = handler.json as LnmtlChapterPageJson;
            const pagesForVolume = [Promise.resolve(handler)];
            for (let i = 2; i <= firstPage.last_page; ++i) {
                const url = LnmtlParser.makeChapterListUrl(volumeInfo.id, i);
                pagesForVolume.push(fetchJson(url));
            }
            return Promise.all(pagesForVolume);
        });
    }

    static makeChapterListUrl(volumeId: number | string, page: number) {
        return `http://lnmtl.com/chapter?page=${page}&volumeId=${volumeId}`;
    }

    static mergeChapterLists(lists: JsonResponse[][]): Chapter[] {
        const chapters: Chapter[] = [];
        for (const list of lists) {
            for (const page of list) {
                const pageJson = page.json as LnmtlChapterPageJson;
                for (const chapter of pageJson.data) {
                    chapters.push({
                        sourceUrl: chapter.site_url,
                        title: "#" + chapter.number + ": " + chapter.title,
                        newArc: null,
                    });
                }
            }
        }
        return chapters;
    }
}
