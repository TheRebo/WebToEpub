import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";

parserFactory.register("velvet-reverie.org", () => new VelvetReverieParser());
HttpClient.blockedSites.add("velvet-reverie.org");

export class VelvetReverieParser extends Parser {
    constructor() {
        super();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    override async getChapterUrls(dom: Document) {
        const table = dom.querySelector("div.story-toc ul");
        return util.hyperlinksToChapterList(table);
    }

    override findContent(dom: Document) {
        const temp = dom.querySelector("div.mbs_posts_text");
        if (temp !== null) {
            const toRemove = temp.querySelectorAll(".jum");
            for (const element of toRemove) {
                element.remove();
            }
        }
        return temp;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.story-info-column h1");
    }

    override extractDescription(dom: Document) {
        const temp = dom.querySelector("div.story-synopsis");
        if (temp === null) {
            return "";
        }
        const toRemove = temp.querySelectorAll(".jum");
        for (const element of toRemove) {
            element.remove();
        }
        return temp.textContent.trim();
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2.mbs_posts_title");
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>("img.story-cover")?.src ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.story-synopsis p")];
    }
}
