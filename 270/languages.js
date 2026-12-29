/* Shared by the illustrated cards and reading guide. ES5 for television browsers. */
(function () {
  'use strict';
  var key = 'little-ayah-interface-v1';
  var language = 'ar';
  try { if (localStorage.getItem(key) === 'en') language = 'en'; } catch (ignore) {}

  /* The guide and the 270-card pack share these unique English glosses. */
  var french = {
    "Sun": "Soleil",
    "Moon": "Lune",
    "Water": "Eau",
    "House": "Maison",
    "Book": "Livre",
    "Earth / land": "Terre / sol",
    "Sky": "Ciel",
    "Day": "Jour",
    "Fire": "Feu",
    "Light": "Lumière",
    "Star": "Étoile",
    "Mountain": "Montagne",
    "Sea": "Mer",
    "River": "Rivière",
    "Tree": "Arbre",
    "Garden": "Jardin",
    "Door": "Porte",
    "Birds": "Oiseaux",
    "Stone": "Pierre",
    "Clouds": "Nuages",
    "Camel": "Chameau",
    "Elephant": "Éléphant",
    "Dog": "Chien",
    "Cow": "Vache",
    "Donkey": "Âne",
    "Fish": "Poisson",
    "Bees": "Abeilles",
    "Ant": "Fourmi",
    "Spider": "Araignée",
    "Fly": "Mouche",
    "Bread": "Pain",
    "Milk": "Lait",
    "Honey": "Miel",
    "Grapes": "Raisin",
    "Figs": "Figues",
    "Olives": "Olives",
    "Pomegranates": "Grenades",
    "Fresh dates": "Dattes fraîches",
    "Lentils": "Lentilles",
    "Onions": "Oignons",
    "Grain": "Grain",
    "Cucumbers": "Concombres",
    "Pen": "Stylo",
    "Ship": "Navire",
    "Shirt": "Chemise",
    "Lamp": "Lampe",
    "Cup": "Verre",
    "Jug": "Cruche",
    "Rope": "Corde",
    "Balance scales": "Balance",
    "Pearl": "Perle",
    "Writing board": "Planche à écrire",
    "Date palm": "Palmier dattier",
    "Leaf": "Feuille",
    "Rain": "Pluie",
    "Wind": "Vent",
    "Night": "Nuit",
    "Lightning": "Éclair",
    "Thunder": "Tonnerre",
    "Path": "Chemin",
    "Hand": "Main",
    "Eye": "Œil",
    "Ear": "Oreille",
    "Head": "Tête",
    "Heart": "Cœur",
    "Abdelwadoud": "Abdelwadoud",
    "Mariam": "Mariam",
    "Rajwa": "Rajwa",
    "Karim": "Karim",
    "Karima": "Karima",
    "Wolf": "Loup",
    "Crow": "Corbeau",
    "Hoopoe": "Huppe",
    "Mosquito": "Moustique",
    "Moths": "Papillons de nuit",
    "Locusts": "Criquets",
    "Frogs": "Grenouilles",
    "Serpent": "Grand serpent",
    "Snake": "Serpent",
    "Horses": "Chevaux",
    "Mules": "Mulets",
    "Livestock": "Bétail",
    "Sheep": "Moutons",
    "Goats": "Chèvres",
    "Apes": "Singes",
    "Lion": "Lion",
    "Quail": "Caille",
    "Pig": "Porc",
    "Plant": "Plante",
    "Crop": "Culture",
    "Ear of grain": "Épi de céréale",
    "Rose": "Rose",
    "Fragrant herbs": "Herbes parfumées",
    "Dust / soil": "Poussière / terre",
    "Clay": "Argile",
    "Rock": "Rocher",
    "Flaming meteor": "Météore enflammé",
    "Waves": "Vagues",
    "Foam": "Écume",
    "Spring of water": "Source d’eau",
    "Valley": "Vallée",
    "Cave": "Grotte",
    "Sand dunes": "Dunes de sable",
    "Dawn": "Aube",
    "Morning": "Matin",
    "Evening": "Soir",
    "Month": "Mois",
    "Year": "Année",
    "Hour": "Heure",
    "Shade": "Ombre",
    "Bitter thorny plant": "Plante épineuse amère",
    "Pasture": "Pâturage",
    "Fruit": "Fruit",
    "Iron": "Fer",
    "Molten copper": "Cuivre fondu",
    "Gold": "Or",
    "Silver": "Argent",
    "Glass container": "Récipient en verre",
    "Bracelets": "Bracelets",
    "Garments": "Vêtements",
    "Clothing": "Habillement",
    "Adornment": "Parure",
    "Roof": "Toit",
    "Wall": "Mur",
    "Carpets": "Tapis",
    "Couches": "Canapés",
    "Cushions": "Coussins",
    "Keys": "Clés",
    "Bucket": "Seau",
    "Staff": "Bâton",
    "Two sandals": "Deux sandales",
    "Bow": "Arc",
    "Hail": "Grêle",
    "Thread": "Fil",
    "Needle": "Aiguille",
    "Chain": "Chaîne",
    "Locks": "Cadenas",
    "Cooking pots": "Marmites",
    "Coral": "Corail",
    "Ruby": "Rubis",
    "Meat": "Viande",
    "Oil": "Huile",
    "Ginger": "Gingembre",
    "Gourd": "Courge",
    "Fats": "Graisses",
    "Food": "Nourriture",
    "Drink": "Boisson",
    "Dishes": "Plats",
    "Village": "Village",
    "City": "Ville",
    "Road": "Route",
    "Upper rooms": "Chambres à l’étage",
    "Palace": "Palais",
    "Tents": "Tentes",
    "Fortresses": "Forteresses",
    "Shore / riverbank": "Rivage / rive",
    "Hill": "Colline",
    "Barrier": "Barrière",
    "Enclosed gardens": "Jardins clos",
    "Field": "Champ",
    "Dry stubble": "Chaume sec",
    "Flood": "Inondation",
    "Torrent": "Torrent",
    "Well": "Puits",
    "Cavern": "Caverne",
    "Smoke": "Fumée",
    "Chest": "Coffre",
    "Oven": "Four",
    "Tree trunk": "Tronc d’arbre",
    "Drizzle": "Bruine",
    "He said": "Il a dit",
    "He heard": "Il a entendu",
    "He knew": "Il savait",
    "He worked": "Il a travaillé",
    "He came": "Il est venu",
    "He entered": "Il est entré",
    "He stood up": "Il s’est levé",
    "He strove": "Il a fait des efforts",
    "He went ahead": "Il a pris de l’avance",
    "He saw": "Il a vu",
    "He raised": "Il a levé",
    "He ate": "Il a mangé",
    "He drank": "Il a bu",
    "He rejoiced": "Il s’est réjoui",
    "He felt afraid": "Il a eu peur",
    "He was patient": "Il a été patient",
    "He was thankful": "Il a été reconnaissant",
    "He forgave": "Il a pardonné",
    "He gathered": "Il a rassemblé",
    "He took": "Il a pris",
    "He gave": "Il a donné",
    "He bought": "Il a acheté",
    "He read": "Il a lu",
    "He wrote": "Il a écrit",
    "He went": "Il est allé",
    "He went out": "Il est sorti",
    "He sat": "Il s’est assis",
    "He walks": "Il marche",
    "He looked": "Il a regardé",
    "He opened": "Il a ouvert",
    "She laughed": "Elle a ri",
    "They weep": "Ils pleurent",
    "He counted": "Il a compté",
    "He made": "Il a fait",
    "He asked": "Il a demandé",
    "He taught": "Il a enseigné",
    "He guarded": "Il a gardé",
    "He forgot": "Il a oublié",
    "He remembered": "Il s’est souvenu",
    "He found": "Il a trouvé",
    "He promised": "Il a promis",
    "He told the truth": "Il a dit la vérité",
    "He carried": "Il a porté",
    "He put down": "Il a posé",
    "He threw": "Il a lancé",
    "It flows": "Ça coule",
    "He rode": "Il est monté",
    "He descended": "Il est descendu",
    "He built": "Il a construit",
    "He returned": "Il est revenu",
    "He left": "Il a laissé",
    "He touched": "Il a touché",
    "He called": "Il a appelé",
    "He reached": "Il a atteint",
    "He guided": "Il a guidé",
    "He sent": "Il a envoyé",
    "He followed": "Il a suivi",
    "He watered": "Il a arrosé",
    "He smiled": "Il a souri",
    "He listened": "Il a écouté",
    "Big": "Grand",
    "Small": "Petit",
    "Long": "Long",
    "Near": "Proche",
    "Far": "Loin",
    "Fast": "Rapide",
    "Beautiful": "Beau",
    "Good": "Bon",
    "New": "Nouveau",
    "Old": "Ancien",
    "Strong": "Fort",
    "Weak": "Faible",
    "Many": "Beaucoup",
    "Few": "Peu",
    "White": "Blanc",
    "Black": "Noir",
    "Green": "Vert",
    "Yellow": "Jaune",
    "Heavy": "Lourd",
    "Light in weight": "Léger",
    "One": "Un",
    "Two": "Deux",
    "Three": "Trois",
    "Four": "Quatre",
    "Five": "Cinq",
    "Six": "Six",
    "Seven": "Sept",
    "Eight": "Huit",
    "Nine": "Neuf",
    "Ten": "Dix",
    "I": "Je",
    "You": "Tu",
    "He / it": "Il",
    "She / it": "Elle",
    "We": "Nous",
    "In": "Dans",
    "With": "Avec",
    "Above": "Au-dessus",
    "Under": "Sous",
    "Between": "Entre"
  };
  var categories = {
    all: 'كل البطاقات', names: 'الأسماء', nature: 'الطبيعة', animals: 'الحيوانات',
    food: 'الطعام', objects: 'الأشياء', body: 'الجسم', places: 'الأماكن',
    time: 'الزمن', actions: 'الأفعال', describing: 'الصفات', numbers: 'الأعداد', positions: 'كلمات قصيرة'
  };
  var names = {
    'ا':'ألف', 'ب':'باء', 'ت':'تاء', 'ث':'ثاء', 'ج':'جيم', 'ح':'حاء', 'خ':'خاء',
    'د':'دال', 'ذ':'ذال', 'ر':'راء', 'ز':'زاي', 'س':'سين', 'ش':'شين', 'ص':'صاد',
    'ض':'ضاد', 'ط':'طاء', 'ظ':'ظاء', 'ع':'عين', 'غ':'غين', 'ف':'فاء', 'ق':'قاف',
    'ك':'كاف', 'ل':'لام', 'م':'ميم', 'ن':'نون', 'ه':'هاء', 'و':'واو', 'ي':'ياء',
    'ء':'همزة', 'أ':'همزة فوق الألف', 'إ':'همزة تحت الألف', 'ؤ':'همزة على واو',
    'ئ':'همزة على نبرة', 'ة':'تاء مربوطة', 'ى':'ألف مقصورة'
  };
  var colours = ['الأحمر', 'الأخضر', 'الأصفر', 'الأزرق'];
  function t(ar, en) { return language === 'ar' ? ar : en; }
  function letterName(letter) { return t(names[letter.base] || letter.base, letter.name); }
  function letterNote(letter) {
    if (language === 'en') return letter.note;
    if (letter.joinsPrevious && letter.joinsNext) return 'يتّصل هذا الحرف بما قبله وما بعده.';
    if (letter.joinsPrevious) return 'يتّصل هذا الحرف هنا بما قبله فقط، من اليمين.';
    if (letter.joinsNext) return 'يتّصل هذا الحرف هنا بما بعده فقط، من اليسار.';
    return 'يُكتَب هذا الحرف هنا منفصلًا عن بقية الحروف.';
  }
  function joining(word) {
    if (language === 'en') return word.joining;
    if (word.id === 'name-abdelwadoud') return 'يتكوّن هذا الاسم من كلمتين وتسعة أحرف. لاحظ الفراغ بين «عَبْدُ» و«الْوَدُودِ».';
    var groups = [], group = '';
    for (var i = 0; i < word.letters.length; i++) {
      var l = word.letters[i];
      group += l.grapheme;
      if (!l.joinsNext) { groups.push(group); group = ''; }
    }
    if (groups.length === 1) return 'تتّصل الحروف كلّها. تتبّعها من اليمين إلى اليسار ولاحظ كيف يتغيّر شكلها.';
    return 'لاحظ مواضع الانفصال في هذه الكلمة الواحدة. تأمّل الأجزاء ثم اقرأها معًا «' + groups.join(' · ') + '».';
  }
  function reading(word) {
    if (language === 'en') return word.reading;
    var parts = [], letters = word.letters, last = letters[letters.length - 1].grapheme;
    var special = {
      'name-abdelwadoud':'صِل الدال المضمومة بلام «الْوَدُودِ» من دون نطق همزة الوصل. مُدّ الصوت في «دُو».',
      valley:'تُحذَف الياء من آخر «وَادٍ» في هذه الصيغة. اقرأ تنوين الكسر عند الوصل.',
      staff:'اقرأ «عَصًا» بتنوين الفتح عند الوصل، ومُدّ الألف عند الوقف.',
      keys:'اقرأ التاء بكسرة قصيرة، من غير ياء بعدها. على الحاء ضمة واحدة.',
      stone:'قارن الحاء بالجيم. الحاء من دون نقطة، وللجيم نقطة تحتها.',
      sandals:'صيغة «نَعْلَانِ» تدلّ على اثنين. مُدّ صوت اللام ثم انطق النون مكسورة.',
      river:'اقرأ الهاء ساكنة في «نَهْرٌ» من دون إضافة حركة بعدها.',
      'pronoun-i':'تُقرأ الألف الأخيرة في «أَنَا» عند الوقف.'
    };
    if (special[word.id]) return special[word.id];
    for (var i = 0; i < letters.length; i++) {
      var g = letters[i].grapheme, next = letters[i + 1] && letters[i + 1].grapheme;
      if (g.indexOf('ّ') !== -1) parts.push('فكّ الشدّة في «' + g + '» إلى حرفين، أوّلهما ساكن والثاني متحرّك.');
      else if (g.indexOf('ْ') !== -1 && i > 0) parts.push('اقرأ «' + letters[i - 1].grapheme + g + '» من دون إضافة حركة بعد الحرف الساكن.');
      if (next && ((next === 'ا' && /َ/.test(g)) || (next === 'ي' && /ِ/.test(g)) || (next === 'و' && /ُ/.test(g)) || next === 'ى')) {
        parts.push('مُدّ الصوت في «' + g + next + '».');
      }
    }
    if (last === 'ةٌ') parts.push('انطق التاء المربوطة تاءً مع تنوين الضمّ عند الوصل.');
    else if (/ٌ/.test(last)) parts.push('انطق تنوين الضمّ في آخر الكلمة عند الوصل.');
    else if (/ُ/.test(last)) parts.push('في آخر الكلمة ضمّة واحدة من دون تنوين.');
    if (!parts.length) {
      var first = letters[0].grapheme;
      var mark = /ِ/.test(first) ? 'الكسرة' : /ُ/.test(first) ? 'الضمّة' : 'الفتحة';
      return 'ابدأ بـ«' + first + '». اقرأ ' + mark + ' بصوت قصير، ثم أكمل الكلمة.';
    }
    return parts.slice(0, 3).join(' ');
  }
  function apply() {
    document.documentElement.lang = language;
    document.documentElement.dir = t('rtl', 'ltr');
    var list = document.querySelectorAll('[data-en]'), i, el;
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (el.getAttribute('data-ar') === null) el.setAttribute('data-ar', el.innerHTML);
      // Both versions come from this page's static, authored markup.
      el.innerHTML = el.getAttribute('data-' + language);
    }
    list = document.querySelectorAll('[data-label-en]');
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (el.getAttribute('data-label-ar') === null) el.setAttribute('data-label-ar', el.getAttribute('aria-label'));
      el.setAttribute('aria-label', el.getAttribute('data-label-' + language));
    }
    var toggle = document.getElementById('tv-language');
    toggle.textContent = t('English', 'العربية');
    toggle.setAttribute('lang', t('en', 'ar'));
    toggle.setAttribute('aria-label', t('English', 'العربية'));
  }
  function bind(onChange) {
    apply();
    // Back can restore a cached study page after the guide changed language.
    window.addEventListener('pageshow', function (event) {
      if (!event.persisted) return;
      var restored;
      try { restored = localStorage.getItem(key); } catch (ignore) { return; }
      if (restored !== 'en' && restored !== 'ar') return;
      if (restored === language) return;
      language = restored;
      apply(); onChange();
    }, false);
    document.getElementById('tv-language').addEventListener('click', function () {
      language = t('en', 'ar');
      try { localStorage.setItem(key, language); } catch (ignore) {}
      apply();
      onChange();
    });
  }
  window.LittleAyahLanguages = {
    t:t, bind:bind, french:french, categories:categories, colours:colours, letterName:letterName,
    letterNote:letterNote, joining:joining, reading:reading
  };
}());
