import { ITEMS } from "@/lib/catalog";
import { ItemView } from "./view";

export function generateStaticParams() {
  return ITEMS.map((i) => ({ id: i.id }));
}
export const dynamicParams = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ItemView id={id} />;
}
