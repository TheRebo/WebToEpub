import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient, type DnrRule } from "../http-client";
import { parserFactory } from "../registry";
import { DOMPurify } from "../runtime";

/**
 * NOTE: To add additional hostname/site support hard-coded hostnames used in
 *       implementation must also be fixed.
 */
parserFactory.register("fictionread.xyz", () => new FictionreadParser());

/**
 * Parser for the https://fictionread.xyz/ site.
 */
export class FictionreadParser extends Parser {
    constructor() {
        super();
    }

    /**
     * @private
     */
    removeOriginFromWebRequests = (() => {
        let done = false;

        return async () => {
            if (done) return;

            done = true;

            /**
             * Don't pass an origin header, because API fetches will fail if you
             * pass anything other than "fictionread.xyz" or nothing.
             *
             * @type { chrome.declarativeNetRequest.Rule[] }
             */
            const fetchRules: DnrRule[] = [
                {
                    id: 1,
                    priority: 1,
                    condition: {
                        urlFilter: "fictionread.xyz",
                    },
                    action: {
                        type: "modifyHeaders",
                        requestHeaders: [
                            {
                                header: "origin",
                                operation: "remove",
                            },
                        ],
                    },
                },
            ];

            await HttpClient.setDeclarativeNetRequestRules(fetchRules);
        };
    })();

    /**
     * @param { Document } dom
     * @param { string } url
     * @param { string } body
     * @param { HeadersInit } headers
     * @private
     */
    async fetchFlightEndpoint(
        dom: Document,
        url: string,
        body: string,
        headers: Record<string, string>,
    ) {
        this.removeOriginFromWebRequests();

        // Set header defaults, provided have priority.
        headers = {
            ...{
                //"x-from": "https://fictionread.xyz/"
            },
            ...headers,
        };

        /** @type { RequestInit } */
        const fetchOptions = {
            method: "POST",
            credentials: "include" as const,
            body: body,
            headers: headers,
        };

        const contentResponse = await HttpClient.wrapFetch(url, { fetchOptions: fetchOptions });
        const stringifier = contentResponse.makeTextDecoder(contentResponse.response);
        const bytes = new Uint8Array(contentResponse.arrayBuffer ?? new ArrayBuffer(0));

        const payload = FlightDecoder.from(bytes, { stringifier: stringifier, htmlBase: dom });

        return payload;
    }

    /**
     * @override
     * @param { Document } dom
     */
    override async getChapterUrls(dom: Document) {
        const novelID = /(?<=novel\/)(?<novelID>[^/?\s]+)(?=\/|\?|$)/.exec(dom.baseURI)?.groups?.[
            "novelID"
        ];

        if (!novelID) return null;

        const flight = await this.fetchFlightEndpoint(dom, dom.baseURI, `["${novelID}"]`, {
            // Magic value meaning: "Get the chapters ToC information".
            "Next-Action": "4faf3562c3dfac33c3861c1f0bc314f3e67e89c5",
        });
        const firstChunk = flight?.chunks[0];
        const payload =
            firstChunk instanceof TypedFlightChunk
                ? (firstChunk.decoded as FictionreadTocChapter[][])[0]
                : undefined;

        if (!payload) return null;

        return payload
            .filter((chapter) => !chapter["premium"])
            .map((chapter) => ({
                sourceUrl: `https://fictionread.xyz/chapter/${chapter["_id"]}?n=${novelID}`,
                title: `Chapter ${chapter["no"]}: ${chapter["title"]}`,
            }));
    }

    /**
     * @override
     * @param { string } url
     */
    override async fetchChapter(url: string) {
        try {
            const chapterID = /\/(?<chapter>[^/?]+)\/?(?:\?|$)/.exec(url)?.groups?.["chapter"];

            if (!chapterID) return null;

            const { dom, content } = Parser.makeEmptyDocForContent(url);

            const flight = await this.fetchFlightEndpoint(dom, url, `["${chapterID}"]`, {
                // Magic value meaning: "Get chapter content text".
                "Next-Action": "d1519557e507ca98f7d048353337ed88be599264",
            });
            const firstChunk = flight?.chunks[0];
            const payload =
                firstChunk instanceof TypedFlightChunk
                    ? (firstChunk.decoded as FictionreadChapterPayload[])[0]
                    : undefined;

            if (!payload) return null;

            const title = dom.createElement("h1");
            title.textContent = `Chapter ${payload["no"]}: ${payload["title"]}`;
            content.appendChild(title);

            content.append(payload["content"]);

            return dom;
        } catch (e) {
            console.error(e);
            return undefined;
        }
    }

    /**
     * @override
     * @param { Document } dom
     */
    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2");
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractAuthor(dom: Document) {
        return dom.querySelector("span:has(svg.lucide-pencil)")?.textContent?.trim();
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractDescription(dom: Document) {
        return dom.querySelector("p.line-clamp-3")?.textContent?.trim();
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractSubject(dom: Document) {
        /** @type { NodeListOf<HTMLSpanElement> } */
        const spans = dom.querySelectorAll("div:has(> span:first-of-type svg) > span.p-1");

        return Array.from(spans, (span) => span.textContent.trim()).join(", ");
    }

    /**
     * @override
     * @param { Document } dom
     */
    override findCoverImageUrl(dom: Document) {
        /** @type { HTMLImageElement | null } */
        const cover = dom.querySelector<HTMLImageElement>("img[alt*='main']");

        if (!cover) return null;

        const url = new URL(cover?.src);

        return url.searchParams.get("url");
    }
}

interface FictionreadTocChapter {
    _id: string;
    no: number | string;
    title: string;
    premium?: boolean;
}

interface FictionreadChapterPayload {
    no: number | string;
    title: string;
    content: string;
}

export interface FlightChunkData {
    id: number;
    tag: number | null;
    bytes: Uint8Array;
}

export type JsonTypes = string | number | boolean | null;
export type Circular<T> = T | CircularArray<T> | CircularObject<T>;
export type CircularArray<VT> = Circular<VT>[];
export interface CircularObject<VT> {
    [key: string]: Circular<VT>;
}
export type Json = Circular<JsonTypes>;
export type JsonReviver<T = JsonTypes> = (
    this: CircularObject<T> | CircularArray<T> | { "": Circular<T> },
    key: string,
    value: Circular<T>,
    context?: { source: string },
) => Circular<T> | undefined;

export interface FlightDecoderOptions {
    stringifier?: TextDecoder | ((bytes: Uint8Array) => string);
    parseModel?: boolean;
    parseHtml?: boolean;
    htmlBase?: Document | string;
}

/**
 * Parser/decoder class for the React "Flight" protocol mainly (if not only)
 * used by React Server Components (RSC).
 *
 * @class
 */
export class FlightDecoder {
    // #region Static Property Land

    /**
     * @private
     * @readonly
     */
    static DEFAULT_ENCODING = "UTF-8";

    // #endregion
    // #region Static Function Land

    /**
     * @overload
     * @param { Uint8Array } input
     * @param { object } [options]
     * @param { TextDecoder | ((bytes: Uint8Array) => string) } [options.stringifier]
     * @param { boolean } [options.parseModel]
     * @param { boolean } [options.parseHtml]
     * @param { Document | string } [options.htmlBase]
     * @returns { FlightDecoder }
     * @public
     */

    /**
     * @overload
     * @param { string } input
     * @param { object } [options]
     * @param { boolean } [options.parseModel]
     * @param { boolean } [options.parseHtml]
     * @param { Document | string } [options.htmlBase]
     * @returns { FlightDecoder }
     * @public
     */

    /**
     * @param { string | Uint8Array } input
     * @param { object } [options]
     * @param { TextDecoder | ((bytes: Uint8Array) => string) } [options.stringifier]
     * @param { boolean } [options.parseModel]
     * @param { boolean } [options.parseHtml]
     * @param { Document | string } [options.htmlBase]
     * @returns { FlightDecoder }
     * @public
     */
    static from(
        input: string | Uint8Array,
        { stringifier, parseModel = true, parseHtml = true, htmlBase }: FlightDecoderOptions = {},
    ): FlightDecoder {
        if (typeof input === "string") {
            const encoder = new TextEncoder();
            stringifier = new TextDecoder(encoder.encoding);
            input = encoder.encode(input);
        }

        if (!stringifier) stringifier = new TextDecoder(this.DEFAULT_ENCODING);

        const stringifierFn =
            stringifier instanceof TextDecoder ? stringifier.decode.bind(stringifier) : stringifier;

        return new FlightDecoder(input, stringifierFn, { parseModel, parseHtml, htmlBase });
    }

    // #endregion
    // #region Instance Property Land

    /**
     * @type { Uint8Array }
     * @protected
     */
    bytes: Uint8Array;

    /**
     * @type { (bytes: Uint8Array) => string }
     * @protected
     */
    stringifier: (bytes: Uint8Array) => string;

    /**
     * @type { Document }
     * @protected
     */
    document: Document;

    /**
     * @type { FlightChunk[] }
     * @public
     */
    chunks: FlightChunk[];

    // #endregion
    // #region Constructor Land

    /**
     * @constructor
     * @param { Uint8Array } bytes
     * @param { ((bytes: Uint8Array) => string) } stringifier
     * @param { object } [options]
     * @param { boolean } [options.parseModel]
     * @param { boolean } [options.parseHtml]
     * @param { Document | string } [options.htmlBase]
     * @private
     */
    constructor(
        bytes: Uint8Array,
        stringifier: (bytes: Uint8Array) => string,
        { parseModel, parseHtml, htmlBase }: Omit<FlightDecoderOptions, "stringifier"> = {},
    ) {
        this.bytes = bytes;
        this.stringifier = stringifier;
        this.document = document;

        const dataChunks = this.gatherChunkData();
        this.chunks = this.parseChunkData(dataChunks, { parseModel, parseHtml, htmlBase });
    }

    // #endregion
    // #region Byte Helper Land

    /**
     * @param { number } byte
     * @returns { boolean }
     * @protected
     */
    isHexByte(byte: number): boolean {
        return (
            (byte >= 48 && byte <= 57) || // Check for 0-9
            (byte >= 65 && byte <= 70) || // Check for A-F
            (byte >= 97 && byte <= 102) // Check for a-f
        );
    }

    /**
     * @param { number } byte
     * @returns { number }
     * @protected
     */
    hexByteToValue(byte: number): number {
        if (byte >= 48 && byte <= 57) return byte - 48;
        if (byte >= 65 && byte <= 70) return byte - 55;
        if (byte >= 97 && byte <= 102) return byte - 87;

        throw new Error("Invalid hex byte.");
    }

    // #endregion
    // #region Gathering Land

    /**
     * @returns { FlightChunkData[] }
     * @protected
     */
    gatherChunkData() {
        /** @type { FlightChunkData[] } */
        const chunks = [];

        let index = 0;

        while (index < this.bytes.length) {
            // Find hex value before ":" delimiter.
            const { nextIndex, value: id } = this.gatherHexValue(index, 58);
            index = nextIndex;

            if (index >= this.bytes.length) throw new Error("Bytes ended unexpectedly");

            switch (this.bytes[index]) {
                // It brokey :(
                case null:
                case undefined: {
                    throw new Error("Bytes ended unexpectedly.");
                }

                // Data length is prefixed.
                case 65: // A - ArrayBuffer-ish buffer row
                case 71: // G - Float32Array
                case 76: // L - Int32Array
                case 77: // M - BigInt64Array
                case 79: // O - Int8Array
                case 83: // S - Int16Array
                case 84: // T - Text/string
                case 85: // U - Uint8ClampedArray
                case 86: // V - DataView
                case 98: // b - Raw bytes
                case 103: // g - Float64Array
                case 108: // l - Uint32Array
                case 109: // m - BigUint64Array
                case 111: // o - raw buffer path
                case 115: {
                    // s - Uint16Array
                    const { nextIndex, tag, subBytes } = this.gatherLengthChunk(index);
                    index = nextIndex;
                    chunks.push({ id: id, tag: tag, bytes: subBytes });
                    break;
                }

                // Newline delimited.
                case 35: // # - Reserve, shouldn't actually be used.
                case 67: // C - Stop command?
                case 68: // D - Dev thing, shouldn't be a factor.
                case 69: // E - Error chunk
                case 72: // H - Hint chunk
                case 73: // I - Module chunk
                case 74: // J - Dev thing, shouldn't be a factor.
                case 78: // N - Dev thing, shouldn't be a factor.
                case 82: // R - Readable stream
                case 87: // W - Dev thing, shouldn't be a factor.
                case 88: // X - Async iterable
                case 114: // r - Readable byte stream
                case 120: {
                    // x - Async byte iterable
                    const { nextIndex, tag, subBytes } = this.gatherTaggedNewlineChunk(index);
                    index = nextIndex;
                    chunks.push({ id: id, tag: tag, bytes: subBytes });
                    break;
                }

                // Assume it's a newline delimited chunk without a tag.
                default: {
                    const { nextIndex, subBytes } = this.gatherNewlineChunk(index);
                    index = nextIndex;
                    chunks.push({ id: id, tag: null, bytes: subBytes });
                    break;
                }
            }
        }

        return chunks;
    }

    /**
     * @param { number } index
     * @param { number } delimiter
     * @returns { { nextIndex: number, value: number } }
     * @protected
     */
    gatherHexValue(index: number, delimiter: number): { nextIndex: number; value: number } {
        let value = 0;

        // Gather bytes until `delimiter`.
        while (index < this.bytes.length) {
            const byte = this.bytes[index];

            // If it is the delimiter we're done.
            if (byte === delimiter) break;

            if (byte == null || !this.isHexByte(byte)) throw new Error("Expected hex byte.");

            // Builds ID byte by byte as little endian.
            value = (value << 4) + this.hexByteToValue(byte);

            index++;
        }

        // Jump over delimiter.
        index++;

        return { nextIndex: index, value: value };
    }

    /**
     * @param { number } index
     * @returns { { nextIndex: number, tag: number, subBytes: Uint8Array } }
     * @protected
     */
    gatherLengthChunk(index: number): { nextIndex: number; tag: number; subBytes: Uint8Array } {
        const tag = this.bytes[index];

        if (!tag) throw new Error("A dev did something wrong here.");

        index++;

        // Gather hex value before "," delimiter.
        const { nextIndex, value: length } = this.gatherHexValue(index, 44);
        index = nextIndex;

        if (index >= this.bytes.length) throw new Error("Bytes ended unexpectedly.");

        const startIndex = index;
        const endIndex = index + length;

        if (endIndex > this.bytes.length) throw new Error("Specified length exceeds bytes.");

        index = endIndex;

        return {
            nextIndex: index,
            tag: tag,
            subBytes: this.bytes.subarray(startIndex, endIndex),
        };
    }

    /**
     * @param { number } index
     * @returns { { nextIndex: number, subBytes: Uint8Array } }
     * @protected
     */
    gatherNewlineChunk(index: number): { nextIndex: number; subBytes: Uint8Array } {
        const startIndex = index;

        // Walk until we find a newline.
        while (index < this.bytes.length && this.bytes[index] !== 10) index++;

        // NOTE: You could check if the current byte is a newline, and throw
        //       if it isn't; and that would be correct. But why?

        // Jump over delimiter.
        index++;

        return {
            nextIndex: index,
            subBytes: this.bytes.subarray(startIndex, index - 1), // Don't include the delimiter.
        };
    }

    /**
     * @param { number } index
     * @returns { { nextIndex: number, tag: number, subBytes: Uint8Array } }
     * @protected
     */
    gatherTaggedNewlineChunk(index: number): {
        nextIndex: number;
        tag: number;
        subBytes: Uint8Array;
    } {
        const tag = this.bytes[index];

        if (!tag) throw new Error("A dev did something wrong here.");

        index++;

        return { ...this.gatherNewlineChunk(index), tag: tag };
    }

    // #endregion
    // #region Parsing Land

    /**
     * @param { FlightChunkData[] } dataChunks
     * @param { object } [options]
     * @param { boolean } [options.parseModel]
     * @param { boolean } [options.parseHtml]
     * @param { Document | string } [options.htmlBase]
     * @returns { FlightChunk[] }
     * @protected
     */
    parseChunkData(
        dataChunks: FlightChunkData[],
        { parseModel, parseHtml, htmlBase }: Omit<FlightDecoderOptions, "stringifier"> = {},
    ): FlightChunk[] {
        /**
         * @type { FlightChunk[] }
         */
        const chunks: FlightChunk[] = [];

        for (const dataChunk of dataChunks) {
            try {
                switch (dataChunk.tag) {
                    // Untagged chunks.
                    case null: {
                        // Assume everything is a model not just raw JSON.
                        if (parseModel) {
                            chunks.push(
                                new ModelFlightChunk(
                                    dataChunk.id,
                                    dataChunk.tag,
                                    dataChunk.bytes,
                                    this.stringifier,
                                ),
                            );
                            break;
                        }

                        chunks.push(
                            new JsonFlightChunk(
                                dataChunk.id,
                                dataChunk.tag,
                                dataChunk.bytes,
                                this.stringifier,
                            ),
                        );
                        break;
                    }

                    // Text chunks.
                    case 84: {
                        if (parseHtml) {
                            /*
                             * HTML chunks are not in the real spec, just a QoL
                             * type, so there is no unique identifier for it.
                             */
                            try {
                                chunks.push(
                                    new HtmlFlightChunk(
                                        dataChunk.id,
                                        dataChunk.tag,
                                        dataChunk.bytes,
                                        this.stringifier,
                                        { htmlBase },
                                    ),
                                );
                                break;
                            } catch (_) {} // eslint-disable-line no-empty
                        }

                        chunks.push(
                            new TypedFlightChunk(
                                dataChunk.id,
                                dataChunk.tag,
                                dataChunk.bytes,
                                this.stringifier,
                            ),
                        );
                        break;
                    }

                    // Error chunk.
                    case 69: {
                        chunks.push(
                            new ErrorFlightChunk(
                                dataChunk.id,
                                dataChunk.tag,
                                dataChunk.bytes,
                                this.stringifier,
                            ),
                        );
                        break;
                    }

                    // All others are unhandled.
                    default: {
                        chunks.push(
                            new UnhandledFlightChunk(dataChunk.id, dataChunk.tag, dataChunk.bytes),
                        );
                        break;
                    }
                }
            } catch (error) {
                // If a real constructor throws try to not die entirely.
                chunks.push(
                    new BrokenFlightChunk(dataChunk.id, dataChunk.tag, dataChunk.bytes, error),
                );
            }
        }

        const chunksById = new Map(
            chunks
                .filter((chunk) => chunk instanceof TypedFlightChunk)
                .map((chunk) => [chunk.id, chunk]),
        );

        // Connect any model references to the appropriate.
        chunks
            .filter((chunk) => chunk instanceof ModelFlightChunk)
            .flatMap((chunk) => chunk.references)
            .forEach((reference) => (reference.chunk = chunksById.get(reference.id)));

        return chunks;
    }

    // #endregion
}

// #region Helper Class Land
// #region Chunk Class Land

/**
 * @class
 * @implements { FlightChunkData }
 * @abstract
 */
export class FlightChunk implements FlightChunkData {
    /**
     * @type { number }
     * @public
     */
    id: number;

    /**
     * @type { number | null }
     * @public
     */
    tag: number | null;

    /**
     * @type { Uint8Array }
     * @public
     */
    bytes: Uint8Array;

    /**
     * @param { number } id
     * @param { number | null } tag
     * @param { Uint8Array } bytes
     * @protected
     */
    constructor(id: number, tag: number | null, bytes: Uint8Array) {
        this.id = id;
        this.tag = tag;
        this.bytes = bytes;
    }
}

/**
 * @class
 * @extends { FlightChunk }
 */
export class UnhandledFlightChunk extends FlightChunk {
    /**
     * @param { number } id
     * @param { number | null } tag
     * @param { Uint8Array } bytes
     * @public
     */
    constructor(id: number, tag: number | null, bytes: Uint8Array) {
        super(id, tag, bytes);
    }
}

/**
 * @class
 * @extends { FlightChunk }
 */
export class BrokenFlightChunk extends FlightChunk {
    /**
     * @type { unknown }
     * @public
     */
    error: unknown;

    /**
     * @param { number } id
     * @param { number | null } tag
     * @param { Uint8Array } bytes
     * @param { unknown } error
     * @public
     */
    constructor(id: number, tag: number | null, bytes: Uint8Array, error: unknown) {
        super(id, tag, bytes);
        this.error = error;
    }
}

/**
 * @template T
 * @class
 * @extends { FlightChunk }
 */
export class TypedFlightChunk<T = unknown> extends FlightChunk {
    /**
     * @override
     * @type { 84 | 69 | null }
     * @public
     */
    override tag: 84 | 69 | null;

    /**
     * @type { T }
     * @public
     */
    decoded: T;

    /**
     * @param { number } id
     * @param { 84 | 69 | null } tag
     * @param { Uint8Array } bytes
     * @param { (bytes: Uint8Array) => T } decoder
     * @public
     */
    constructor(
        id: number,
        tag: 84 | 69 | null,
        bytes: Uint8Array,
        decoder: (bytes: Uint8Array) => T,
    ) {
        if (tag !== 84 && tag !== 69 && tag !== null)
            throw new Error("Not a supported typed chunk.");

        super(id, tag, bytes);
        this.tag = tag;
        this.decoded = decoder(this.bytes);
    }
}

/**
 * @class
 * @extends { TypedFlightChunk<Document | DocumentFragment> }
 */
export class HtmlFlightChunk extends TypedFlightChunk<Document | DocumentFragment> {
    /**
     * @override
     * @type { 84 }
     * @public
     */
    override tag: 84;

    /**
     * @param { number } id
     * @param { 84 } tag
     * @param { Uint8Array } bytes
     * @param { (bytes: Uint8Array) => string } stringifier
     * @param { object } [options]
     * @param { Document | string } [options.htmlBase]
     * @public
     */
    constructor(
        id: number,
        tag: 84,
        bytes: Uint8Array,
        stringifier: (bytes: Uint8Array) => string,
        { htmlBase }: { htmlBase?: Document | string } = {},
    ) {
        if (tag !== 84) throw new Error("Not a text chunk.");

        super(id, tag, bytes, function (bytes: Uint8Array) {
            return HtmlFlightChunk.defaultStringToHtml(stringifier(bytes), { htmlBase });
        });

        this.tag = tag;
    }

    /**
     * @param { string } stringified
     * @param { object } [options]
     * @param { Document | string } [options.htmlBase]
     * @returns { Document | DocumentFragment }
     * @protected
     */
    static defaultStringToHtml(
        stringified: string,
        { htmlBase = document }: { htmlBase?: Document | string } = {},
    ): Document | DocumentFragment {
        if (!HtmlFlightChunk.looksLikeHTML(stringified))
            throw new Error("Decoded doesn't look like HTML.");

        const sanitized = DOMPurify.sanitize(stringified);

        // Pure paranoia to check again.
        if (!HtmlFlightChunk.looksLikeHTML(sanitized))
            throw new Error("Sanitized doesn't look like HTML.");

        if (HtmlFlightChunk.looksLikeFullDocument(sanitized)) {
            const dom = new DOMParser().parseFromString(sanitized, "text/html");

            util.setBaseTag(typeof htmlBase === "string" ? htmlBase : htmlBase.baseURI, dom);

            return dom;
        }

        const dom =
            typeof htmlBase === "string" ? Parser.makeEmptyDocForContent(htmlBase).dom : htmlBase;

        const context = new DOMParser().parseFromString(sanitized, "text/html").body;

        const fragment = dom.createDocumentFragment();
        fragment.append(...context.childNodes);

        return fragment;
    }

    /**
     * @param { string } string
     * @returns { boolean }
     * @public
     */
    static looksLikeHTML(string: string): boolean {
        return /^(?:<!doctype html\b[\s\S]*|<!--[\s\S]*-->|<([a-z][a-z0-9-]*)\b[^>]*>[\s\S]*<\/\1>|<([a-z][a-z0-9-]*)\b[^>]*\/?>)$/.test(
            string,
        );
    }

    /**
     * @param { string } string
     * @returns { boolean }
     * @public
     */
    static looksLikeFullDocument(string: string): boolean {
        return /^\s*<!doctype\s+html\b/i.test(string) || /<html\b/i.test(string);
    }
}

/**
 * @class
 * @template [T=JsonTypes]
 * @extends { TypedFlightChunk<Circular<T>> }
 */
export class JsonFlightChunk<T = JsonTypes> extends TypedFlightChunk<Circular<T>> {
    /**
     * @override
     * @type { 69 | null }
     * @public
     */
    override tag: 69 | null;

    /**
     * @param { number } id
     * @param { 69 | null } tag
     * @param { Uint8Array } bytes
     * @param { (bytes: Uint8Array) => string } stringifier
     * @param { object } [options]
     * @param { JsonReviver<T> } [options.reviver]
     */
    constructor(
        id: number,
        tag: 69 | null,
        bytes: Uint8Array,
        stringifier: (bytes: Uint8Array) => string,
        { reviver }: { reviver?: JsonReviver<T> } = {},
    ) {
        if (tag !== 69 && tag !== null) throw new Error("Not a json chunk.");

        super(id, tag, bytes, function (bytes: Uint8Array) {
            return JSON.parse(stringifier(bytes), reviver) as Circular<T>;
        });
        this.tag = tag;
    }
}

/**
 * @class
 * @extends { JsonFlightChunk<unknown> }
 */
export class ModelFlightChunk extends JsonFlightChunk<unknown> {
    /**
     * @type { FlightModel<unknown>[] }
     * @public
     */
    models: FlightModel<unknown>[];

    /**
     * @type { FlightReference<unknown>[] }
     * @public
     */
    get references(): FlightReference<unknown>[] {
        return this.models.filter(
            (model): model is FlightReference<unknown> => model instanceof FlightReference,
        );
    }

    /**
     * @param { number } id
     * @param { 69 | null } tag
     * @param { Uint8Array } bytes
     * @param { (bytes: Uint8Array) => string } stringifier
     */
    constructor(
        id: number,
        tag: 69 | null,
        bytes: Uint8Array,
        stringifier: (bytes: Uint8Array) => string,
    ) {
        /** @type { FlightModel<unknown>[] } */
        const models: FlightModel<unknown>[] = [];

        /**
         * @type { JsonReviver<unknown> }
         */
        const reviver: JsonReviver<unknown> = function (key, value, _context) {
            if (!value || typeof value !== "string" || value.length < 1 || value.at(0) !== "$")
                return value;

            // Special model used to represent an element; ignore for now.
            if (value.length === 1) return value;

            switch (value.at(1)) {
                // Ignore these for now.
                case "L": // Lazy react node.
                case "S": // Symbol reference.
                case "h": // Server reference.
                case "T": // Temporary reference.
                case "Q": // Map
                case "W": // Set
                case "B": // Blob
                case "K": // FormData
                case "Z": // Error
                case "i": // Iterator
                case "I": // Infinity
                case "-": // -0 or -Infinity
                case "N": // NaN
                case "u": // Undefined; matches $undefined.
                case "n": // BigInt
                case "P": // Dev-only
                case "E": // Dev-only
                case "Y": // Dev-only
                    return value;

                case "D": // Date
                    models.push(new FlightValue(this, key, value, new Date(value.slice(2))));
                    return value;

                // The ones we care about for now.
                case "$": // Escaped string value.
                    models.push(new FlightValue(this, key, value, value.slice(1)));
                    return value;

                case "@": // Async chunk reference.
                    models.push(
                        new FlightReference(this, key, value, parseInt(value.slice(2), 16)),
                    );
                    return value;

                // Assume chunk reference
                default: {
                    models.push(
                        new FlightReference(this, key, value, parseInt(value.slice(1), 16)),
                    );
                    return value;
                }
            }
        };

        super(id, tag, bytes, stringifier, { reviver });
        this.models = models;
    }
}

/**
 * @class
 * @extends { ModelFlightChunk }
 */
export class ErrorFlightChunk extends ModelFlightChunk {
    /**
     * @override
     * @type { 69 }
     * @public
     */
    override tag: 69;

    /**
     *
     * @param { number} id
     * @param { 69 } tag
     * @param { Uint8Array } bytes
     * @param { (bytes: Uint8Array) => string } stringifier
     */
    constructor(
        id: number,
        tag: 69,
        bytes: Uint8Array,
        stringifier: (bytes: Uint8Array) => string,
    ) {
        super(id, tag, bytes, stringifier);
        this.tag = tag;
    }
}

// #endregion
// #region Model Class Land

/**
 * @template T
 * @class
 */
export class FlightModel<T = unknown> {
    /**
     * @type { object }
     * @protected
     */
    _target: object;

    /**
     * @returns { object }
     * @public
     */
    get target(): object {
        return this._target;
    }

    /**
     * @type { string }
     * @protected
     */
    _key: string;

    /**
     * @returns { string }
     * @public
     */
    get key(): string {
        return this._key;
    }

    /**
     * @type { string }
     * @protected
     */
    _original: string;

    /**
     * @returns { string }
     * @public
     */
    get original(): string {
        return this._original;
    }

    /**
     * @abstract
     * @returns { T }
     * @public
     */
    get value(): T {
        throw new Error("Abstract method not implemented.");
    }

    /**
     * @abstract
     * @param { T } value
     * @returns { void }
     * @public
     */
    set value(_value: T) {
        throw new Error("Abstract method not implemented.");
    }

    /**
     * @abstract
     * @param { object } target
     * @param { string } key
     * @param { string } original
     * @protected
     */
    constructor(target: object, key: string, original: string) {
        this._target = target;
        this._key = key;
        this._original = original;
    }

    /**
     * @returns { void }
     * @public
     */
    attach(): void {
        Object.defineProperty(this.target, this.key, {
            get: () => {
                return this.value;
            },
            set: (value: T) => {
                this.value = value;
            },
            configurable: true,
            enumerable: true,
        });
    }

    /**
     * @returns { void }
     * @public
     */
    detach(): void {
        Object.defineProperty(this.target, this.key, {
            value: this.original,
            configurable: true,
            enumerable: true,
            writable: true,
        });
    }
}

/**
 * @template T
 * @class
 * @extends { FlightModel<T> }
 */
export class FlightValue<T = unknown> extends FlightModel<T> {
    /**
     * @type { T }
     * @protected
     */
    _resolved: T;

    /**
     * @returns { T }
     * @public
     */
    get resolved(): T {
        return this._resolved;
    }

    /**
     * @override
     * @returns { T }
     * @public
     */
    override get value(): T {
        return this.resolved;
    }

    /**
     * @override
     * @param { T } value
     * @returns { void }
     * @public
     */
    override set value(value: T) {
        this._resolved = value;
    }

    /**
     * @param { object } target
     * @param { string } key
     * @param { string } original
     * @param { T } resolved
     */
    constructor(target: object, key: string, original: string, resolved: T) {
        super(target, key, original);
        this._resolved = resolved;
    }
}

/**
 * @template T
 * @class
 * @extends { FlightModel<T | string> }
 */
export class FlightReference<T = unknown> extends FlightModel<T | string> {
    /**
     * @type { number }
     * @protected
     */
    _id: number;

    /**
     * @returns { number }
     * @public
     */
    get id(): number {
        return this._id;
    }

    /**
     * @type { TypedFlightChunk<T> | undefined }
     * @protected
     */
    _chunk: TypedFlightChunk<T> | undefined;

    /**
     * @returns { TypedFlightChunk<T> | undefined }
     * @public
     */
    get chunk(): TypedFlightChunk<T> | undefined {
        return this._chunk;
    }

    /**
     * @param { TypedFlightChunk<T> | undefined } chunk
     * @returns { void }
     * @public
     */
    set chunk(chunk: TypedFlightChunk<T> | undefined) {
        this._chunk = chunk;
        if (chunk) this.attach();
        else this.detach();
    }

    /**
     * @override
     * @returns { string | T }
     * @public
     */
    override get value(): string | T {
        return this.chunk?.decoded ?? this.original;
    }

    /**
     * @override
     * @param { T | string } value
     * @returns { void }
     */
    override set value(value: T | string) {
        if (this.chunk) this.chunk.decoded = value as T;
    }

    /**
     * @param { object } target
     * @param { string } key
     * @param { string } original
     * @param { number } id
     * @public
     */
    constructor(target: object, key: string, original: string, id: number) {
        super(target, key, original);
        this._id = id;
    }
}

// #endregion
// #endregion
// #region JSDOC Typedef Land

/**
 * @typedef { object } FlightChunkData
 * @property { number } id
 * @property { number | null } tag
 * @property { Uint8Array } bytes
 */

/**
 * @template T
 * @typedef { T | CircularArray<T> | CircularObject<T> } Circular
 */

/**
 * @template VT
 * @typedef { Circular<VT>[] } CircularArray
 */

/**
 * @template VT
 * @typedef { { [key: string]: Circular<VT> } } CircularObject
 */

/**
 * @typedef { string | number | boolean | null } JsonTypes
 */

/**
 * @typedef { Circular<JsonTypes> } Json
 */

/**
 * @template [T=JsonTypes]
 * @callback JsonReviver
 * @this { CircularObject<T> | CircularArray<T> | { "": Circular<T> } }
 * @param { string } key
 * @param { Circular<T> } value
 * @param { { source: string } } [context]
 * @returns { Circular<T> | undefined }
 */

// #endregion
