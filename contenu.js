/*
  ============================================================
  TON CONTENU : c'est le seul fichier à modifier.
  ============================================================
  - Garde les guillemets "..." autour des textes.
  - Une virgule sépare chaque élément d'une liste.
  - Photos : mets tes fichiers dans le dossier photos/ puis écris leur nom ici.
*/
window.CADEAU = {
  // ----- Le code à taper pour entrer -----
  code: "1704",                                          // des chiffres seulement. "" = pas de code
  codePhrase: "Quatre chiffres pour décrocher la lune.",
  indice: "Indice : ta date",                            // "" pour ne rien afficher
  codeFaux: "Pas tout à fait… essaie encore.",

  // ----- La page d'accueil (index.html) : la lune qui devient son visage -----
  qamary: {
    nom: "Qamary",
    arabe: "قمري",
    sens: "ma lune",
    invite: "Monte le son, puis touche la lune.",
    // Les phrases du film, dans l'ordre. Un / passe à la ligne.
    phrases: [
      "On promet toujours la lune / à celle qu’on aime.",
      "Moi, je te l’ai écrite.",
      "Mais elle n’a pas ton sourire.",
      "Alors même la lune / est passée derrière toi."
    ],
    chute: "C’est toi, ma lune.",
    aide: "Touche l’écran, il me reste des mots pour toi.",   // chaque appui montre un des mots doux de « intro » plus bas
    reste: "Il m’en reste {n}.",                              // le décompte sous chaque mot doux
    encore: "Touche encore une fois.",                        // sous le tout dernier
    apresLesMots: "Et je n’ai pas fini.",                     // quand elle les a tous vus
    description: "Portrait de Shayma qui sourit devant la pleine lune, dessiné avec 34 000 « je t’aime » en 52 langues",
    // Le son. Il part dès qu'elle touche la lune, mais commence par 5 secondes de silence :
    // la première basse tombe pile sur le premier « Je t'aime ». "" = pas de son.
    son: "sons/qamary.mp3"
  },

  // ----- Les langues, et la page de secours (portrait.html) pour les très vieux téléphones -----
  portrait: {
    photo: "photos/portrait.jpg",       // portrait détouré sur fond noir, format 6:7
    description: "Portrait de Shayma qui sourit, dessiné avec 34 000 « je t'aime »",
    depart: [0.44, 0.615],              // où l'écriture commence (0 à 1, gauche-droite puis haut-bas) : son sourire
    titre: "J’ai écrit « je t’aime »",
    chute: "…jusqu’à ce que la lettre devienne toi",
    signature: "Bilal",
    invite: "Monte le son, j’ai quelque chose à te dire",
    // Un homme qui parle à une femme. Vérifié sur en.wiktionary.org/wiki/I_love_you
    langues: [
      "Je t’aime", "كنبغيك", "أحبكِ", "Hamlaγkem", "I love you", "Te amo", "Ti amo", "Eu te amo", "Te iubesc",
      "T’estimo", "Ich liebe dich", "Ik hou van jou", "Jag älskar dig", "Jeg elsker dig", "Jeg elsker deg",
      "Ég elska þig", "Minä rakastan sinua", "Ma armastan sind", "Szeretlek", "Seni seviyorum",
      "Səni sevirəm", "Я тебя люблю", "Я тебе кохаю", "Обичам те", "Volim te", "Те сакам", "Kocham cię",
      "Miluji tě", "Ľúbim ťa", "Aš tave myliu", "Σ’ αγαπώ", "Të dua", "მიყვარხარ", "ես քեզ սիրում եմ",
      "دوستت دارم", "मैं तुमसे प्यार करता हूँ", "আমি তোমাকে ভালোবাসি", "我愛你", "愛してる", "사랑해", "ผมรักคุณ",
      "Anh yêu em", "Aku cinta kamu", "Mahal kita", "Ninakupenda", "Ngiyakuthanda", "Ek het jou lief",
      "Mi amas vin", "Maite zaitut", "Rydw i’n dy garu di", "Tá grá agam duit", "Da garan"
    ]
  },

  // ----- L'ancienne page : code, photos, lettre, demande. Elle n'est plus sur le site. -----
  // Garde quand même les mots doux de « intro » : la page d'accueil les montre à la fin.

  // 0. Le premier écran, dès qu'elle scanne le QR code : les mots forment un cœur
  intro: {
    centre: "ma paix",
    mots: [
      "mon monde",
      "celle qui touche mon âme",
      "celle qui apaise mon âme",
      "ma princesse",
      "Qamary",
      "celle que mon âme aime",
      "celle qui fait battre mon cœur",
      "tes yeux sont mes bijoux dans cette dunya",
      "tu es ma lune et tes yeux des étoiles",
      "tu es mon soleil",
      "mon amour",
      "mon puzzle",
      "ma chérie",
      "ma SHIMA",
      "mon bébé",
      "la plus belle du monde",
      "la plus intelligente",
      "la plus gentille",
      "la plus cultivée",
      "la plus sincère",
      "la plus juste",
      "la plus marrante",
      "la plus folle",
      "la plus douce",
      "la plus marocaine"
    ],
    bouton: "Continuer"
  },

  // À qui est destiné le cadeau, et de qui il vient
  pour: "Mon amour",
  de: "Ton héros",

  // 2. Les photos (exemples à remplacer)
  photosTitre: "Nos souvenirs",
  // position : quelle partie de la photo garder au centre du cadre ("horizontal vertical")
  photos: [
    { src: "photos/nous-1.jpg", legende: "la paix quand je suis avec toi", position: "50% 32%" },
    { src: "photos/nous-2.jpg", legende: "la paix quand je suis avec toi", position: "53% 50%" },
    { src: "photos/nous-3.jpg", legende: "la paix quand je suis avec toi", position: "50% 66%" }
  ],

  // 3. La lettre : un texte par paragraphe (exemple à remplacer)
  lettre: [
    "J'ai besoin de toi dans ma vie.",
    "Te regarder parler me donne le sourire, et te savoir près de moi apaise mon cœur. Il n'y a qu'avec toi que mon cœur et mon âme trouvent la paix.",
    "Malgré les hauts et les bas, mon amour pour toi ne changera jamais. Tu es ma moitié, une amana qu'Allah a déposée dans ma vie, et chaque jour je Le remercie de t'avoir mise sur mon chemin.",
    "Je ne veux pas te perdre, et je suis désolé du manque que j'ai eu. Maintenant c'est fini, je ne risquerai plus de te perdre, je ne laisserai personne te faire du mal ou te rendre triste.",
    "Je te promets de toujours tout gérer, d'être l'homme dont tu as besoin : celui qui règle tes soucis, et celui qui évite que tu en aies. L'homme qui prend chaque situation en main, pour que ma princesse n'ait même pas à réfléchir ni à s'inquiéter.",
    "Je demande juste que tes yeux me regardent toute ma vie."
  ],
  signature: "Je t'aime",

  // 4. Le cadeau : nombre d'appuis pour l'ouvrir
  cadeauTitre: "Il reste une dernière surprise…",
  appuis: 5,

  // 5. La demande
  question: "Veux-tu m'épouser ?",
  oui: "Oui",
  // Le texte du bouton « Non » change à chaque appui (un texte par appui)
  non: ["Non", "Tu es sûre ?", "Vraiment ?", "Réfléchis bien…", "Dernière chance !"],
  essaisNon: 5,      // à chaque « Non », le bouton fuit et rapetisse, « Oui » grossit ; au 5e, « Non » disparaît
  apresOui: "Tu viens de faire de moi l'homme le plus heureux du monde.",

  // Le verset qui apparaît ensuite (texte arabe et traduction de Muhammad Hamidullah, via quran.com)
  verset: {
    arabe: "وَخَلَقْنَـٰكُمْ أَزْوَٰجًا",
    traduction: "« Nous vous avons créés en couples »",
    reference: "Sourate An-Naba (78), verset 8 · trad. Muhammad Hamidullah"
  },
  // La signature tout à la fin (laisse "" pour ne pas l'afficher)
  finNoms: "Shayma & Bilal",
  finDate: "",       // exemple : "14 février 2027"

  // Optionnel : ton numéro WhatsApp pour qu'elle t'envoie sa réponse.
  // Format international sans + ni espaces, ex. "33612345678". "" = pas de bouton.
  whatsapp: "",
  messageWhatsapp: "OUI 💍"
};
