import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("peachblossomcodex.com", () => new PeachblossomcodexParser());

export class PeachblossomcodexParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.pbc_novel_chapters_wrapper");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.et_pb_row_inner_1_tb_body");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h4.et_pb_module_header");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#main-content");
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        if (!content) {
            return;
        }
        const note = webPageDom.querySelector("div.et_pb_row_inner_2_tb_body");
        if (note !== null) {
            content.append(note);
        }
        const footnotes = [...content.querySelectorAll(".wpcmtt")];
        this.moveFootnotes(webPageDom, content, footnotes);
    }

    moveFootnotes(dom: Document, content: Element, footnotes: Element[]) {
        if (0 < footnotes.length) {
            const list = dom.createElement("ol");
            for (const f of footnotes) {
                const item = dom.createElement("li");
                f.removeAttribute("style");
                item.appendChild(f);
                list.appendChild(item);
            }
            const header = dom.createElement("h2");
            header.appendChild(dom.createTextNode("Footnotes"));
            content.appendChild(header);
            content.appendChild(list);
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.et_pb_module.et_pb_post_content")];
    }
}
