import { notFound, redirect } from "next/navigation";
import { isCleanKDatasetId } from "@/lib/cleank-config";

export default async function DatasetRootPage({
  params,
}: {
  params: Promise<{ org: string; dataset: string }>;
}) {
  const { org, dataset } = await params;
  if (!isCleanKDatasetId(`${org}/${dataset}`)) notFound();

  const episodeN =
    process.env.EPISODES?.split(/\s+/)
      .map((x) => parseInt(x.trim(), 10))
      .filter((x) => !isNaN(x))[0] ?? 0;

  redirect(`/${org}/${dataset}/episode_${episodeN}`);
}
