import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

/*
  Parses web novels from jadescrolls.com
*/

interface JadeScrollsChapterItem {
    slug: string;
    title: string;
    chapter_number: number | string;
    type: string;
}

interface JadeScrollsChapterListJson {
    data: JadeScrollsChapterItem[];
}

interface JadeScrollsGenre {
    name?: string;
}

interface JadeScrollsBookInfoJson {
    id: string | number;
    title: string;
    author_name: string;
    synopsis: string;
    cover_image: string | null;
    genres?: JadeScrollsGenre[];
    sub_genres?: JadeScrollsGenre[];
    chapters_count: number;
}

interface JadeScrollsChapterJson {
    title?: string;
    content?: string;
}

parserFactory.register("jadescrolls.com", () => new JadeScrollsParser());

export class JadeScrollsParser extends Parser {
    id: string | number | null = null;
    slug: string | null = null;
    chapters_count: number = 0;
    title: string = "";
    author: string = "";
    description: string = "";
    img: string | null = null;
    tags: string[] = [];

    constructor() {
        super();
    }

    override populateUIImpl() {
        const el = document.getElementById("removeChapterNumberRow");
        if (el) el.hidden = false;
    }

    override async getChapterUrls() {
        const Chapterjsons = (
            await HttpClient.fetchJson<JadeScrollsChapterListJson>(
                "https://api.jadescrolls.com/api/novels-chapter/" +
                    this.id +
                    "/chapters/list?limit=" +
                    this.chapters_count +
                    "&page=1&novelId=" +
                    this.id +
                    "&status=PUBLISHED&isDeleted=false&sortOrder=desc",
            )
        ).json;
        return this.chaptersFromJson(Chapterjsons);
    }

    chaptersFromJson(json: JadeScrollsChapterListJson) {
        return json.data
            .map((a) => ({
                sourceUrl: "https://jadescrolls.com/novel/" + this.slug + "/" + a.slug,
                title: this.userPreferences.removeChapterNumbers.value
                    ? a.title
                    : "Chapter " + a.chapter_number + ": " + a.title,
                isIncludeable: a.type === "FREE",
            }))
            .reverse();
    }

    override async loadEpubMetaInfo(dom: Document) {
        const novelSlug = new URL(dom.baseURI).pathname.match(/\/novel\/([^/]+)/)?.[1] ?? null;
        const bookinfo = (
            await HttpClient.fetchJson<JadeScrollsBookInfoJson>(
                "https://api.jadescrolls.com/api/novels?slug=" + novelSlug,
            )
        ).json;
        this.title = bookinfo.title;
        this.author = bookinfo.author_name;
        this.description = bookinfo.synopsis;
        this.img = bookinfo.cover_image;
        this.tags = [];
        for (const tmp of bookinfo?.genres ?? []) {
            if (tmp?.name) {
                this.tags.push(tmp.name);
            }
        }
        for (const tmp of bookinfo?.sub_genres ?? []) {
            if (tmp?.name) {
                this.tags.push(tmp.name);
            }
        }
        this.slug = novelSlug;
        this.id = bookinfo.id;
        this.chapters_count = bookinfo.chapters_count;
        return;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractAuthor() {
        return this.author;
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
        this.minimumThrottle = this.getRateLimit();
        const restUrl = this.toRestUrl(url);
        const json = (await HttpClient.fetchJson<JadeScrollsChapterJson>(restUrl)).json;
        return this.buildChapter(json, url);
    }

    toRestUrl(url: string) {
        const leaves = url.split("/");
        const story_slug = leaves[leaves.length - 2];
        const chapter_slug = leaves[leaves.length - 1];
        return (
            "https://api.jadescrolls.com/api/novels-chapter/" +
            story_slug +
            "/chapters/" +
            chapter_slug
        );
    }

    buildChapter(json: JadeScrollsChapterJson, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json?.title ?? "";
        newDoc.content.appendChild(title);
        const content = util.sanitize(json?.content ?? "");
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
