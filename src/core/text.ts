export function normalizeWord(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("en-US")
    .replace(/\s+/g, " ");
}

export function normalizeSearch(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase()
    .trim();
}

export function cleanInlineText(
  value: unknown,
  maximumLength = 20_000
): string {
  if (typeof value !== "string") return "";
  return value.replaceAll("\u0000", "").trim().slice(0, maximumLength);
}

export function stableId(
  prefix: string,
  value: string
): string {
  const normalized = normalizeWord(value);
  let slug = "";
  for (const character of Array.from(normalized)) {
    if (/^[a-z0-9._-]$/.test(character)) {
      slug += character;
    } else {
      slug += `u${character.codePointAt(0)?.toString(16)}-`;
    }
  }
  return `${prefix}:${slug}`;
}

export function safeSlug(value: string): string {
  return value
    .normalize("NFKD")
    .toLocaleLowerCase("en-US")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
