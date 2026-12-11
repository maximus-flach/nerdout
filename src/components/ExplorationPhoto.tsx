import Image from "next/image";
import { interestMedia } from "@/lib/editorial-media";

export function ExplorationPhoto({ slugs }: { slugs: readonly string[] }) {
  return <div className="exploration-photo" aria-hidden="true">
    {slugs.map((slug, i) => {
      const src = interestMedia(slug);
      return src && <div key={slug} className="exploration-frame">
        <Image src={src} fill alt="" sizes={i === 0 ? "(min-width: 1024px) 400px, 65vw" : "160px"} loading="eager" />
      </div>;
    })}
    <svg viewBox="0 0 440 220" preserveAspectRatio="none" className="exploration-orbit">
      <path d="M35 180 Q110 35 224 118 T404 50" />
      <circle cx="35" cy="180" r="4" /><circle cx="224" cy="118" r="4" /><circle cx="404" cy="50" r="4" />
    </svg>
  </div>;
}
