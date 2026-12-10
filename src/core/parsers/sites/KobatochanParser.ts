import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

//dead url/ parser
parserFactory.register("kobatochan.com", () => new KobatochanParser());

export class KobatochanParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override fetchChapter(url: string) {
        return HttpClient.wrapFetch(url).then((xhr) => {
            const newDom = xhr.responseXML;
            const extraPageUrls = KobatochanParser.findAdditionalPageUrls(newDom);
            KobatochanParser.removePaginationElements(newDom);
            return this.fetchAdditionalPages(newDom, extraPageUrls.reverse());
        });
    }

    static findAdditionalPageUrls(dom: Document): string[] {
        const pages: string[] = [];
        for (const a of dom.querySelectorAll<HTMLAnchorElement>(
            "div.pgntn-page-pagination-block a",
        )) {
            if (!pages.includes(a.href)) {
                pages.push(a.href);
            }
        }
        return pages;
    }

    fetchAdditionalPages(dom: Document, extraPageUrls: string[]): Promise<Document> {
        const nextUrl = extraPageUrls.pop();
        if (!nextUrl) {
            return Promise.resolve(dom);
        }
        return HttpClient.wrapFetch(nextUrl).then((xhr) => {
            const newDom = xhr.responseXML;
            KobatochanParser.removePaginationElements(newDom);
            const dest = this.findContent(dom);
            const src = this.findContent(newDom);
            if (dest && src) {
                for (const node of [...src.childNodes]) {
                    dest.appendChild(node);
                }
            }
            return this.fetchAdditionalPages(dom, extraPageUrls);
        });
    }

    static removePaginationElements(dom: Document) {
        return util.removeElements(
            dom.querySelectorAll("div.page-link, div.pgntn-multipage, div.g-dyn"),
        );
    }
}
