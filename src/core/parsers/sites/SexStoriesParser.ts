import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("sexstories.com", () => new SexStoriesParser());

export class SexStoriesParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("tbody");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#story_center_panel");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("#content h3:nth-of-type(2)");
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector("h3.notice div.left")?.textContent ?? null;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "button, span.title_link, .top_info," +
                " .story_date, .fontSizer, div.block_panel .story_info, #vote_details_div, #rating, #addfavorite," +
                " .title_panel, #bottom_panel, .count_comments, .pager, #comments",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }
}
