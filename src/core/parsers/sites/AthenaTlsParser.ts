import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("athenatls.com", () => new AthenaTlsParser());

export class AthenaTlsParser extends Parser {
    constructor() {
        super();

        this.minimumThrottle = 3000;
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLElement>("a.nv-mokuji__row")]
            .map((a) => {
                // Remove other unnecessary `span` elements in `a` element.
                a.innerText = a.querySelector<HTMLElement>("span.nv-mokuji__t")?.innerText ?? "";
                return a;
            })
            .map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("article#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.nv-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.nv-byline span b");

        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".nv-genres a")];
        return tags
            .map((e) => {
                // Remove kanji (?) on the first Genre in Genre List
                if (e.className === "lead") {
                    // Use Regex pattern in case having more than one kanji in Japanese brackets.
                    e.textContent = e.textContent.replace(/【[^】]*】/, "");
                }
                return e.textContent.trim();
            })
            .join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("section.nv-syn")?.textContent.trim() ?? "";
    }

    override findCoverImageUrl(dom: Document) {
        const div = dom.querySelector<HTMLImageElement>("div.nv-front__img img");
        const imgUrl = div?.src || null;

        return imgUrl;
    }
}
