import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { ImageCollector, type ImageInfo } from "../image-collector";

parserFactory.register("www.8muses.com", () => new EightMusesParser());
parserFactory.register("comics.8muses.com", () => new EightMusesParser());

export class EightMusesParserImageCollector extends ImageCollector {
    constructor() {
        super();
    }

    initialUrlToTry(imageInfo: ImageInfo) {
        return imageInfo.sourceUrl.replace(/\/th\//, "/fl/");
    }
}

export class EightMusesParser extends Parser {
    constructor() {
        super(new EightMusesParserImageCollector());
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.gallery a")]
            .map((link) => util.hyperLinkToChapter(link))
            .filter((c) => !util.isNullOrEmpty(c.title));
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div#content");
        if (content !== null) {
            // this.removeOldPages(content);
            for (const i of content.querySelectorAll("img")) {
                if (i.src === "") {
                    i.src = i.getAttribute("data-src") ?? "";
                }
            }
        }
        return content;
    }

    removeOldPages(content: Element) {
        for (const a of [...content.querySelectorAll("a")]) {
            const path = a.href.split("/");
            const file = parseInt(path[path.length - 1] ?? "");
            if (file < 63) {
                a.remove();
            }
        }
    }

    override findCoverImageUrl() {
        return null;
    }
}
