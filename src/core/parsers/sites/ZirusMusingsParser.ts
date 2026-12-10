import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface ZirusChapterEntry {
    series: string;
    chapter: string;
    title: string;
    volumeTitle?: string;
    published?: unknown;
    newArc?: string;
}

interface ZirusVolume {
    chapters: ZirusChapterEntry[];
}

interface ZirusPageProps {
    data: {
        volumes?: ZirusVolume[];
        name?: string;
        author?: string;
        summary?: string;
        cover?: string | null;
        title?: string;
        chapter?: string | number;
    };
    content?: string;
}

interface ZirusNextData {
    props: {
        pageProps: ZirusPageProps;
    };
}

/*
  Parses the Lazy Dungeon Master story on https://zirusmusings.com/ldm-ch84/
*/

//dead url
parserFactory.register("zirusmusings.com", () => new ZirusMusingsParser());
parserFactory.register("zirusmusings.net", () => new ZirusMusingsParser());

export class ZirusMusingsParser extends Parser {
    title = "";
    author = "";
    description = "";
    img = "";

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocHtml = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
        const nextjsraw = tocHtml.querySelector("#__NEXT_DATA__")?.innerHTML ?? "";
        const nextjsjson = JSON.parse(nextjsraw) as ZirusNextData;
        const volumes = nextjsjson.props.pageProps.data.volumes ?? [];
        const chaps = volumes
            .map((a) => a.chapters)
            .map((a) => {
                const first = a[0];
                if (first) {
                    first.newArc = first.volumeTitle;
                }
                return a;
            })
            .flatMap((a) => a)
            .filter((a) => a.published != null);
        return chaps.map((a) => ({
            sourceUrl: "https://www.zirusmusings.net/series/" + a.series + "/" + a.chapter,
            title: a.title,
            newArc: a.newArc,
        }));
    }

    override async loadEpubMetaInfo(dom: Document) {
        const tocHtml = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
        const nextjsraw = tocHtml.querySelector("#__NEXT_DATA__")?.innerHTML ?? "";
        const nextjsjson = JSON.parse(nextjsraw) as ZirusNextData;
        const bookinfo = nextjsjson.props.pageProps.data;
        this.title = bookinfo?.name ?? "";
        this.author = bookinfo?.author ?? "";
        this.description = bookinfo?.summary ?? "";
        this.img = bookinfo?.cover != null ? "https://www.zirusmusings.net" + bookinfo.cover : "";
        return;
    }

    override extractTitleImpl() {
        return this.title != null ? this.title : "";
    }

    override extractAuthor() {
        return this.author != null ? this.author : "";
    }

    override extractDescription() {
        return this.description != null ? this.description.trim() : "";
    }

    override findCoverImageUrl() {
        return this.img;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const nextjsraw = dom.querySelector("#__NEXT_DATA__")?.innerHTML ?? "";
        const nextjsjson = JSON.parse(nextjsraw) as ZirusNextData;
        return this.buildChapter(nextjsjson.props.pageProps, url);
    }

    buildChapter(chapcontent: ZirusPageProps, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = chapcontent.data.title
            ? chapcontent.data.title
            : "Chapter " + chapcontent.data.chapter;
        newDoc.content.appendChild(title);
        const content = util.sanitize(chapcontent.content ?? "");
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
