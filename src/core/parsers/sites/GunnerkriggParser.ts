import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("gunnerkrigg.com", () => new GunnerkriggParser());

export class GunnerkriggParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLOptionElement>("select[name='page'] option")].map(
            (option) => this.optionToChapter(option),
        );
    }

    optionToChapter(option: HTMLOptionElement) {
        return {
            sourceUrl: "https://www.gunnerkrigg.com/?p=" + option.value,
            title: (option.textContent ?? "").trim(),
        };
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div.comic");
        if (content !== null) {
            util.removeChildElementsMatchingSelector(content, ".nav, .extra");
        }
        return content;
    }
}
