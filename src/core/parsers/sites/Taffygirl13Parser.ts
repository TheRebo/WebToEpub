import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("taffygirl13.wordpress.com", () => new Taffygirl13Parser());

export class Taffygirl13Parser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tables = [...dom.querySelectorAll("div.entry-content figure table")].map((table) =>
            [...table.querySelectorAll("tr")].map((row) => [
                ...row.querySelectorAll<HTMLAnchorElement>("td a"),
            ]),
        );
        if (tables.length === 0) {
            return super.getChapterUrls(dom);
        }

        let chapters: HTMLAnchorElement[] = [];
        for (const table of tables) {
            const rhs: HTMLAnchorElement[] = [];
            for (const row of table) {
                if (row[0]) {
                    chapters.push(row[0]);
                }
                if (row.length === 2 && row[1]) {
                    rhs.push(row[1]);
                }
            }
            chapters = chapters.concat(rhs);
        }
        return chapters.map((a) => util.hyperLinkToChapter(a));
    }
}
