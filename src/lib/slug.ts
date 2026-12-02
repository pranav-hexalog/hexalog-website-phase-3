export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Case-insensitive match of every whitespace-separated word in `query`. */
export function matchesQuery(query: string, ...haystacks: (string | undefined)[]): boolean {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = haystacks.filter(Boolean).join(" ").toLowerCase();
  return words.every((word) => text.includes(word));
}
