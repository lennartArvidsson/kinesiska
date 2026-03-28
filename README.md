# 汉语学习 — Kinesiska studieapp

Lokal flashcard-app för mandarin med stöd för ankarmorfem, glosor och meningar.

## Struktur

```
kinesiska/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
├── data/
│   ├── glosor.json      ← alla glosor med pinyin, tecken, källa
│   ├── morfem.json      ← ankarsymboler kopplade till morfem
│   └── meningar.json    ← meningar med ljud
└── ljud/
    ├── sol.mp3          ← glosljud, namngivna efter svenska ordet
    ├── vatten.mp3
    └── meningar/
        └── z2_m01.mp3   ← meningsljud
```

## Starta appen

Öppna terminalen i mappen `kinesiska/` och kör:

```bash
python3 -m http.server 8000
```

Öppna sedan webbläsaren på: **http://localhost:8000**

## Lägga till data

### Ny glosa
Lägg till ett objekt i `data/glosor.json`:
```json
{
  "id": 97,
  "svenska": "morgon",
  "pinyin": "zǎoshang",
  "pinyin_raw": "zao3shang",
  "kinesiska": "早上",
  "källa": "z11",
  "morfem_ref": "zao",
  "ljud": "morgon.mp3"
}
```
Kopiera sedan `morgon.mp3` till mappen `ljud/`.

### Ny ankarsymbol
Lägg till i `data/morfem.json`:
```json
{
  "id": "zao",
  "pinyin_raw": "zao",
  "symbol": "din symbol här",
  "symbol_beskrivning": "Hur symbolen ser ut och används",
  "initial": "z",
  "initial_plats": "Centrumpizzerian i Hedemora",
  "final": "ao",
  "final_objekt": "röd färg",
  "uppkomst": "Hur symbolen uppstod ur mötet mellan plats och objekt"
}
```

### Ny mening
Lägg till i `data/meningar.json`:
```json
{
  "id": 2,
  "svenska": "Jag bor i Sverige.",
  "kinesiska": "我住在瑞典。",
  "pinyin": "Wǒ zhù zài Ruìdiǎn.",
  "källa": "z5",
  "ljud": "z5_m01.mp3"
}
```
Kopiera sedan `z5_m01.mp3` till `ljud/meningar/`.

## Kapitelfilter

I asiden skriver du kapitelkoder för att filtrera:
- `z1` — bara kapitel 1
- `z1-z3` — kapitel 1 till 3
- `z1,z3,z5` — specifika kapitel
- (tomt) — alla kapitel

## Tangentbordsgenvägar

| Tangent | Åtgärd |
|---------|--------|
| → eller l | Nästa kort |
| ← eller h | Föregående kort |
| Mellanslag | Vänd kortet |
| p | Spela ljud |
