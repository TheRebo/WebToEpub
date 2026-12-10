import { parserFactory } from "../registry";
import { NovelfullParser } from "./NovelfullParser";

//dead url/ parser
parserFactory.register("novelgreat.net", () => new NovelgreatParser());

export class NovelgreatParser extends NovelfullParser {
    constructor() {
        super();
    }

    override getUrlsOfTocPages(dom: Document) {
        const link = [
            ...dom.querySelectorAll<HTMLAnchorElement>("ul.pagination li:not(.page-nav) a"),
        ].pop();
        const urls = [];
        if (link != null) {
            const limit = parseInt(link.href.split("=")[1] ?? "", 10);
            for (let i = 1; i <= limit; ++i) {
                urls.push(NovelfullParser.buildUrlForTocPage(link, i));
            }
        }
        return urls;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter-c");
    }
}
