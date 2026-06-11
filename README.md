# Allen & Heath SQ-6 — Simulateur de Formation

> Outil pédagogique interactif pour apprendre la console de mixage numérique SQ-6 et transposer ces connaissances sur toutes les autres tables numériques.

<div align="center">
  <img src="public/images/sq6-angle-gauche.jpg" alt="Allen & Heath SQ-6" width="48%" />
  <img src="public/images/sq6-angle-droit.jpg" alt="Allen & Heath SQ-6 — côté Mix Select" width="48%" />
</div>

---

## Objectif pédagogique

La console SQ-6 est une référence du marché des tables numériques milieu de gamme. Maîtriser sa logique — signal path, sends on faders, layers, mute groups, scenes — c'est maîtriser le **modèle universel** commun à toutes les consoles numériques (Yamaha TF/CL, Behringer X32/Wing, DiGiCo, SSL Live, etc.).

**Un simulateur web, zéro matériel requis.** Idéal pour :
- Former des opérateurs débutants avant la première prise en main
- Préparer une session live sur une console inconnue
- Apprendre le signal flow dans un environnement sans risque
- Réviser les modules : gain staging, EQ, dynamiques, routage, scènes

---

## Surface réelle

<div align="center">
  <img src="public/images/sq6-plan-surface.png" alt="Plan technique surface SQ-6" width="100%" />
  <p><em>Plan technique complet de la surface SQ-6 — tous les contrôles physiques</em></p>
</div>

### Zones principales

| Zone | Description |
|------|-------------|
| **Preamp** | Gain, PAD, 48V phantom, HPF — contrôlés par des potentiomètres dédiés |
| **Processing** | Gate (Threshold, Range, Attack, Release) + Compressor (Threshold, Ratio, Makeup) |
| **EQ** | 4 bandes paramétriques avec visualisation de courbe sur l'écran |
| **Touchscreen 7"** | Processing / Routing / Meters / FX / Scenes / Setup |
| **24 faders motorisés** | Channels 1–24 (Layer A), 25–48 (Layer B), AUX, GROUP, DCA |
| **LR + Mix master** | Faders dédiés toujours visibles, indépendants du layer |
| **Mix Select** | 13 boutons (LR + 12 mix) pour basculer en mode Sends on Faders |
| **Soft buttons** | 16 touches configurables (Mute Groups, DCA assign, scènes…) |
| **Layers A–F** | Accès aux 48 canaux + bus en 6 vues de 24 faders |

---

## Écran tactile 7"

<div align="center">
  <img src="public/images/sq6-touchscreen-fx.jpg" alt="Écran tactile SQ-6 — onglet FX" width="70%" />
  <p><em>L'écran affiche en temps réel le traitement du canal sélectionné (ici : onglet FX)</em></p>
</div>

L'écran 7" est le centre de contrôle du canal sélectionné (`Sel`). Il donne accès à :

- **Processing** — chaîne complète : Preamp → HPF → Gate → EQ → Compressor → Pan
- **Routing** — assignation aux 12 mix buses + LR, pré/post fader
- **Meters** — VU-mètre 48 canaux, headroom, GR dynamiques
- **FX** — 8 moteurs RackExtra : réverb, delay, chorus, flanger, modulation
- **Scenes** — sauvegarde / rappel de configurations complètes
- **Setup** — configuration globale, nommage des canaux, networking

---

## Modes du simulateur

### Mode Formation — `SQ6Formation`
Le mode principal. 8 modules progressifs avec validation automatique de chaque action.

| Module | Sujet |
|--------|-------|
| 1 | Découverte — Sel, Mute, PAFL, Layers |
| 2 | Préamp & gain staging (48V, PAD, gain 30–45 dB) |
| 3 | HPF & EQ (filtre coupe-bas, présence HM, corps LM) |
| 4 | Gate (threshold, temps d'attaque/relâche) |
| 5 | Compresseur (seuil, ratio 4:1–5:1, makeup gain) |
| 6 | Sends on Faders (retours IEM/wedge, pré vs post fader) |
| 7 | Groupes audio (CHŒUR → GRP 1 avec 3 canaux) |
| 8 | Mute Groups & Scenes (workflow concert) |

### Mode Émulateur Fidèle — `SQ6Emulator`
Surface réelle reproduite : 24+1 faders, 6 layers, Mix Select, Soft buttons, metering chromatique. Exploration libre sans guidage.

### Mode Simulateur Rapide — `SQ6Sim`
Version compacte 16 canaux. Idéal pour expliquer la logique générale sans la complexité des 48 canaux.

### Cours Théorique — `CoursPage`
Le signal flow universel expliqué en Markdown : bus types, gain staging, règles pré/post fader, lexique multi-marques, exercices d'abstraction.

---

## Transposition vers d'autres consoles

Le modèle appris sur la SQ-6 se transpose directement :

| Concept SQ-6 | Yamaha TF/CL | Behringer X32/Wing | DiGiCo SD |
|--------------|-------------|-------------------|-----------|
| Mix Select → Sends on Faders | Sends on Faders | Sends on Faders | Matrix send |
| Layers A–F | Layer A/B | Layer | Bank |
| Soft Buttons | User Defined Keys | User Assign | Macro |
| Scenes | Scene Memory | Scene | Snapshot |
| Mix Bus 1–12 | Mix 1–16 | Bus 1–16 | Output |
| DCA | DCA | DCA | VCA/DCA |

---

## Stack technique

```
React 18 + Vite + react-markdown
Zéro dépendance UI — SVG pur pour knobs, faders, meters
requestAnimationFrame 30 fps pour le metering simulé
```

## Lancer le projet

```bash
npm install
npm run dev
# → http://localhost:5173
```

## Structure

```
src/
├── components/
│   ├── SQ6Formation.jsx   # 48ch + 8 modules + validation auto (1 148 lignes)
│   ├── SQ6Emulator.jsx    # surface fidèle 24+1 faders (400+ lignes)
│   └── SQ6Sim.jsx         # 16ch compact (467 lignes)
├── content/
│   └── cours_console_universelle.md
└── App.jsx                # landing + navigation
public/
└── images/
    ├── sq6-angle-gauche.jpg
    ├── sq6-angle-droit.jpg
    ├── sq6-touchscreen-fx.jpg
    └── sq6-plan-surface.png
docs/
├── SQ_ReferenceGuide_V1.5.0_Fr.pdf   # guide opérateur complet (bible du simulateur)
├── SQ6_SpecSheet.pdf                  # fiche produit résumée
└── SQ6_TechnicalDatasheet.pdf         # spécifications techniques détaillées
```

---

## Documentation officielle

| Document | Description | Usage |
|----------|-------------|-------|
| [`SQ_ReferenceGuide_V1.5.0_Fr.pdf`](docs/SQ_ReferenceGuide_V1.5.0_Fr.pdf) | Guide opérateur complet en français | Référence de tous les modules de formation |
| [`SQ6_SpecSheet.pdf`](docs/SQ6_SpecSheet.pdf) | Fiche produit — résumé des specs | Vue d'ensemble rapide |
| [`SQ6_TechnicalDatasheet.pdf`](docs/SQ6_TechnicalDatasheet.pdf) | Datasheet technique | Specs audio, E/S, latence, DSP |

---

*Documentation officielle fournie par Allen & Heath. Simulateur à but pédagogique uniquement.*
