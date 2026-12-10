import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("atlantisviendong.com", () => new AtlantisVienDongParser());
export class AtlantisVienDongParser extends Parser {
    constructor() {
        super();
    }
    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector(".uk-nav-sub");
        return util.hyperlinksToChapterList(menu);
    }

    // this website has some template that change every webpage so had to make a function to find the template by index and then use that to find the content and title and other info
    findTemplateByIndex(dom: Document, index: number) {
        const selector = `[id$="#${index}"]`;
        for (const element of dom.querySelectorAll(selector)) {
            if (element.id.startsWith("template-") && element.id.endsWith(`#${index}`)) {
                return element;
            }
        }
        return null;
    }

    override findContent(dom: Document) {
        const element = this.findTemplateByIndex(dom, 0);
        if (element) {
            // Remove plus symbols at the end of sentences
            util.removeChildElementsMatchingSelector(element, "span.highlight-comment-btn");
        }
        return element;
    }

    override extractTitleImpl(dom: Document) {
        return this.findTemplateByIndex(dom, 1);
    }

    override extractAuthor(dom: Document) {
        const authorLabel = this.findTemplateByIndex(dom, 2)?.querySelector("strong:nth-child(1)");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang");
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div.uk-grid-margin-small:nth-child(1)")];
        return tags.map((e) => (e.textContent ?? "").trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return this.findTemplateByIndex(dom, 7)
            ?.querySelector("div:nth-child(2)")
            ?.textContent?.trim();
    }

    // There is a element that does has the chapter and content but theres some trash in it so this is included
    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.uk-text-center");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#image");
    }
}
