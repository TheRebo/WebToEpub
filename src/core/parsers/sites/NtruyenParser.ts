import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NtruyenTocResponse {
    chapters: string;
}

parserFactory.register("ntruyen.vn", () => new NtruyenParser());

export class NtruyenParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let chapters = this.extractPartialChapterList(dom);
        chapterUrlsUI.showTocProgress(chapters);

        const numPages = this.getNumOfTocPages(dom);
        const storyId = this.getStoryId(dom);
        for (let i = 2; i <= numPages; ++i) {
            const formData = this.createFormData(storyId, i);
            const tocPage = await this.fetchToc(formData);
            const partialList = this.extractPartialChapterList(tocPage);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("ul.chapter-list");
        return util.hyperlinksToChapterList(menu);
    }

    getNumOfTocPages(dom: Document) {
        const val = dom.querySelector(".goto button")?.getAttribute("data-total");
        return val != null ? parseInt(val) : 1;
    }

    getStoryId(dom: Document) {
        return dom.baseURI.split("-").pop()?.split(".")[0] ?? "";
    }

    async fetchToc(formData: FormData) {
        const options = {
            method: "POST",
            credentials: "include" as const,
            body: formData,
        };
        const json = (
            await HttpClient.fetchJson<NtruyenTocResponse>(
                "https://ntruyen.vn//ajax/load_chapter",
                options,
            )
        ).json;
        return util.sanitize(json.chapters);
    }

    createFormData(storyId: string, page: number) {
        const formData = new FormData();
        formData.append("story_id", storyId);
        formData.append("page", String(page));
        return formData;
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".story-title h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".story-title a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-infos h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".description")];
    }
}
