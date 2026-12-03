import { INTERESTS } from "@/lib/catalog";
import { InterestView } from "./view";

export function generateStaticParams() {
  return INTERESTS.map((i) => ({ slug: i.slug }));
}
export const dynamicParams = false;

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <InterestView slug={slug} />;
}
