# NerdOut (app)

**Stop scrolling. Start exploring.** Um PWA que ajuda você a descobrir hobbies e interesses novos, com Kits de Início montados a partir de conteúdos reais e verificados.

- Sem cadastro e sem servidor: o perfil fica no aparelho (localStorage) e pode ser exportado ou apagado em *Perfil*.
- Sem feed infinito, sem autoplay e sem notificações.
- Recomendações determinísticas e explicáveis ("Porque você curte X"). "Não me interessa" é uma regra rígida.
- Filtro por faixa de idade (11 a 30+): filmes sem classificação indicativa conhecida ficam ocultos para menores.
- **Temas abertos**: qualquer assunto vira um Kit de Início gerado na hora, no navegador, a partir de fontes abertas
  (Wikipedia PT, Wikidata, Open Library, Apple Podcasts, busca do YouTube). Nada é inventado; cache local de 7 dias.
- Identidade visual: só preto, branco e roxo `#8A02FC`. Tipografia Anton + Instrument Sans + JetBrains Mono, blocos com
  sombra dura, fita-letreiro inclinada e imagens em duotone roxo.

## Desenvolvimento
```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # gera out/ (export estático)
```

## Testes ponta a ponta
```bash
cd out && python -m http.server 4173   # em outro terminal
uv run --with playwright python e2e/test.py
```

## Dados
`src/data/catalog.json` é gerado pelos scripts de curadoria (fora deste repositório) a partir de Open Library, Wikidata/Wikipedia e YouTube.
Este produto usa dados da Open Library e do Wikidata (CC0). Não é endossado por esses serviços.

## Deploy
Todo push em `main` publica no GitHub Pages via `.github/workflows/deploy.yml`.
