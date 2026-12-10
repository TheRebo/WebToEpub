import { Parser, type Chapter } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface LanryChapterUnlock {
    chapter_number: number;
}

interface LanryChapter {
    chapter_number: number;
    part_number: number | null;
    title: string;
    publish_at: string | null;
}

interface LanryBookInfo {
    id: string;
    title: string;
    author: string;
    description: string;
    cover_image_url: string | null;
    chapter_unlocks: LanryChapterUnlock[];
    tags: { tag: { name: string } }[];
    categories: { category: { name: string } }[];
    chapters: LanryChapter[];
}

interface LanryContentTextNode {
    text: string;
}

interface LanryContentParagraph {
    direction: string | null;
    children: LanryContentTextNode[];
}

interface LanryChapterData {
    title: string;
    content: {
        root: {
            children: LanryContentParagraph[];
        };
    };
}

interface LanryNextjsHydrationEntry {
    webtoepubformat?: "array" | "backslash";
    title?: string;
    chapter?: LanryChapterData;
    length?: number;
    [index: number]: unknown;
}

parserFactory.register("lanry.space", () => new LanrySpaceParser());

export class LanrySpaceParser extends Parser {
    bookid = "";
    title = "";
    author = "";
    tags: string[] = [];
    description = "";
    img: string | null = null;

    constructor() {
        super();
        this.bookid = "";
    }

    override async getChapterUrls(dom: Document) {
        const slug = this.getSlug(dom);
        const bookinfo = await this.fetchBookinfo(dom);
        if (!bookinfo) {
            return [];
        }
        this.bookid = bookinfo.id;
        const unlocked = new Set<number>();
        bookinfo.chapter_unlocks.forEach((a) => unlocked.add(a.chapter_number));
        const currenttime = Date.now();
        let chapterlist = [...bookinfo.chapters];
        chapterlist = chapterlist.sort(
            (a, b) =>
                (a.part_number === null ? 0 : a.part_number) -
                (b.part_number === null ? 0 : b.part_number),
        );
        chapterlist = chapterlist.sort((a, b) => a.chapter_number - b.chapter_number);
        const result: Chapter[] = chapterlist.map((a) => ({
            sourceUrl: this.sourceURL(a, slug),
            title: this.chtitle(a),
            isIncludeable: a.publish_at === null || Date.parse(a.publish_at) < currenttime,
        }));
        return result;
    }

    async fetchBookinfo(dom: Document): Promise<LanryBookInfo | undefined> {
        const slug = this.getSlug(dom);
        const apikey =
            "&apikey=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZrZ2toaXBhc3hxeGl0d2xrdHd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzAyMzE4MzMsImV4cCI6MjA0NTgwNzgzM30.mHBd2yrRm934yPGy4pui3p7cW4FxfIf6yxh7b2TpUA8";
        const apibasetoc =
            "https://vkgkhipasxqxitwlktwz.supabase.co/rest/v1/novels?select=*%2Cchapter_unlocks%21left%28chapter_number%2Cprofile_id%29%2Ccategories%3Acategories_on_novels%28category%3Acategory_id%28id%2Cname%2Ccreated_at%2Cupdated_at%29%29%2Ctags%3Atags_on_novels%21left%28novel_id%2Ctag_id%2Ccreated_at%2Ctag%3Atag_id%28id%2Cname%2Cdescription%29%29%2Cchapters%28id%2Ctitle%2Ccreated_at%2Cchapter_number%2Cpart_number%2Cpublish_at%2Ccoins%2Cvolume_id%2Cage_rating%29";
        const list = (await HttpClient.fetchJson<LanryBookInfo[]>(apibasetoc + slug + apikey)).json;
        return list[0];
    }

    getSlug(dom: Document) {
        const regex = /\/novels\/.+/;
        const slug = "&slug=eq." + (dom.baseURI.match(regex)?.[0].slice(8) ?? "");
        const suffix = "/chapters";
        return slug.endsWith(suffix) ? slug.substring(0, slug.length - suffix.length) : slug;
    }

    sourceURL(a: LanryChapter, slug: string) {
        if (a.part_number === null) {
            return (
                "https://www.lanry.space/novels/" +
                slug.replace("&slug=eq.", "") +
                "/c" +
                a.chapter_number
            );
        } else {
            return (
                "https://www.lanry.space/novels/" +
                slug.replace("&slug=eq.", "") +
                "/c" +
                a.chapter_number +
                "-p" +
                a.part_number
            );
        }
    }

    chtitle(a: LanryChapter) {
        const chapNum =
            a.part_number === null
                ? `Ch. ${a.chapter_number}`
                : `Ch. ${a.chapter_number}-${a.part_number}`;
        return a.title !== "" ? chapNum + " " + a.title : chapNum;
    }

    override async loadEpubMetaInfo(dom: Document) {
        const bookinfo = await this.fetchBookinfo(dom);
        if (!bookinfo) {
            return;
        }
        this.title = bookinfo.title;
        this.author = bookinfo.author;
        this.tags = bookinfo.tags.map((a) => a.tag.name);
        this.tags = this.tags.concat(bookinfo.categories.map((a) => a.category.name));
        this.description = bookinfo.description;
        this.img = bookinfo.cover_image_url;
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
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const startString = "self.__next_f.push(";
        const scriptElement = [...dom.querySelectorAll("script")]
            .map((a) => a.textContent)
            .filter((s) => s.includes(startString));
        const json: LanryNextjsHydrationEntry[] = [];
        let i = 0;
        let j = 0;
        let longestindex = 0;
        let longestcontent = 0;
        //search longest content to build chapter
        while (j < scriptElement.length) {
            const scriptText = scriptElement[j] ?? "";
            try {
                const parsed = this.parseNextjsHydration(scriptText);
                json[i] = parsed;
                i++;
                if (scriptText.length > longestcontent && parsed.length === 2) {
                    longestcontent = scriptText.length;
                    longestindex = i - 1;
                }
            } catch (_error) {
                //catch maleformed json
            }
            j++;
        }
        const target = json[longestindex];
        if (!target) {
            return Parser.makeEmptyDocForContent(url).dom;
        }
        if (target.webtoepubformat === "backslash") {
            target.title = "";
            for (const jsonentry of json) {
                try {
                    if (jsonentry.chapter) {
                        target.title = jsonentry.chapter.title.trim();
                    }
                } catch (_error) {
                    //set title
                }
            }
        }
        return this.buildChapter(target, url);
    }

    parseNextjsHydration(nextjs: string): LanryNextjsHydrationEntry {
        let malformedjson = nextjs.match(/{.*}/s);
        let json: LanryNextjsHydrationEntry;
        if (malformedjson === null) {
            malformedjson = nextjs.match(/\[.*\]/s);
            const ret = malformedjson?.[0] ?? "[]";
            json = JSON.parse(ret) as LanryNextjsHydrationEntry;
            json.webtoepubformat = "backslash";
        } else {
            let ret = malformedjson[0];
            ret = ret.replaceAll('\\\\\\"', '[webtoepubescape"]');
            ret = ret.replaceAll("\\", "");
            ret = ret.replaceAll('[webtoepubescape"]', '\\"');
            json = JSON.parse(ret) as LanryNextjsHydrationEntry;
            json.webtoepubformat = "array";
        }
        return json;
    }

    buildChapter(json: LanryNextjsHydrationEntry, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        const br = newDoc.dom.createElement("br");
        if (json.webtoepubformat === "backslash") {
            title.textContent = json.title ?? "";
            newDoc.content.appendChild(title);
            const key = json[0];
            const rawText = typeof key === "number" ? String(json[key] ?? "") : "";
            const lines = rawText.replaceAll("\n\n", "\n").split("\n");
            for (const element of lines) {
                const pnode = newDoc.dom.createElement("p");
                //filter title
                if (element !== json.title) {
                    pnode.textContent = element;
                    newDoc.content.appendChild(pnode);
                }
                newDoc.content.appendChild(br);
            }
        } else if (json.chapter) {
            title.textContent = json.chapter.title;
            newDoc.content.appendChild(title);
            const textleaves = json.chapter.content.root.children.filter(
                (a) => a.direction !== null,
            );
            for (const element of textleaves) {
                let newtext = "";
                element.children.forEach((a) => {
                    newtext += a.text;
                });
                const pnode = newDoc.dom.createElement("p");
                pnode.textContent = newtext;
                newDoc.content.appendChild(pnode);
                newDoc.content.appendChild(br);
            }
        }
        return newDoc.dom;
    }
}
