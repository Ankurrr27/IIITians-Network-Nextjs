export type LegacySortOrder = "oldest" | "newest";

type LegacySortableEntry = {
  roleHistory?: Array<{ year?: string }>;
  generation?: string;
  graduationYear?: number;
  createdAt?: string | Date;
};

function getEarliestYear(entry: LegacySortableEntry): number | null {
  const years: number[] = [];

  for (const role of entry.roleHistory || []) {
    const match = role.year?.match(/\d{4}/);
    if (match) years.push(Number(match[0]));
  }

  const generationYear = entry.generation?.match(/\d{4}/);
  if (generationYear) years.push(Number(generationYear[0]));
  if (!years.length && entry.graduationYear) years.push(entry.graduationYear - 4);

  return years.length ? Math.min(...years) : null;
}

function compareOptionalNumbers(
  a: number | null | undefined,
  b: number | null | undefined,
  direction: number,
): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return direction * (a - b);
}

function getCreatedTimestamp(createdAt?: string | Date): number | null {
  if (!createdAt) return null;
  const timestamp = new Date(createdAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function sortLegacyEntries<T extends LegacySortableEntry>(
  entries: T[],
  order: LegacySortOrder = "oldest",
): T[] {
  const direction = order === "newest" ? -1 : 1;

  return [...entries].sort((a, b) => {
    const yearOrder = compareOptionalNumbers(getEarliestYear(a), getEarliestYear(b), direction);
    if (yearOrder) return yearOrder;

    const graduationOrder = compareOptionalNumbers(a.graduationYear, b.graduationYear, direction);
    if (graduationOrder) return graduationOrder;

    return compareOptionalNumbers(
      getCreatedTimestamp(a.createdAt),
      getCreatedTimestamp(b.createdAt),
      direction,
    );
  });
}
