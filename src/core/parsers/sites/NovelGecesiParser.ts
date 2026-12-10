import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NovelGecesiChapter {
    chapter: number | string;
    title?: string;
    url: string;
}

interface NovelGecesiChaptersResponse {
    chapters: NovelGecesiChapter[];
}

parserFactory.register("novelgecesi.com", () => new NovelGecesiParser());

export class NovelGecesiParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.series-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "button#series-cover-trigger");
    }

    override extractLanguage() {
        return "tr";
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#reader-content");
    }

    override async getChapterUrls(dom: Document) {
        const slug = this.extractSlug(dom);
        const response = await HttpClient.fetchJson<NovelGecesiChaptersResponse>(
            `https://www.novelgecesi.com/api/series/${slug}/chapters`,
        );
        const chapters = response.json.chapters;

        return chapters.map((chapter) => {
            const title = chapter.title
                ? `Bölüm ${chapter.chapter} - ${chapter.title}`
                : `Bölüm ${chapter.chapter}`;
            return {
                sourceUrl: "https://www.novelgecesi.com" + chapter.url,
                title: title,
            };
        });
    }

    extractSlug(dom: Document) {
        const match = dom.baseURI.match(/novelgecesi\.com\/([^/?#]+)/);
        return match ? match[1] : "";
    }
}
