"use client";
import Link from "next/link";
import { getInterest } from "@/lib/catalog";
import { shortTopic, type PracticeReward } from "@/lib/rewards";
import dynamic from "next/dynamic";

// three.js só carrega quando há celebração
const RoomThumb = dynamic(() => import("./RoomThumb").then((m) => m.RoomThumb), { ssr: false, loading: () => <span className="text-3xl">◆</span> });

/** celebração curta de marco de prática: a peça nova do quarto aparece girando, sem texto explicativo */
export function RewardBurst({ rewards, onClose }: { rewards: PracticeReward[]; onClose: () => void }) {
  const r = rewards[rewards.length - 1];
  const topic = shortTopic(getInterest(r.interest)?.name ?? r.interest);
  return (
    <section role="status" aria-label={`Nova peça para o quarto: ${r.name} em ${topic}`} data-testid="reward-burst"
      className="rw-burst relative flex items-center gap-4 overflow-hidden border-2 border-white bg-card p-4 shadow-[6px_6px_0_#8a02fc]">
      <span aria-hidden className="rw-rays" />
      <span className="rw-pop relative grid h-20 w-20 shrink-0 place-items-center border-2 border-white/60 bg-black/25">
        <RoomThumb t={"m-" + r.obj} c={r.color} icon="◆" size={72} />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="label block text-[10px] text-roxo-claro">Nova peça · {topic}</span>
        <span className="display block text-[28px] leading-none">{r.name}</span>
        {rewards.length > 1 && <span className="label text-[10px] text-white/70">+{rewards.length - 1}</span>}
      </span>
      <span className="relative flex flex-col gap-2">
        <Link href="/perfil/#quarto" className="brut-roxo inline-flex min-h-11 items-center px-3 font-semibold">Ver no quarto</Link>
        <button type="button" onClick={onClose} className="min-h-11 px-2 text-sm underline" aria-label="Fechar celebração">fechar</button>
      </span>
    </section>
  );
}
