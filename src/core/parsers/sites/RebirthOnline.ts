import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("www.rebirth.online", () => new RebirthOnlineParser());

export class RebirthOnlineParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.table_of_content");
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        return dom.querySelector(".entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".entry-title a");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-title");
    }

    override customRawDomToContentStep(webPage: WebPage, content: Element) {
        if (!webPage.rawDom) return;
        const styles = Array.from(webPage.rawDom.querySelectorAll("head style")).filter((s) =>
            (s.textContent ?? "").trim(),
        );
        const classes: string[] = [];
        styles.forEach((s) => {
            const re = /(\.[a-zA-Z0-9]+)/g;
            const t = s.textContent ?? "";
            if (!~t.indexOf("-999")) return;
            let c: RegExpExecArray | null;
            while ((c = re.exec(t)) != null) {
                classes.push(...c);
            }
        });
        classes
            .filter((v, i, a) => a.indexOf(v) === i)
            .forEach((c) => {
                content.querySelectorAll(c).forEach((n) => n.remove());
            });
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".entry-title, div.entry-content p")];
    }
}
