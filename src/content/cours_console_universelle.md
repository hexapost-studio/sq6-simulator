# Maîtriser n'importe quelle console de mixage
## Le modèle mental universel — cours d'abstraction

*Support de formation complémentaire à l'émulateur SQ-6. Objectif : être opérationnel sur une console inconnue (Allen & Heath, Behringer/Midas, Yamaha, Soundcraft, DiGiCo…) en moins de quinze minutes, parce qu'on en comprend le modèle plutôt que les boutons.*

---

## 1. Le principe fondateur : toutes les consoles font la même chose

Une console de mixage, quelle que soit sa marque, son prix ou son époque, n'a qu'un seul travail : **prendre plusieurs signaux, les traiter individuellement, les additionner dans des bus, traiter ces sommes, et les envoyer vers des sorties.** Tout le reste — écrans tactiles, faders motorisés, couleurs, applications tablette — n'est que de l'ergonomie posée par-dessus ce modèle.

C'est la clé de l'abstraction : quand vous arrivez devant une console inconnue, vous ne cherchez pas « où est le bouton », vous cherchez **« où ce constructeur a-t-il rangé telle fonction du modèle universel »**. La fonction existe forcément, car le modèle est le même partout.

```
   LE MODÈLE UNIVERSEL (vaut pour 100 % des consoles)

   SOURCE → ÉTAGE D'ENTRÉE → TRAITEMENT → FADER/PAN → ROUTAGE → BUS → TRAITEMENT DE BUS → SORTIE
   (micro)   (gain, 48V)    (HPF,EQ,dyn)              (vers quels bus ?)  (somme)  (EQ, comp)    (ampli/HP)
```

Une console analogique d'entrée de gamme et une console de tournée à 80 000 € parcourent exactement ce schéma. La différence : sur l'analogique, chaque fonction a son bouton physique visible ; sur la numérique, les fonctions sont *multiplexées* derrière une sélection (touche **Sel**, écran, couches de faders). Apprendre une console numérique, c'est donc surtout apprendre **comment elle vous montre une chose à la fois**.

---

## 2. Le trajet du signal — la compétence numéro un

Si vous ne deviez retenir qu'une chose de ce cours : un technicien qui connaît le trajet du signal (*signal flow*) peut dépanner et mixer sur n'importe quoi ; un technicien qui connaît des boutons est perdu dès qu'on change de marque.

### 2.1 Le canal d'entrée type

Dans l'ordre, sur la quasi-totalité des consoles :

```
 ENTRÉE ──► PRÉAMPLI ──► FILTRE ──► GATE ──► INSERT ──► EQ ──► COMPRESSEUR ──► FADER ──► PAN ──► BUS
            gain, pad,    passe-                                                │
            48V, polarité  haut                                                 ├──► départs AUX (pré ou post)
                                                                                └──► sortie directe
```

Cet ordre n'est pas décoratif, il a une logique physique. On règle d'abord le **niveau** (préampli), on enlève ensuite ce qui est inutile (**HPF**, **gate**), on corrige le timbre (**EQ**), on contrôle la dynamique (**compresseur**), et seulement alors on dose dans le mix (**fader**) et on place dans l'espace (**pan**). Certaines consoles permettent de réordonner ces blocs, mais l'ordre ci-dessus est le défaut universel — et c'est exactement celui de l'écran Processing du SQ-6, de haut en bas.

### 2.2 Pré-fader / post-fader : la distinction qui explique tout

Chaque départ d'un canal vers un bus auxiliaire prélève le signal **avant** ou **après** le fader du canal. Cette simple option fonde deux usages opposés.

Un départ **pré-fader** ignore le fader : si vous baissez le canal en façade, le retour du musicien ne bouge pas. C'est pourquoi **les retours de scène (monitors, in-ears) se font toujours en pré-fader** — le musicien garde son mixage quoi que fasse la façade.

Un départ **post-fader** suit le fader : si vous baissez la voix, sa réverbération baisse avec elle, proportionnellement. C'est pourquoi **les départs d'effets se font toujours en post-fader** — l'effet reste « accroché » au son.

Retenez la règle mnémotechnique : **retours = pré, effets = post.** Elle est valable sur toutes les consoles du marché et c'est l'une des premières choses à vérifier sur une configuration inconnue.

### 2.3 Les unités et les niveaux de référence

Toutes les consoles parlent en décibels, mais avec trois échelles qu'il faut savoir relier. Le **dBu** mesure une tension analogique (référence professionnelle : +4 dBu = niveau nominal de ligne). Le **dBFS** mesure un niveau numérique par rapport au plafond absolu (0 dBFS = saturation numérique, intouchable). L'affichage « 0 » d'un vumètre de console correspond au niveau nominal interne — sur la famille SQ par exemple, 0 au vumètre équivaut à −18 dBFS, ce qui laisse 18 dB de réserve (*headroom*) avant l'écrêtage. Cette logique « 0 du vumètre ≈ −18/−20 dBFS » se retrouve sur la plupart des consoles numériques : viser le 0, c'est viser la zone saine partout.

---

## 3. L'étage d'entrée : le gain staging universel

Le réglage du gain est la fondation de tout le mixage, et sa méthode est rigoureusement transférable d'une console à l'autre.

La procédure universelle tient en quatre gestes. Mettez d'abord le fader du canal à l'**unité** (la marque « 0 » ou « U » du fader — c'est le point où le fader n'ajoute ni n'enlève rien). Écoutez ensuite le canal seul via le **solo/PFL** (voir §6) pour lire son niveau d'entrée sur le vumètre. Montez alors le **gain** pendant que la source joue à son niveau réel, jusqu'à ce que les crêtes flirtent avec le 0 du vumètre, en restant vert/jaune, jamais rouge. Enfin, si la source est trop forte même à gain minimal (batterie très frappée, sortie ligne), enclenchez le **pad** (atténuateur d'entrée, généralement −20 dB).

Trois commandes accompagnent toujours le gain, sous des noms quasi identiques partout. L'**alimentation fantôme 48V** alimente les micros statiques et les boîtiers de direct actifs ; on ne l'active jamais sur un micro à ruban ancien ni sur une sortie ligne d'appareil, et toujours système coupé ou canal muté (la SQ coupe d'ailleurs automatiquement le canal pendant la commutation — la plupart des consoles modernes font de même). La **polarité** (notée Ø, souvent appelée à tort « phase ») inverse le signal : indispensable quand deux micros captent la même source (caisse claire dessus/dessous, par exemple). Le **trim** numérique, distinct du gain analogique, ajuste finement un signal déjà numérisé.

L'abstraction à retenir : *gain = niveau d'entrée dans la machine ; fader = niveau dans le mix.* On ne mixe jamais avec les gains, et on ne rattrape jamais un gain raté avec le fader.

---

## 4. Le traitement : quatre outils, toujours les mêmes

Quelle que soit la console, le traitement d'un canal se compose des quatre mêmes familles. Les paramètres portent les mêmes noms partout, parce qu'ils décrivent la physique du traitement, pas la marque.

### 4.1 Le filtre passe-haut (HPF / Low Cut)

Il supprime tout ce qui se trouve sous sa fréquence de coupure : ronflements, bruits de pas, vent, infra inutile. Réglage type : 80–120 Hz sur une voix, 100 Hz et plus sur les instruments aigus, désactivé (ou très bas) sur kick et basse. C'est le traitement au meilleur rapport bénéfice/risque qui existe : commencez toujours par lui.

### 4.2 L'égaliseur

L'EQ **paramétrique** (celui des canaux) se définit par trois paramètres par bande : la **fréquence** (où l'on agit), le **gain** (combien on ajoute ou retire, typiquement ±15 dB) et la **largeur Q** (sur quelle étendue — Q élevé = chirurgical, Q faible = musical). Les bandes extrêmes peuvent souvent passer en mode **plateau** (*shelf*), qui agit sur tout ce qui dépasse la fréquence au lieu d'une cloche. L'EQ **graphique** (celui des sorties) fige les fréquences sur 28 à 31 curseurs : on s'en sert pour corriger une salle ou faire la chasse aux larsens, pas pour sculpter un timbre. Principe de mixage transférable : **couper ce qui gêne avant de monter ce qui manque** — une coupe sonne presque toujours plus naturelle qu'une bosse.

### 4.3 La dynamique

Le **gate** (porte de bruit) coupe le canal sous un seuil : on l'utilise pour fermer les micros de toms entre les coups ou museler une repisse. Le **compresseur** réduit l'écart entre passages forts et faibles. Ses cinq paramètres sont strictement universels : **seuil** (à partir d'où l'on compresse), **ratio** (avec quelle force — 3:1 doux, 10:1 et plus = limiteur), **attaque** (vitesse d'entrée en action — lente pour laisser passer les transitoires d'une batterie, rapide pour contenir une voix), **release** (vitesse de relâchement) et **make-up gain** (rattrapage du niveau perdu). Apprenez à lire le **GR-mètre** (gain reduction) : quelques dB qui dansent sur les passages forts = compression saine ; une aiguille collée = vous écrasez le son.

### 4.4 Les effets temporels (reverb, delay)

Eux ne s'insèrent pas dans le canal : ils vivent en **send/return** (départ/retour). Le principe, identique partout : un bus auxiliaire post-fader collecte un peu de chaque canal, l'envoie au moteur d'effet, et le signal traité revient sur un canal de retour qu'on mélange au mix. Avantage : un seul moteur sert vingt canaux, et on dose l'effet par canal avec son départ. La SQ matérialise cela avec ses 8 moteurs RackExtra et leurs retours dédiés, mais une Yamaha, une X32 ou une console analogique avec un multieffet externe suivent exactement la même architecture.

---

## 5. Le routage : l'architecture des bus

C'est ici que les vocabulaires divergent le plus entre constructeurs, et c'est donc ici que l'abstraction rapporte le plus. Il n'existe que **cinq types de bus**, sous des noms variables.

| Concept universel | Rôle | Allen & Heath SQ | Behringer X32 / Midas | Yamaha CL/QL/TF | Soundcraft |
|---|---|---|---|---|---|
| **Mix principal** | la façade | LR (Main) | Main LR (+M/C) | Stereo / Main | MAIN / MIX |
| **Auxiliaire** | retours (pré) et effets (post) | Mix 1–12 (mode Aux) | MixBus (mode Aux) | Mix (Vari, pré/post) | Aux |
| **Groupe** | sommer des canaux derrière un fader + traitement commun | Mix 1–12 (mode Group) | MixBus (mode Group/Sub) | Mix (mode Fixed) ou Group | Group |
| **DCA / VCA** | télécommander plusieurs faders **sans sommer d'audio** | DCA 1–8 | DCA 1–8 | DCA | VCA |
| **Matrice** | re-mélanger des **bus** vers des sorties annexes (lobby, enregistrement, délais) | Matrix 1–3 | Matrix 1–6 | Matrix | Matrix |

Deux distinctions méritent d'être bien comprises, car elles piègent les débutants sur toutes les marques.

**Groupe contre DCA.** Un groupe *transporte de l'audio* : les canaux y sont sommés, et l'on peut compresser ou égaliser cette somme (compresser le groupe batterie est un classique). Un DCA ne transporte *rien* : c'est une télécommande qui pilote les faders de ses membres — aucun traitement possible, mais aucun risque de double routage non plus. Sur votre SQ-6, les mix 9–12 étiquetés GROUPE sont de vrais groupes audio ; les huit DCA sont ailleurs, sur une couche de faders.

**Aux contre groupe.** Sur un aux, chaque canal a un **niveau de départ dosable** (c'est un mixage indépendant — d'où les retours). Sur un groupe, l'affectation est binaire : le canal y est ou n'y est pas, à son niveau post-fader. Votre console illustre les deux : Mix 1–4 RETOUR se dosent au fader (sends on faders), Mix 9 CHŒUR s'assigne en On/Off.

Enfin, les **mute groups** (couper plusieurs canaux d'une touche) et les **scènes** (photographier l'état complet de la console pour le rappeler) existent sur toutes les numériques, sous les noms scene, snapshot ou cue selon la marque.

---

## 6. Monitoring : écouter avant le public

Le bus d'écoute au casque s'appelle **PFL/AFL** chez Allen & Heath et Soundcraft (le terme **PAFL** de la SQ contracte les deux), **Solo** chez Behringer/Midas et DiGiCo, **Cue** chez Yamaha. C'est le même outil : router momentanément un canal vers le casque et le vumètre, sans rien changer pour le public.

La nuance pré/après-fader s'y retrouve : **PFL** (pre-fade listen) écoute le canal *avant* son fader — parfait pour vérifier un gain ou diagnostiquer un canal coupé ; **AFL** (after-fade listen) écoute *après* fader et pan, tel que le canal contribue réellement au mix. Réflexe transférable : si le casque ne donne rien sur un canal qui devrait jouer, vérifiez d'abord si vous êtes en PFL ou AFL — la moitié des « pannes » de débutant sont là.

Le **talkback** complète le dispositif : un micro de régie routable vers les retours pour parler aux musiciens. Sur toute console, cherchez où il s'assigne (vers quels mix) avant la balance, pas pendant.

---

## 7. La méthode « console inconnue en dix minutes »

Voici la checklist transférable, à dérouler dans cet ordre devant n'importe quelle machine. Elle suit le trajet du signal, donc elle ne dépend d'aucune marque.

1. **Le patch** — comment les prises physiques (XLR, boîtier de scène) arrivent-elles sur les canaux ? Cherchez un écran I/O, Patch ou Routing In. Sur une analogique la question ne se pose pas ; sur une numérique, *ne supposez jamais* que la prise 1 alimente le canal 1.
2. **La sélection** — quelle touche désigne le canal que je traite (Sel, Select, encadré lumineux) ? Tout l'écran et les encodeurs suivent cette sélection : c'est la grammaire de base des numériques.
3. **Le gain et le 48V** — où sont-ils (encodeur dédié, écran préampli) ? Faites le gain staging du §3 sur un canal test.
4. **Le trajet** — où la console range-t-elle HPF, EQ, gate, compresseur ? (Un écran « Processing » ou des touches par bloc.) Vérifiez l'ordre des traitements.
5. **Les couches** — comment passe-t-on des canaux 1–24 aux suivants, aux retours d'effets, aux masters de bus (touches Layers, banques) ?
6. **Les envois aux mix** — comment règle-t-on un retour ? Cherchez le mode *sends on faders* (touche Mix Select sur SQ, touche du bus sur X32, Sends on Fader chez Yamaha). Vérifiez pré/post.
7. **Le solo** — PFL ou AFL ? Où se règle le niveau casque ? Y a-t-il une touche Solo Clear ?
8. **Les filets de sécurité** — mute groups armés ? scène qui s'auto-rappelle ? limiteur sur les sorties ? Repérez-les *avant* d'envoyer du son.
9. **Une scène de sauvegarde** — mémorisez l'état de départ avant de toucher quoi que ce soit. Sur toutes les marques, c'est l'assurance-vie du remplaçant.
10. **Un canal témoin** — passez un micro ou une musique, suivez-le du gain jusqu'aux enceintes en vérifiant chaque vumètre du trajet. Si le son passe, vous connaissez la console.

Chronométrez-vous sur l'émulateur SQ-6 : la même liste, déroulée ensuite sur une X32 ou une Yamaha TF, vous semblera familière — seuls les emplacements changent.

---

## 8. Lexique de survie multi-marques

| Vous cherchez… | A&H | Behringer/Midas | Yamaha | Autres équivalents |
|---|---|---|---|---|
| Écoute casque | PAFL | Solo | Cue | Listen (DiGiCo) |
| Envois sur faders | Mix Select | Sends on Fader | Sends on Fader | Faders Follow |
| Mémoire de console | Scene | Scene / Snapshot | Scene | Snapshot, Cue |
| Télécommande de faders | DCA | DCA | DCA | VCA |
| Bus de retours/effets | Mix (Aux) | MixBus | Mix | Aux |
| Atténuateur d'entrée | Pad | Pad | Pad (ou −26 dB) | Atten |
| Couches de faders | Layers A–F | Layers / Banks | Bank / Custom Fader | Fader pages |
| Égaliseur de sortie | GEQ | GEQ | GEQ | Graphic EQ |
| Inversion de polarité | Pol / Ø | Ø / Phase | Ø | Polarity |

---

## 9. Exercices d'abstraction (à faire sur l'émulateur, puis à refaire ailleurs)

**Exercice A — Raconter le trajet.** Sans toucher la console, décrivez à voix haute le chemin complet du micro « Vx Lead » jusqu'aux enceintes de façade *et* jusqu'au retour CHAIRE, en nommant chaque étage traversé et en précisant les points pré/post-fader. Si vous savez le raconter, vous savez le dépanner.

**Exercice B — Le canal muet.** Un canal n'arrive pas en façade. Listez, dans l'ordre du trajet, les huit causes possibles (source/patch, gain, 48V manquant, gate fermé, mute local, mute group/DCA, fader, non-assignation au LR, master). Cette liste de diagnostic est valable sur toute console du marché.

**Exercice C — Traduire.** Prenez les modules 2 à 6 du mode Formation de l'émulateur et réécrivez chaque consigne en vocabulaire Behringer X32 puis Yamaha TF (à l'aide du lexique §8). C'est l'exercice d'abstraction par excellence : même geste, autres mots.

**Exercice D — Les dix minutes.** Déroulez la checklist du §7 sur l'émulateur en moins de dix minutes, sans indices. Puis, à la première occasion, déroulez-la sur une console physique différente de la SQ. L'objectif du cours est atteint le jour où cette deuxième passe vous paraît *ennuyeuse*.

---

## 10. Glossaire express

**Bus** : point de sommation où plusieurs canaux se mélangent. **Canal** : tranche de traitement d'une source. **Clip** : saturation (niveau au-delà du maximum). **dBFS** : décibels sous le plafond numérique. **Gain staging** : art de régler les niveaux à chaque étage pour rester loin du bruit et de la saturation. **Headroom** : réserve entre niveau nominal et saturation. **Insert** : point de coupure du canal pour intercaler un traitement externe. **Larsen** : accrochage micro→enceinte→micro. **Patch** : affectation des entrées/sorties physiques aux canaux. **Repisse (bleed)** : son capté par un micro qui ne lui est pas destiné. **Sommation** : addition électrique ou numérique des signaux. **Unité (unity)** : position de fader sans gain ni atténuation.

---

*Pour aller plus loin : le Guide de référence SQ V1.5.0 FR (fourni avec votre console) détaille l'implémentation Allen & Heath de chacun de ces concepts — les références § citées dans le mode Formation de l'émulateur y renvoient directement.*
