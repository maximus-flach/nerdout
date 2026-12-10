# Quarto 3D

## Arquivos
- `src/lib/room3d.ts`: catálogo (`DEFS`), layout padrão, validação (`sanitize`), `surfaceAt`/`spotFor` (objetos de mesa), `ENVS` (estilos de ambiente).
- `src/components/r3d.ts`: primitivas com cache (`once`), materiais por superfície, `bake` (junta peças estáticas), `disposeTree` (libera só o que não é compartilhado).
- `src/components/r3dModels.ts`: modelos de todo o catálogo que não é lembrança. Novo.
- `src/components/r3dMem.ts`: lembranças temáticas (`m-*`).
- `src/components/roomScene.ts`: núcleo sem DOM (cena, luz, picking, arrasto, miniaturas, `inspect`).
- `src/components/Room3D.tsx`, `RoomThumb.tsx`: adaptadores do site (WebGL, OrbitControls, pausa fora da tela, miniaturas).
- `/quarto-lab/?galeria`: galeria de todos os modelos com checagem de geometria. `/quarto-lab/` abre o quarto só com dados locais; `?visita=apelido` simula visitante.

## Próximo passo: app mobile (não feito ainda)
O mobile ainda copia a versão antiga. Para sincronizar:
1. Incluir `src/components/r3dModels.ts` na lista de arquivos copiados, junto de `r3d.ts`, `r3dMem.ts`, `roomScene.ts` e `src/lib/room3d.ts`.
2. O rasterizador do mobile só entende `fillRect`, e todas as texturas novas usam só `fillRect`/`fillStyle`/`globalAlpha`. Confira se `globalAlpha` também é suportado. Se não for, trate como opacidade 1.
3. `createRoomScene(renderer, cb, { phone: true })`: sem mapa de sombra, com 2 luzes pontuais.
4. `RoomThumb.tsx` é só do site. No mobile, use `createThumbs` com um renderer próprio, ou mostre o `icon` da definição.

## Testes
`python e2e/room3d.py --screenshots <pasta>` com o site exportado servido em `--directory out`.
