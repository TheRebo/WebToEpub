import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("bnatranslations.com", () => new BnatranslationsParser());

export class BnatranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll(".elementor-text-editor a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("article .post__content .elementor-widget-container");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".page__title h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".page__title h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".elementor-widget-container");
    }

    override preprocessRawDom(chapterDom: Document) {
        util.removeElements(chapterDom.querySelectorAll(".elementor-button-wrapper"));
        const containers = [
            ...chapterDom.querySelectorAll("article .post__content .elementor-widget-container"),
        ];
        const container = containers[0];
        if (!container) {
            return;
        }
        let i = 0;
        while (++i < containers.length) {
            const current = containers[i];
            if (!current) {
                continue;
            }
            const hasFollowButton = current.querySelector(".wordpress-follow-button") !== null;
            if (hasFollowButton) {
                break;
            }
            util.moveChildElements(current, container);
            current.remove();
        }
    }
}
