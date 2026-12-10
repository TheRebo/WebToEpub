import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  parses fictionmania.tv
  Notes:
  * For this to work, need to go to page with set of chapters.
  * If book has more than 25 chapters, will need to get each set to chapters and
    put them together manually using "Edit Chapter URLs"
*/

parserFactory.register("fictionmania.tv", () => new FictionManiaParser());

export class FictionManiaParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = util.hyperlinksToChapterList(dom.body, this.isChapterHref);
        return Promise.resolve(chapters.reverse());
    }

    isChapterHref(link: Element) {
        const anchor = link as HTMLAnchorElement;
        return (
            anchor.pathname.indexOf("/stories/readhtmlstory.html") !== -1 ||
            anchor.pathname.indexOf("/stories/readtextstory.html") !== -1
        );
    }

    override findContent(dom: Document) {
        let content: Element | null = util.getElement(dom, "div", (e) => e.style.marginLeft !== "");
        if (content === null) {
            // older versions have text in a <pre> element
            content = dom.querySelector("pre");
        }
        return content;
    }

    override customRawDomToContentStep(chapter: WebPage, content: Element) {
        if (content.tagName.toLowerCase() === "pre" && chapter.rawDom) {
            util.convertPreTagToPTags(chapter.rawDom, content, "\n\n");
        }
    }

    override extractTitleImpl(dom: Document) {
        return util.getElement(dom.body, "a", (e) => this.isChapterHref(e));
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector<HTMLElement>(
            "a[href*='/searchdisplay/authordisplay.html?word=']",
        );
        return author === null ? super.extractAuthor(dom) : author.innerText;
    }
}
