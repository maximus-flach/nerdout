import manifest from "@/data/editorial-media.json";

type Credit = { path: string; title: string; source: string; author: string; license: string; licenseUrl: string };
const assets: Record<string, Credit> = manifest.assets;
const interests: Partial<Record<string, string>> = manifest.interests;
const activities: Partial<Record<string, string>> = manifest.activities;
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

function imagePath(key: string | null | undefined) {
  return key && assets[key] ? `${base}/${assets[key].path}` : undefined;
}

export const interestMedia = (slug: string) => imagePath(interests[slug]);
export const activityEditorialMedia = (id: string) => {
  const key = activities[id];
  return key ? assets[key] : undefined;
};
export const missionMedia = imagePath(manifest.mission);
export const mediaCredits = Object.values(assets);

