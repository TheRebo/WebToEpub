import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface BrightNovelsChapterItem {
    slug: string;
    name: string;
    price: number;
    is_premium?: boolean;
}

interface BrightNovelsChaptersResponse {
    chapters: BrightNovelsChapterItem[];
}

interface BrightNovelsNamedItem {
    name: string;
}

interface BrightNovelsPageJson {
    version: string;
    props: {
        series?: {
            title?: string;
            tags?: BrightNovelsNamedItem[];
            genre?: BrightNovelsNamedItem[];
            description: string;
            cover?: {
                path?: string;
            };
        };
        chapter: {
            number: number | string;
            title?: string;
            content: string;
        };
    };
}

parserFactory.registerDeadSite("stellarrealm.net", () => new BrightNovelsParser());
parserFactory.register("brightnovels.com", () => new BrightNovelsParser());

export class BrightNovelsParser extends Parser {
    InertiaVersion: string = "";
    title: string = "";
    tags: string[] = [];
    description: string = "";
    img: string | null = null;

    override async getChapterUrls(dom: Document) {
        const json = this.getJson(dom);
        this.InertiaVersion = json.version;
        const url = new URL(dom.baseURI);
        const slugParts = url.pathname.split("/").filter((a) => a !== "");
        const slug = slugParts[slugParts.length - 1] ?? "";
        const bookinfo = (
            await HttpClient.fetchJson<BrightNovelsChaptersResponse>(
                `https://brightnovels.com/series/${slug}/chapters?sort_order=asc`,
            )
        ).json;
        const chapters = bookinfo.chapters.map((a) => ({
            sourceUrl: `https://brightnovels.com/series/${slug}/${a.slug}`,
            title: a.name,
            isIncludeable: a.price === 0 && a.is_premium !== true,
        }));
        return chapters;
    }

    getJson(dom: Document): BrightNovelsPageJson {
        const jsondiv = dom.querySelector<HTMLElement>("#app");
        return JSON.parse(jsondiv?.dataset.page ?? "{}") as BrightNovelsPageJson;
    }

    override async loadEpubMetaInfo(dom: Document) {
        const xml = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
        const bookinfo = this.getJson(xml);
        this.title = bookinfo.props.series?.title ?? "";
        this.tags = bookinfo.props.series?.tags?.map((a) => a.name) ?? [];
        this.tags = this.tags.concat(bookinfo.props.series?.genre?.map((a) => a.name) ?? []);
        const parsed = util.sanitize(bookinfo.props.series?.description ?? "");
        this.description = parsed.body.textContent ?? "";
        this.img = bookinfo.props.series?.cover?.path
            ? `https://brightnovels.com/storage/${bookinfo.props.series.cover.path}`
            : null;
        return;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractSubject() {
        const tags = this.tags;
        return tags.join(", ");
    }

    override extractDescription() {
        return this.description.trim();
    }

    override findCoverImageUrl() {
        return this.img;
    }

    override async fetchChapter(url: string) {
        /*
    alternative the this.InertiaVersion can change with time that's why the other version it is the same json
        let header = {"X-Inertia": "true", "X-Inertia-Version": this.InertiaVersion};
        let options = {
            headers: header
        };
        let json = (await HttpClient.fetchJson(url, options)).json;
    */
        const xml = (await HttpClient.wrapFetch(url)).responseXML;
        const json = this.getJson(xml).props;
        return this.buildChapter(json, url);
    }

    buildChapter(json: BrightNovelsPageJson["props"], url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        let titleText = `Chapter ${json.chapter.number}`;
        if (!util.isNullOrEmpty(json.chapter.title)) {
            titleText += `: ${json.chapter.title}`;
        }
        title.textContent = titleText;
        newDoc.content.appendChild(title);
        const content = util.sanitize(json.chapter.content);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
