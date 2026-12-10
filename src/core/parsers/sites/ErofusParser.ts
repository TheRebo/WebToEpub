import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { ImageCollector } from "../image-collector";

parserFactory.register("erofus.com", () => new ErofusParser());

export class ErofusParserImageCollector extends ImageCollector {
    constructor() {
        super();
    }

    override selectImageUrlFromImagePage(dom: Document): string | null {
        const img = dom.querySelector<HTMLImageElement>("div#picture-full img");
        return img != null ? img.src : null;
    }
}

export class ErofusParser extends Parser {
    constructor() {
        super(new ErofusParserImageCollector());
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div a div.thumbnail")]
            .map((div) => div.parentElement)
            .filter((parent): parent is HTMLElement => parent != null)
            .map((parent) => util.hyperLinkToChapter(parent))
            .filter((c) => !util.isNullOrEmpty(c.title));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.content");
    }

    override findCoverImageUrl() {
        return null;
    }
}
