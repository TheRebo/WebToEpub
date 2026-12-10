/**
 * Turning HTML into XHTML.
 *
 * A chapter's content arrives as HTML, but it is written into the book as
 * XHTML — which is XML. The difference matters: XML has no void elements, so
 * `<br>` and `<hr>` and `<img>` have to be closed, and an attribute's value
 * has to be quoted and escaped. HTML's serialiser does none of that, so a
 * chapter with a line break would produce a file that is not well-formed
 * XML, and a reader that checks would refuse the whole book.
 *
 * The serialiser here works on the parsed document rather than on the text,
 * so it cannot be fooled by the content's shape.
 */

import { stripIllegalXmlCharacters } from "../util/xml-characters";

/**
 * The namespace the chapter's own root declares.
 *
 * A chapter's content is written inside an XHTML document, whose root
 * declares this namespace. An element inside the content that declares it
 * again is saying nothing new, so the declaration is left out.
 */
const XHTML_NAMESPACE = "http://www.w3.org/1999/xhtml";

/** The namespace SVG elements live in. */
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** The namespace `xlink:` attributes live in. */
const XLINK_NAMESPACE = "http://www.w3.org/1999/xlink";

/** XML namespace prefixes that are always bound without an explicit `xmlns:` attribute. */
const BUILTIN_XML_PREFIXES: ReadonlySet<string> = new Set(["xml", "xmlns"]);

/**
 * The name an element is written under.
 *
 * An HTML element's name is folded to lower case, because that is how HTML
 * spells them. An SVG element's name is not: the name is part of the element,
 * and a reader that is given `lineargradient` instead of `linearGradient` does
 * not recognise it — the gradient is simply not drawn.
 *
 * The parser keeps the case of an SVG name for us — it is the only namespace
 * whose names are case-sensitive — so the name is written as it stands.
 *
 * @param element The element.
 * @returns The name to write.
 */
function elementName(element: Element, declaredPrefixes: ReadonlySet<string>): string {
    if (element.namespaceURI === SVG_NAMESPACE) return element.tagName;
    const lower = element.tagName.toLowerCase();
    const colon = lower.indexOf(":");
    if (colon >= 0) {
        const prefix = lower.slice(0, colon);
        if (!declaredPrefixes.has(prefix)) {
            return lower.replace(/:/g, "-");
        }
    }
    return lower;
}

/** The elements that never have content. */
const VOID_ELEMENTS = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
]);

/**
 * Serialise a document fragment as XML.
 *
 * The result is well-formed XML: void elements are closed, attributes are
 * quoted, and the characters that XML reserves are escaped.
 *
 * @param fragment The content to serialise. It may be a fragment or the
 *   body of a parsed document.
 * @returns The content, as XML.
 */
export function serializeAsXml(fragment: DocumentFragment | HTMLElement): string {
    let output = "";

    for (const node of Array.from(fragment.childNodes)) {
        output += serializeNode(node);
    }

    return output;
}

/**
 * Serialise one node, and everything under it.
 *
 * @param node The node to serialise.
 * @returns The node, as XML.
 */
function serializeNode(
    node: Node,
    parentNamespace = XHTML_NAMESPACE,
    declaredPrefixes: ReadonlySet<string> = BUILTIN_XML_PREFIXES,
): string {
    // A comment carries no content a reader needs, and its text can hold
    // anything at all.
    if (node.nodeType === 8) return "";

    // Processing instructions and doctypes have no place in a chapter's body.
    if (node.nodeType !== 1 && node.nodeType !== 3 && node.nodeType !== 4) return "";

    if (node.nodeType === 3) return escapeText(node.nodeValue ?? "");
    // A CDATA section carries its payload verbatim, so a `]]>` inside it would
    // close the section early and leave the rest of the file unparsed. The
    // HTML parser never produces one, but the serialiser is a public helper
    // and a caller could hand it anything.
    if (node.nodeType === 4) return `<![CDATA[${splitCdata(node.nodeValue ?? "")}]]>`;

    const element = node as Element;
    const namespace = element.namespaceURI ?? parentNamespace;

    // Collect namespace prefix declarations on this element first so attributes
    // on the same element and descendants know which prefixes are in scope.
    const nextPrefixes = new Set(declaredPrefixes);
    let usesXlink = false;
    for (const attribute of Array.from(element.attributes)) {
        if (!isXmlAttributeName(attribute.name)) continue;
        if (attribute.name.startsWith("xmlns:") && attribute.value !== "") {
            nextPrefixes.add(attribute.name.slice(6));
        } else if (attribute.name.startsWith("xlink:")) {
            usesXlink = true;
        }
    }
    if (usesXlink && namespace === SVG_NAMESPACE && !nextPrefixes.has("xlink")) {
        nextPrefixes.add("xlink");
    }

    const tag = elementName(element, nextPrefixes);
    let output = `<${tag}`;

    if (
        namespace === SVG_NAMESPACE &&
        parentNamespace !== SVG_NAMESPACE &&
        !element.hasAttribute("xmlns")
    ) {
        output += ` xmlns="${SVG_NAMESPACE}"`;
    } else if (
        namespace === XHTML_NAMESPACE &&
        parentNamespace !== XHTML_NAMESPACE &&
        !element.hasAttribute("xmlns")
    ) {
        output += ` xmlns="${XHTML_NAMESPACE}"`;
    }

    if (usesXlink && namespace === SVG_NAMESPACE && !element.hasAttribute("xmlns:xlink")) {
        output += ` xmlns:xlink="${XLINK_NAMESPACE}"`;
    }

    for (const attribute of Array.from(element.attributes)) {
        // A namespace declaration is kept, except for the one the chapter's
        // own root (or an XHTML ancestor) already declares.
        if (
            attribute.name === "xmlns" &&
            attribute.value === XHTML_NAMESPACE &&
            parentNamespace === XHTML_NAMESPACE
        ) {
            continue;
        }
        // An attribute's name is written as it stands. A name that XML does
        // not allow is dropped: a name carrying a `<` would start a tag, and
        // the chapter would not be well-formed XML — which a reader refuses
        // the whole book over, not just the one chapter.
        if (!isXmlAttributeName(attribute.name)) continue;
        // Empty `xmlns:prefix=""` is illegal in XML 1.0 + Namespaces.
        if (attribute.name.startsWith("xmlns:") && attribute.value === "") continue;
        const colon = attribute.name.indexOf(":");
        if (colon >= 0) {
            const prefix = attribute.name.slice(0, colon);
            if (!nextPrefixes.has(prefix)) continue;
        }
        output += ` ${attribute.name}="${escapeAttribute(attribute.value)}"`;
    }

    if (VOID_ELEMENTS.has(tag)) {
        return `${output} />`;
    }

    output += ">";

    for (const child of Array.from(element.childNodes)) {
        output += serializeNode(child, namespace, nextPrefixes);
    }

    return `${output}</${tag}>`;
}

/**
 * Whether a name is one XML accepts for an attribute.
 *
 * An XML name may not hold a `<`, a `>`, a quote or an equals sign, and it
 * may not start with a digit, a dot or a dash. A name that breaks the rule is
 * not written out at all: an attribute whose name carries a `<` starts a tag
 * where there should be none, and the file stops being well-formed XML.
 *
 * @param name The attribute's name.
 * @returns Whether the name may be written.
 */
function isXmlAttributeName(name: string): boolean {
    if (!name) return false;
    // XML QName rule: NCName with an optional `prefix:localName`.
    return /^[A-Za-z_][A-Za-z0-9._-]*(?::[A-Za-z_][A-Za-z0-9._-]*)?$/.test(name);
}

/**
 * Escape text for XML content.
 *
 * The characters XML does not allow are removed rather than escaped — XML 1.0
 * permits the tab, the line feed and the carriage return, and everything from
 * U+0020 upwards, and nothing else below U+0020 can appear in a document at
 * all, not even as a character reference. A chapter that carries one is a file
 * that is not well-formed XML, and a reader that checks refuses the whole book
 * rather than the one chapter.
 *
 * A site can put one of these into its own markup, so the extension cannot
 * assume they are not there.
 *
 * @param text The text to escape.
 * @returns The escaped text.
 */
function escapeText(text: string): string {
    return stripIllegalXmlCharacters(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

/**
 * Escape a value for an XML attribute.
 *
 * @param value The value to escape.
 * @returns The escaped value.
 */
function escapeAttribute(value: string): string {
    return escapeText(value).replace(/"/g, "&quot;").replace(/\r?\n/g, "&#10;");
}

/**
 * Make a payload safe to put inside a CDATA section.
 *
 * A CDATA section ends at the first `]]>`. Splitting the payload there and
 * writing `]]]]><![CDATA[>` in its place keeps the text the same while
 * making sure the section does not end early.
 *
 * @param text The payload.
 * @returns The payload, made safe.
 */
function splitCdata(text: string): string {
    return stripIllegalXmlCharacters(text).replace(/]]>/g, "]]]]><![CDATA[>");
}
