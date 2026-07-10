"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import HfAuthButton from "@/components/hf-auth-button";
import { useAuth } from "@/context/auth-context";
import { authHeaders } from "@/utils/auth";
import {
  CLEANK_DATASET_ORG,
  cleanKDatasetPath,
  filterCleanKDatasets,
  isCleanKDatasetId,
  normalizeCleanKDatasets,
  type CleanKDatasetSummary,
} from "@/lib/cleank-config";

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeInner />
    </Suspense>
  );
}

function HomeInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { oauth, isAuthAvailable } = useAuth();
  const [query, setQuery] = useState("");
  const [datasets, setDatasets] = useState<CleanKDatasetSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const embeddedPath = searchParams.get("path");
    if (embeddedPath) {
      const [pathname, queryString] = embeddedPath.split("?", 2);
      const segments = pathname.replace(/^\/+|\/+$/g, "").split("/");
      if (
        segments.length >= 2 &&
        isCleanKDatasetId(`${segments[0]}/${segments[1]}`)
      ) {
        router.push(
          `/${segments.join("/")}${queryString ? `?${queryString}` : ""}`,
        );
      }
      return;
    }

    const dataset = searchParams.get("dataset");
    if (!dataset || !isCleanKDatasetId(dataset)) return;
    const episode = searchParams.get("episode");
    const time = searchParams.get("t");
    let destination = `/${dataset}`;
    if (episode) destination += `/episode_${episode}`;
    if (time) destination += `?t=${encodeURIComponent(time)}`;
    router.push(destination);
  }, [searchParams, router]);

  useEffect(() => {
    if (!oauth) {
      setDatasets([]);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetch(
      `https://huggingface.co/api/datasets?author=${encodeURIComponent(CLEANK_DATASET_ORG)}&sort=lastModified&limit=500`,
      {
        cache: "no-store",
        headers: authHeaders(),
        signal: controller.signal,
      },
    )
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Hugging Face API returned ${response.status}`);
        }
        return response.json();
      })
      .then((payload) => setDatasets(normalizeCleanKDatasets(payload)))
      .catch((fetchError) => {
        if (
          fetchError instanceof DOMException &&
          fetchError.name === "AbortError"
        ) {
          return;
        }
        setDatasets([]);
        setError(
          "CleanK-07 datasets could not be loaded. Please sign in again.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [oauth]);

  const visibleDatasets = useMemo(
    () => filterCleanKDatasets(datasets, query),
    [datasets, query],
  );

  const openDataset = (id: string) => {
    const path = cleanKDatasetPath(id);
    if (path) router.push(path);
  };

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-10 md:px-8">
        <header className="flex flex-col gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">
              {CLEANK_DATASET_ORG}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
              LeRobot Dataset Visualizer
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-slate-400 md:text-base">
              Browse CleanK datasets and inspect synchronized numeric
              time-series, with or without recorded video.
            </p>
          </div>
          <HfAuthButton variant="ghost" />
        </header>

        {!oauth ? (
          <section className="flex flex-1 items-center justify-center py-16">
            <div className="panel-raised max-w-lg p-8 text-center">
              <h2 className="text-xl font-medium">Sign in to continue</h2>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                Use your Hugging Face account to access the private datasets
                that your CleanK-07 membership allows.
              </p>
              <div className="mt-6 flex justify-center">
                {isAuthAvailable ? (
                  <HfAuthButton variant="ghost" />
                ) : (
                  <p className="text-sm text-amber-300">
                    Hugging Face OAuth is not configured for this deployment.
                  </p>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="py-8">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-medium">Datasets</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {loading ? "Loading…" : `${visibleDatasets.length} available`}
                </p>
              </div>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter CleanK-07 datasets"
                className="w-full rounded-md border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-600 focus:border-cyan-400 sm:w-80"
              />
            </div>

            {error && (
              <div className="panel border-red-500/30 p-5 text-sm text-red-200">
                {error}
              </div>
            )}

            {!loading && !error && visibleDatasets.length === 0 && (
              <div className="panel p-8 text-center text-sm text-slate-400">
                {datasets.length === 0
                  ? "No accessible CleanK-07 datasets were found."
                  : "No datasets match this filter."}
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {visibleDatasets.map((dataset) => (
                <button
                  key={dataset.id}
                  type="button"
                  onClick={() => openDataset(dataset.id)}
                  className="panel group p-5 text-left transition-colors hover:border-cyan-400/50 hover:bg-white/[0.06]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-100 group-hover:text-cyan-200">
                        {dataset.id.slice(`${CLEANK_DATASET_ORG}/`.length)}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {dataset.lastModified
                          ? new Date(dataset.lastModified).toLocaleString()
                          : "Modified date unavailable"}
                      </p>
                    </div>
                    <span className="rounded-full border border-white/10 px-2 py-1 text-[10px] uppercase tracking-wide text-slate-500">
                      {dataset.private ? "Private" : "Public"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
