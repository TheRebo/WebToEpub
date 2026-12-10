import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";

interface SakurazeNovel {
    id: string | number;
    title?: string | null;
    description?: string | null;
    cover_image?: string | null;
    original_author?: string | null;
    genres?: Array<{ name?: string | null }>;
    author?: { display_name?: string | null; username?: string | null } | null;
}

interface SakurazeChapter {
    id: string | number;
    title?: string | null;
    chapter_number: number;
    is_premium?: boolean;
    content?: string | null;
}

/*
  Parses web novels from sakuraze.vercel.app

  Sakuraze is a React single page app with no novel content in the HTML.
  All data is served from a Supabase REST API, using the public "anon" key
  that the site ships in its JavaScript bundle. If that key is ever rotated,
  update SUPABASE_KEY below.
*/

parserFactory.register("sakuraze.vercel.app", () => new SakurazeParser());
HttpClient.blockedSites.add("sakuraze.vercel.app");

export class SakurazeParser extends Parser {
    chapterIdByUrl: Map<string, string | number>;
    novelId: string | number | null = null;
    title = "";
    description = "";
    img: string | null = null;
    author = "";
    tags = "";

    constructor() {
        super();
        this.chapterIdByUrl = new Map();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    static SUPABASE_URL = "https://hlzjslwrhabsxdskinwd.supabase.co/rest/v1";
    static SUPABASE_KEY =
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhsempzbHdyaGFic3hkc2tpbndkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE0ODYyNTEsImV4cCI6MjA3NzA2MjI1MX0._xpIADB4jDsXIGp92-sFTQW8KAbli-Lr99ggJ8DRyX8";

    static apiUrl(path: string) {
        return SakurazeParser.SUPABASE_URL + "/" + path + "&apikey=" + SakurazeParser.SUPABASE_KEY;
    }

    static novelSlugFromUrl(url: string) {
        // Novel URL:   https://sakuraze.vercel.app/novel/<slug>
        // Chapter URL: https://sakuraze.vercel.app/novel/<slug>/chapter/<number>
        return new URL(url).pathname.match(/\/novel\/([^/]+)/)?.[1] ?? null;
    }

    override populateUIImpl() {
        const el = document.getElementById("removeChapterNumberRow");
        if (el) el.hidden = false;
    }

    override async loadEpubMetaInfo(dom: Document) {
        const slug = SakurazeParser.novelSlugFromUrl(dom.baseURI) ?? "";
        const select =
            "id,title,description,cover_image,original_author," +
            "genres(name),author:profiles(username,display_name)";
        const novel = (
            await HttpClient.fetchJson<SakurazeNovel[]>(
                SakurazeParser.apiUrl(
                    "novels?slug=eq." + encodeURIComponent(slug) + "&select=" + select,
                ),
            )
        ).json[0];
        if (!novel) {
            return;
        }
        this.novelId = novel.id;
        this.title = novel.title ?? "";
        this.description = novel.description ?? "";
        this.img = novel.cover_image ?? null;
        this.author =
            novel.original_author || novel.author?.display_name || novel.author?.username || "";
        this.tags = (novel.genres ?? [])
            .map((g) => g.name)
            .filter((name): name is string => Boolean(name))
            .join(", ");
    }

    override async getChapterUrls() {
        const slug = SakurazeParser.novelSlugFromUrl(this.state.chapterListUrl ?? "");
        const json = (
            await HttpClient.fetchJson<SakurazeChapter[]>(
                SakurazeParser.apiUrl(
                    "chapters?novel_id=eq." +
                        this.novelId +
                        "&select=id,title,chapter_number,is_premium&order=chapter_number.asc",
                ),
            )
        ).json;
        const removeChapterNumber = this.userPreferences.removeChapterNumbers.value;
        return json.map((c) => {
            const sourceUrl =
                "https://sakuraze.vercel.app/novel/" + slug + "/chapter/" + c.chapter_number;
            this.chapterIdByUrl.set(sourceUrl, c.id);
            const rawTitle = c.title ?? "";
            const hasTitle = !util.isNullOrEmpty(rawTitle);
            const title =
                removeChapterNumber && hasTitle
                    ? rawTitle
                    : "Chapter " + c.chapter_number + (hasTitle ? ": " + rawTitle : "");
            // Premium chapters return no content through the anon API
            return { sourceUrl: sourceUrl, title: title, isIncludeable: !c.is_premium };
        });
    }

    override async fetchChapter(url: string) {
        const chapter = (
            await HttpClient.fetchJson<SakurazeChapter[]>(
                SakurazeParser.apiUrl(
                    "chapters?id=eq." + this.chapterIdByUrl.get(url) + "&select=content",
                ),
            )
        ).json[0];
        const newDoc = Parser.makeEmptyDocForContent(url);
        util.moveChildElements(util.sanitize(chapter?.content ?? "").body, newDoc.content);
        return newDoc.dom;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    // Chapter content from the API has no heading, so use the title from the chapter list
    override findChapterTitle(_dom: Document, webPage?: Chapter) {
        return webPage?.title ?? null;
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractAuthor() {
        return this.author;
    }

    override extractDescription() {
        // Descriptions are plain text (may contain literal angle brackets as prose), so don't strip anything.
        return this.description.trim();
    }

    override extractSubject() {
        return this.tags;
    }

    override findCoverImageUrl() {
        return this.img;
    }
}
