import { describe, expect, test } from "bun:test";
import {
  cleanKDatasetPath,
  filterCleanKDatasets,
  isCleanKDatasetId,
  normalizeCleanKDatasets,
} from "@/lib/cleank-config";

describe("CleanK dataset scoping", () => {
  test("accepts only one-level CleanK-07 dataset ids", () => {
    expect(isCleanKDatasetId("CleanK-07/recording")).toBe(true);
    expect(isCleanKDatasetId("lerobot/recording")).toBe(false);
    expect(isCleanKDatasetId("CleanK-07/a/b")).toBe(false);
    expect(isCleanKDatasetId("CleanK-07/")).toBe(false);
  });

  test("normalizes safe dataset paths", () => {
    expect(cleanKDatasetPath("/CleanK-07/recording/")).toBe(
      "/CleanK-07/recording",
    );
    expect(cleanKDatasetPath("lerobot/recording")).toBeNull();
  });

  test("filters API rows to CleanK-07 and sorts newest first", () => {
    const result = normalizeCleanKDatasets([
      { id: "CleanK-07/older", lastModified: "2026-01-01T00:00:00Z" },
      { id: "other/hidden", lastModified: "2026-03-01T00:00:00Z" },
      { id: "CleanK-07/newer", lastModified: "2026-02-01T00:00:00Z" },
    ]);

    expect(result.map((dataset) => dataset.id)).toEqual([
      "CleanK-07/newer",
      "CleanK-07/older",
    ]);
  });

  test("supports wrapped API responses and case-insensitive search", () => {
    const datasets = normalizeCleanKDatasets({
      datasets: [
        { id: "CleanK-07/Free-Motion" },
        { id: "CleanK-07/toilet-rim" },
      ],
    });

    expect(filterCleanKDatasets(datasets, "free").map(({ id }) => id)).toEqual([
      "CleanK-07/Free-Motion",
    ]);
  });
});
