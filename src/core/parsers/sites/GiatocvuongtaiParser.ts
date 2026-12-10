import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";

parserFactory.register("giatocvuongtai.com", () => new GiatocvuongtaiParser());
HttpClient.blockedSites.add("giatocvuongtai.com");

export class GiatocvuongtaiParser extends Parser {
    constructor() {
        super();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    override async getChapterUrls() {
        return [];
    }

    override findContent(dom: Document) {
        return dom.body;
    }
}
