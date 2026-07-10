export const CLEANK_DATASET_ORG = "CleanK-07";

export type CleanKDatasetSummary = {
  id: string;
  private?: boolean;
  lastModified?: string;
  downloads?: number;
};

export function isCleanKDatasetId(value: string): boolean {
  const parts = value.split("/");
  return parts.length === 2 && parts[0] === CLEANK_DATASET_ORG && !!parts[1];
}

export function cleanKDatasetPath(value: string): string | null {
  const normalized = value.replace(/^\/+|\/+$/g, "");
  return isCleanKDatasetId(normalized) ? `/${normalized}` : null;
}

export function normalizeCleanKDatasets(
  payload: unknown,
): CleanKDatasetSummary[] {
  const rows = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === "object" &&
        Array.isArray((payload as { datasets?: unknown }).datasets)
      ? (payload as { datasets: unknown[] }).datasets
      : [];

  return rows
    .filter(
      (row): row is CleanKDatasetSummary =>
        !!row &&
        typeof row === "object" &&
        "id" in row &&
        typeof row.id === "string" &&
        isCleanKDatasetId(row.id),
    )
    .sort((a, b) => (b.lastModified ?? "").localeCompare(a.lastModified ?? ""));
}

export function filterCleanKDatasets(
  datasets: CleanKDatasetSummary[],
  query: string,
): CleanKDatasetSummary[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return datasets;
  return datasets.filter((dataset) =>
    dataset.id.toLowerCase().includes(needle),
  );
}
