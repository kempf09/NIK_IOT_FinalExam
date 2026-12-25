// Which part of the material answers which part of the official exam question.
// Per topic: { q: an exact part of the official prompt ("*" = the whole prompt), in: { section id: [subheadings] } }.
// "" is the text before the first subheading. Text listed here gets the "Tételkérdés" frame; everything else is background.
window.OFFICIAL = {
  "03": [
    { q: "ultrahangos távolságmérés működési elvét", in: {"alap-visszhang": [""], "ultrahang-lepesek": [""]} },
    { q: "legkisebb és legnagyobb távolságot meghatározó tényezőkre", in: {"alap-visszhang": ["Miért nem mérhető akármilyen távolság?"], "ultrahang-hatarok": ["", "Mi szabja meg a legkisebbet?", "Mi szabja meg a legnagyobbat?"], "ultrahang-szamok": ["A legkisebb távolság kiszámítása", "A legnagyobb távolság az időablakból", "A frekvencia kompromisszum"]} },
    { q: "geometriai elven működő lézeres távolságmérés módszerét", in: {"alap-lezer": [""], "lezer-haromszogeles": ["", "Az elrendezés"], "lezer-hiba": [""]} },
    { q: "mérési hiba távolságfüggését", in: {"alap-lezer": ["Miért pontatlanabb messze?"], "lezer-haromszogeles": ["A folt nem egyenletesen mozog"], "lezer-hiba": ["A hiba képlete", "Honnan jön ez a képlet?"]} },
    { q: "analóg, digitális és kvázi digitális jelekkel történő információtovábbítást", in: {"alap-jelek": [""], "jel-analog-digitalis": ["Analóg jel", "Digitális jel"], "jel-kvazi": ["", "Frekvencia hordozza: FM-jel", "Impulzusszélesség hordozza: PWM-jel"], "jelek-osszevetes": [""]} },
    { q: "információt hordozó jellemzőkre", in: {"jelek-osszevetes": [""]} },
    { q: "előnyeire és hátrányaira", in: {"alap-jelek": ["Mi történik, ha zavar éri a vezetéket?"], "jelek-zajban": [""], "jelek-osszevetes": ["Analóg: egyszerű, de érzékeny", "Digitális: zajtűrő, de több kell hozzá", "Kvázi digitális: zajtűrő és egyszerű, de időt kér"]} },
    { q: "*", in: {"felelet-vazlat": [""]} }
  ]
};
