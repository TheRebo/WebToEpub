/**
 * Small, dependency-free helpers shared across the extension.
 *
 * Everything here is pure and side-effect free unless stated otherwise, so
 * it can be unit tested without a DOM.
 */

/**
 * Remove characters that are unsafe in a filename on any of the platforms a
 * reader might sync an EPUB to.
 *
 * The reserved-name check covers Windows' `CON`, `PRN`, `AUX`, `NUL`, `COM1`
 * … `COM9`, and `LPT1` … `LPT9`, which fail silently in some tools and
 * loudly in others.
 */
const RESERVED_FILENAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

/**
 * Whether a character is a control character.
 *
 * C0 controls (U+0000–U+001F), the delete character (U+007F), and the C1
 * range (U+0080–U+009F) are all illegal or dangerous in a filename. This is a
 * function rather than a regular expression because `no-control-regex` (rightly)
 * refuses to let control characters live inside a pattern literal, and
 * escaping them does not satisfy the rule.
 */
function isControlCharacter(character: string): boolean {
    const code = character.charCodeAt(0);
    return code <= 0x1f || (code >= 0x7f && code <= 0x9f);
}

export function safeForFileName(title: string, maxLength = 120): string {
    // Control characters, removed first so whitespace/dot trimming cannot leave
    // trailing dots or whitespace behind when a control character separated them.
    let safe = [...title]
        .filter((character) => !isControlCharacter(character))
        .join("")
        // Path separators and characters that are illegal on Windows.
        .replace(/[\\/:*?"<>|]/g, "-")
        // Leading and trailing dots, spaces, and hyphens left by stripped
        // punctuation (e.g. a trailing "?" turning into "-").
        .replace(/^[\s.-]+|[\s.-]+$/g, "")
        // Collapse runs of whitespace to a single space.
        .replace(/\s+/g, " ")
        .trim();

    if (safe.length === 0) safe = "untitled";
    if (RESERVED_FILENAMES.test(safe)) safe = `_${safe}`;

    const codePoints = [...safe];
    if (codePoints.length > maxLength) {
        safe = codePoints.slice(0, maxLength).join("").trim();
        // Truncation can leave a trailing dot, space, or hyphen behind.
        safe = safe.replace(/[\s.-]+$/g, "");
        if (safe.length === 0) safe = "untitled";
    }

    return safe;
}

/**
 * Normalise a URL so two references to the same page compare equal.
 *
 * Strips the protocol, the trailing slash, the fragment, and any tracking
 * parameters, and lowercases the host. Used to decide whether a chapter the
 * user already downloaded is the same chapter the parser just returned.
 */
export function normalizeUrlForCompare(url: string): string {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        // Not a valid URL: fall back to a conservative string comparison.
        return url.trim().toLowerCase();
    }

    const params = new URLSearchParams(parsed.search);
    for (const key of [...params.keys()]) {
        if (/^(utm_|fbclid|gclid|ref|source|spm)/i.test(key)) params.delete(key);
    }

    const path = parsed.pathname.replace(/\/+$/, "");
    const query = params.toString();

    return `${parsed.host.toLowerCase()}${path}${query ? `?${query}` : ""}`;
}
