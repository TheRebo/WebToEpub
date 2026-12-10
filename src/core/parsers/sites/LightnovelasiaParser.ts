import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("lightnovelasia.com", () => new LightnovelasiaParser());

interface LightnovelasiaTocItem {
    total_count: number;
    chapter_number: number | string;
    title: string;
}

interface LightnovelasiaBookInfo {
    id: string;
    title: string;
    author: string;
    tags: string[];
    genres: string[];
    description: string;
    cover_image: string;
}

interface LightnovelasiaChapterContentItem {
    data?: {
        title?: string;
        content?: string;
    };
}

export class LightnovelasiaParser extends Parser {
    apiKey: string = "";
    novel_id: string | null = null;
    title: string = "";
    author: string = "";
    tags: string[] = [];
    description: string = "";
    img: string | null = null;

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const orgURL = new URL(dom.baseURI);
        const header = {
            "Content-Type": "application/json;charset=UTF-8",
            Apikey: this.apiKey,
        };
        let chapters = [];
        const fetchUrl = "https://ouhwjbjvbjcnmbzlfrkl.supabase.co/rest/v1/rpc/get_novel_toc";
        let formData = {
            p_is_paid: false,
            p_limit: 50,
            p_novel_id: this.novel_id,
            p_offset: 0,
            p_sort_asc: false,
        };
        let options = {
            method: "POST",
            body: JSON.stringify(formData),
            headers: header,
        };
        let Chapterjsons = (await HttpClient.fetchJson<LightnovelasiaTocItem[]>(fetchUrl, options))
            .json;
        formData = {
            p_is_paid: false,
            p_limit: Chapterjsons[0]?.total_count ?? 50,
            p_novel_id: this.novel_id,
            p_offset: 0,
            p_sort_asc: false,
        };
        options = {
            method: "POST",
            body: JSON.stringify(formData),
            headers: header,
        };
        Chapterjsons = (await HttpClient.fetchJson<LightnovelasiaTocItem[]>(fetchUrl, options))
            .json;
        chapters = this.chaptersFromJson(Chapterjsons, orgURL.origin + orgURL.pathname).reverse();
        return chapters;
    }

    chaptersFromJson(json: LightnovelasiaTocItem[], pathname: string) {
        return json.map((a) => ({
            sourceUrl: pathname + "-chapter-" + a.chapter_number,
            title: a.title,
        }));
    }

    override async loadEpubMetaInfo(dom: Document) {
        const match = new URL(dom.baseURI).pathname.match(/\/novel\/([^/]+)/);
        const novelSlug = match?.[1] ?? "";
        //magic value
        this.apiKey =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91aHdqYmp2Ympjbm1iemxmcmtsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MTMwNzQsImV4cCI6MjA4NTA4OTA3NH0.6_wyMFLThEyPimrEVmBLF9aYRdN1VaEGFtRHXilR8tg";
        const header = {
            "Content-Type": "application/json;charset=UTF-8",
            Apikey: this.apiKey,
        };
        const options = {
            method: "GET",
            headers: header,
        };
        const bookinfo = (
            await HttpClient.fetchJson<LightnovelasiaBookInfo[]>(
                "https://ouhwjbjvbjcnmbzlfrkl.supabase.co/rest/v1/novels?select=*&slug=eq." +
                    novelSlug +
                    "&publish_status=eq.Published",
                options,
            )
        ).json;
        const book = bookinfo[0];
        if (book) {
            this.novel_id = book.id;
            this.title = book.title;
            this.author = book.author;
            this.tags = book.tags.concat(book.genres);
            this.description = book.description;
            this.img = book.cover_image;
        }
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
        const leaves = url.split("/");
        const slug = leaves[leaves.length - 1];
        const fetchURL = "https://ouhwjbjvbjcnmbzlfrkl.supabase.co/rest/v1/rpc/get_content_by_slug";
        const header = {
            "Content-Type": "application/json;charset=UTF-8",
            Apikey: this.apiKey,
        };
        const formData = {
            slug_input: slug,
        };
        const options = {
            method: "POST",
            body: JSON.stringify(formData),
            headers: header,
        };
        const json = (
            await HttpClient.fetchJson<LightnovelasiaChapterContentItem[]>(fetchURL, options)
        ).json;
        return this.buildChapter(json, url);
    }

    buildChapter(json: LightnovelasiaChapterContentItem[], url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json[0]?.data?.title ?? "";
        newDoc.content.appendChild(title);
        const content = util.sanitize(json[0]?.data?.content ?? "");
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
