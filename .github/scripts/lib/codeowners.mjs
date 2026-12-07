// Minimal CODEOWNERS reader: GitHub's rules for the patterns this repo uses
// (anchored or floating paths, directory prefixes, `*`, `**`, `?`), where the
// last matching line wins and a line without owners means "no owners".
// A pattern whose last segment has a wildcard matches only paths at that depth
// (`docs/*` matches `docs/a.md`, not `docs/build/a.md`); a plain last segment
// also matches everything below it; `**/` matches zero or more folders.
const toRegex = (pattern) => {
    const anchored = pattern.startsWith('/') || pattern.slice(0, -1).includes('/');
    const lastSegment = pattern.replace(/\/$/, '').split('/').pop();
    const body = pattern
        .replace(/^\//, '')
        .split(/(\*\*\/|\*\*|\*|\?)/)
        .map((part) =>
            part === '**/'
                ? '(.*/)?'
                : part === '**'
                  ? '.*'
                  : part === '*'
                    ? '[^/]*'
                    : part === '?'
                      ? '[^/]'
                      : part.replace(/[.+^${}()|[\]\\]/g, '\\$&'),
        )
        .join('');
    const end = pattern.endsWith('/') ? '' : /[*?]/.test(lastSegment) ? '$' : '(/|$)';
    return new RegExp(`${anchored ? '^' : '(^|/)'}${body}${end}`);
};

/** Parses CODEOWNERS text into `[regex, owners]` rules, in file order. */
export const parseCodeowners = (text) =>
    text
        .split('\n')
        .map((line) => line.replace(/(^|\s)#.*$/, '').trim())
        .filter(Boolean)
        .map((line) => {
            const [pattern, ...owners] = line.split(/\s+/);
            return [toRegex(pattern), owners];
        });

/** Owners (`@user` or `@org/team`) of a repo-relative file path. */
export const ownersOf = (rules, path) => {
    let owners = [];
    for (const [regex, lineOwners] of rules) {
        if (regex.test(path)) {
            owners = lineOwners;
        }
    }
    return owners;
};
