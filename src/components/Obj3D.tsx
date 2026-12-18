/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import type { Objeto } from "@/lib/objetos";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const objSrc = (name: Objeto) => `${base}/art/objetos3d/${name}.webp`;

/** objeto 3D do NerdOut (ícone padrão do app). Decorativo por padrão: o texto ao lado dá o significado. */
export function Obj3D({ name, size = 40, className = "", style, label }: { name: Objeto; size?: number; className?: string; style?: CSSProperties; label?: string }) {
  return <img src={objSrc(name)} width={size} height={size} alt={label ?? ""} aria-hidden={label ? undefined : true} loading="lazy" decoding="async" draggable={false}
    className={`obj3d inline-block shrink-0 select-none ${className}`} style={{ width: size, height: size, ...style }} />;
}
