import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";
import { NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";

//dead url
parserFactory.register("lightnovelread.com", () => new LightnovelreadParser());
parserFactory.register("goblinsguide.com", () => new GoblinsguideParser());

interface LightnovelreadChapterJson {
    post_name: string;
    post_title?: string;
}

export class LightnovelreadParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(
        dom: Document,
        chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS,
    ): Promise<Chapter[] | null | undefined> {
        const [cat_id, countPosts, baseUrl] = this.extractScript(dom);
        let chapters: Chapter[] = [];
        for (let offset = 0; offset < countPosts; offset += 100) {
            const formData = this.createFormData(cat_id, offset);
            const partialList = await this.fetchToc(formData, baseUrl);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    extractScript(dom: Document): [number, number, string] {
        const baseUrl = dom.baseURI
            .replace("light-novels", "novel")
            .replace("goblinsguide.com/category", "goblinsguide.com");
        const search = "const cat_id = ";
        const scripts = [...dom.querySelectorAll("script")]
            .filter((s) => s.innerText.includes(search))
            .map((s) => s.innerText);
        const scriptLines = (scripts[0] ?? "").split("\n");
        const cat_id = this.extractNumber(scriptLines, search);
        const countPosts = this.extractNumber(scriptLines, "const countPosts = ");
        return [cat_id, countPosts, baseUrl];
    }

    extractNumber(strings: string[], search: string): number {
        const s = strings
            .filter((s) => s.includes(search))
            .map((s) => s.replace(search, ""))
            .map((s) => parseInt(s.replace(";", "")));
        return s[0] ?? 0;
    }

    async fetchToc(formData: FormData, baseUrl: string) {
        const options = {
            method: "POST",
            credentials: "include" as const,
            body: formData,
        };
        const json = (
            await HttpClient.fetchJson<LightnovelreadChapterJson[]>(this.tocPostUrl(), options)
        ).json;
        return json.map((j) => this.jsonToChapter(j, baseUrl));
    }

    tocPostUrl() {
        return "https://lightnovelread.com/wp-content/themes/lightnovelread/template-parts/post/menu-query.php";
    }

    createFormData(cat_id: number, offset: number): FormData {
        const formData = new FormData();
        formData.append("cat_id", String(cat_id));
        formData.append("offset", String(offset));
        formData.append("limit", "100");
        return formData;
    }

    jsonToChapter(json: LightnovelreadChapterJson, baseUrl: string) {
        return {
            sourceUrl: baseUrl + json.post_name,
            title: json.post_title || json.post_name,
        };
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "div.js-bookcard");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".category-exerpt.description")];
    }
}

export class GoblinsguideParser extends LightnovelreadParser {
    constructor() {
        super();
    }

    override tocPostUrl() {
        return "https://goblinsguide.com/wp-content/themes/goblinsguide/template-parts/category/chapters-query.php";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const child = element.children[0];
        if (child?.tagName === "A") {
            child.remove();
        }
        super.removeUnwantedElementsFromContentElement(element);
    }
}
