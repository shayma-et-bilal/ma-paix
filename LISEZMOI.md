# Qamary (page d'accueil)

`index.html` : elle tape d'abord le code, et la lune s'allume un peu plus à chaque chiffre. Ensuite elle touche la lune, et un film d'environ 30 secondes commence. Le son arrive avec les premiers mots.

1. La caméra plonge vers la lune et la nuit tombe.
2. Un « Je t'aime » s'allume tout seul, puis les 52 langues, puis 34 000 : c'est la lune elle-même qui est écrite.
3. La lune éclate, les mots tournent en galaxie, puis se rassemblent. Son sourire apparaît en premier.
4. Une pleine lune passe derrière elle, et « Qamary » s'écrit en or, lui aussi avec des « je t'aime ».

À la fin, chaque appui sur l'écran montre un des mots doux (liste `intro.mots` de `contenu.js`). Glisser le doigt fait tourner le portrait, pincer ou « Zoomer » permet de lire les mots.

## Changer quelque chose
Tout est dans le bloc `qamary`, au début de `contenu.js` : les phrases du film, la phrase de fin, le son.

## Code
Les réglages sont tout en haut de `contenu.js` : `code` (des chiffres seulement), la phrase, l'indice et le message d'erreur. `code: ""` enlève cet écran. Le code est demandé à chaque ouverture, aussi sur `portrait.html`.

Il cache la page, mais ce n'est pas une vraie protection : quelqu'un qui lit les fichiers du site ou du dépôt peut trouver le code, la photo et les textes.

## Son
`sons/qamary.mp3` : 5 secondes de silence, puis ton son. La première basse tombe sur le premier « Je t'aime », la batterie entre sur la vague de mots. Ton extrait dure 13 secondes, alors il reprend deux fois sur l'entrée de la batterie : pile à l'explosion, puis quand « Qamary » s'écrit en or. Il s'éteint doucement à la fin.

Le fichier part dès l'appui sur la lune, parce qu'un téléphone n'accepte de lancer un son qu'à ce moment-là. Pour mettre un autre son, garde ces 5 secondes de silence au début (réglage `son` dans `contenu.js`).

C'est un extrait de « Angel » (Massive Attack), une chanson protégée : si on te demande de l'enlever, mets `son: ""`.

Après une modification de `contenu.js`, `qamary.js`, `qamary.css` ou `verrou.js`, change le numéro `?v=4` dans `index.html` et `portrait.html` (`?v=5`, `?v=6`…). Sinon un téléphone qui a déjà ouvert la page peut garder l'ancienne version pendant 10 minutes.

## Fichiers
- `qamary.js`, `qamary.css` : le film (WebGL2, sans bibliothèque). Pour figer un instant : `index.html#t=21`, puis le code.
- `photos/qamary.jpg` et `photos/qamary-relief.jpg` : le portrait, sa silhouette et son relief, tirés de `photos/nous-1.jpg`.
- `photos/lune.jpg` : vraie carte de la Lune, contraste renforcé. Crédit : NASA's Scientific Visualization Studio, CGI Moon Kit, https://svs.gsfc.nasa.gov/4720
- `verrou.js`, `verrou.css` : l'écran de code, commun aux deux pages.
- `portrait.html`, `portrait.js`, `portrait.css` : version simple, affichée toute seule si le téléphone est trop ancien.
- Traductions vérifiées sur https://en.wiktionary.org/wiki/I_love_you

L'ancienne page (code, photos, lettre, demande en mariage) n'est plus sur le site : son adresse, `secret.html`, ramène à la lune. Ses autres fichiers sont toujours dans le dépôt. Pour la remettre : `git checkout 761ecb8 -- secret.html`. Tout ce qui suit la décrit.

# Cadeau surprise : la demande en mariage

Page pour téléphone, à ouvrir avec le QR code. Adresse : https://shayma-et-bilal.github.io/ma-paix/

## Déroulé
1. **Code secret** (premier écran, dès le scan) : cadenas botanique et clavier. Sans le bon code, rien d'autre n'est visible.
0. **Le jardin de nuit** (juste après le code) : une fleur pousse pour chacun des 25 mots doux, puis « ma paix » éclot au centre. Un toucher affiche tout ; « Continuer » mène aux photos. Le jardin reste ensuite en toile de fond.
2. **Photos** : vos photos façon polaroid, à faire glisser.
3. **Lettre** : une enveloppe à toucher, qui s'ouvre sur ta lettre.
4. **Cadeau en 3D** : une boîte à toucher plusieurs fois. À chaque appui, elle s'écrase et rebondit, le couvercle saute et une lumière filtre de l'intérieur. Au dernier appui, la boîte se tasse, le couvercle s'envole, une onde de choc part, un faisceau de lumière jaillit avec des étincelles et des cœurs.
5. **Bague en 3D** : la bague (or et diamant) sort de la boîte en tournant. La caméra la suit vers le haut pendant que la boîte quitte l'image. Un éclat traverse le diamant, puis « Veux-tu m'épouser ? » apparaît avec **Oui** et **Non**. À chaque « Non », le bouton saute ailleurs sur l'écran (jamais sur la question ni sur « Oui »), rapetisse et change de texte (« Tu es sûre ? », « Vraiment ? », « Réfléchis bien… », « Dernière chance ! »), pendant que « Oui » grossit et se met à pulser. Au 5e « Non », le bouton disparaît (réglable avec `essaisNon` dans `contenu.js`). Au « Oui », la bague fait deux tours et lance cœurs, étincelles et confettis. Le message « Tu as dit oui » s'affiche, puis laisse place au verset (Sourate An-Naba, 78:8) et à la signature « Shayma & Bilal ».

Sans WebGL (très vieux téléphone), la page affiche automatiquement la version 2D du cadeau.

## Scène 3D (pour modifier l'animation)
Le code source est dans `src/cadeau3d.js` (Three.js et GSAP). Après une modification, recompile depuis la racine du dépôt avec `npm install` puis `npm run build:cadeau`. Ça génère `dist/cadeau3d.js`.

Chaque action a son bruitage : touches, erreur, ouverture, papier, coups sur la boîte, magie, cloche de la bague, fanfare du oui. Les sons sont fabriqués par le navigateur, il n'y a aucun fichier audio. Le bouton 🔊 en haut à droite coupe le son.

## Remplir le contenu
Tout se règle dans `contenu.js` : le code, l'indice, les prénoms, les photos, la lettre, le nombre d'appuis sur le cadeau, la question, les boutons, le message après le oui et le WhatsApp (optionnel).

Les photos vont dans `photos/`, en .jpg, idéalement moins de 1 Mo chacune.

## QR code
- `qr/qr-coeur.png` : 1080×1080 px, pour imprimer ou envoyer.
- `qr/qr-coeur.svg` : version vectorielle.
- Pour changer l'adresse : `python outils/qr_coeur.py "https://nouvelle-adresse/"`.

## À savoir
- **Ce n'est pas une vraie protection.** Le code bloque l'écran, mais quelqu'un qui lit le code source de la page peut voir le contenu.
- **Le dépôt est public.** Les photos et le texte mis ici sont visibles sur GitHub.
- **Le son.** Sur iPhone en mode silencieux, les bruitages peuvent être coupés. La page demande à Safari de les jouer quand même, mais ça dépend de la version d'iOS. Pour être sûr, désactive le mode silencieux.

## Sources
- Verset : Sourate An-Naba (78), verset 8. Texte arabe (écriture uthmani) et traduction française de Muhammad Hamidullah récupérés sur l'API de quran.com (traduction n° 31). C'est la même source que le site d'invitation. Le texte s'affiche en police Amiri Quran.
