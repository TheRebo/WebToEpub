import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("spiritfanfiction.com", () => new SpiritfanfictionParser());

export class SpiritfanfictionParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("table.listagemCapitulos");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.texto-capitulo");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.tituloPrincipal");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.tituloPrincipal");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "section.boxConteudo");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("section.boxConteudo div.texto")];
    }
}
