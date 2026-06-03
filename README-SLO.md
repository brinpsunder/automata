# Celični avtomati

Vaja iz predmeta *Inteligentni sistemi*. Aplikacija je narejena v Svelte 5 +
TypeScript + Vite in vse celice riše prek HTML Canvas 2D.

Za podrobno tehnično razlago kode glej [code_explanation.md](../code_explanation.md)
(v starševski mapi `automata_new/`).

## Trije načini

1. **1D celični avtomat (Wolfram)** — uporabnik vnese pravilo v desetiški obliki
   (0–255), aplikacija prikaže binarno obliko pravila in računa stanje vrstice za
   vrstico od ene začetne celice.
2. **2D Igra življenja (Conway, B3/S23)** — klasična igra življenja na kvadratni
   mreži 96 × 96; podpira ročno risanje, naključno polnjenje in nastavljivo
   hitrost.
3. **Simulacija elementov v jami** — najprej se s pravilom `B678/S2345678` (15
   generacij, s trdnim robom) generira jama, nato lahko uporabnik vanjo postavlja
   elemente: pesek, les, vodo, ogenj in *balon* (bonus, leti navzgor in poči ob
   trku). Voda ima realno vrednost (lahko presega 100 %) in se riše v šestih
   modrih odtenkih glede na napolnjenost.

## Zaganjanje

### Z Makefile (priporočeno)

```bash
make install   # nameščanje odvisnosti (npm install)
make dev       # razvojni strežnik na http://localhost:5173 (alias: make run)
make build     # produkcijska gradnja v dist/
make preview   # predogled zgrajene aplikacije
make check     # tipsko preverjanje (svelte-check + tsc)
make serve     # postreže dist/ z npx http-server
make clean     # počisti node_modules, package-lock.json in dist/
```

### Neposredno z npm

```bash
npm install
npm run dev       # razvojni strežnik na http://localhost:5173
npm run check     # tipsko preverjanje (svelte-check + tsc)
npm run build     # produkcijska gradnja v dist/
npm run preview   # zagon zgrajene aplikacije
```

## Struktura

```
src/
├── App.svelte                 — preklop med menijem in načini
├── main.ts                    — vstopna točka
├── app.css                    — globalni slogi
├── types.ts                   — Mode, ElementKind, barve, konstante
└── lib/
    ├── components/
    │   ├── Menu.svelte        — gumbi za izbiro načina
    │   └── CanvasGrid.svelte  — splošna risalna komponenta (Canvas 2D)
    ├── ca/
    │   ├── oneDimensionalAutomaton.ts   — Wolframovo pravilo
    │   └── twoDimensionalAutomaton.ts   — B/S pravilo (uporabljeno za Life in jamo)
    ├── modes/
    │   ├── OneD.svelte
    │   ├── GameOfLife.svelte
    │   └── ElementSim.svelte
    └── elements/
        ├── caveGen.ts         — generator jame
        └── grid.ts            — fizika elementov (pesek, voda, ogenj, dim, les, balon)
```

## Pravila elementov

- **Pesek** — pada navzdol; če je pod njim druga celica, poskusi diagonalno
  levo ali desno; pod vodo se potopi (zamenja celici).
- **Les** — pada navzdol; na vodi (≥ 30) plava; v sosedstvu ognja se vžge.
- **Ogenj** — premika se naključno navzdol; če zadene les → les se vžge in ogenj
  postane temen dim, sicer ob zaustavitvi postane svetel dim.
- **Dim (svetel in temen)** — ima omejen čas življenja in se širi navzgor (ali
  diagonalno), v skrajni sili levo/desno.
- **Voda** — realno število množine, raztaplja se navzdol → diagonalno navzdol
  → vodoravno; presežek nad 100 % se prelije navzgor (omogoča plavanje lesa).
- **Balon** *(bonus)* — leti naključno navzgor; ob trku z drugim elementom poči.
- **Stena** — stalna; postavljena ob robu in pri generaciji jame.

## Reference

- Wolframov katalog 1D pravil:
  <https://mathworld.wolfram.com/ElementaryCellularAutomaton.html>
- Game of Life: <https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life>
- Generacija jam s celičnimi avtomati:
  <https://www.jeremykun.com/2012/07/29/the-cellular-automaton-method-for-cave-generation/>
