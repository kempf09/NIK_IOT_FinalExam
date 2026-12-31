// Which part of the material answers which part of the official exam question.
// Per topic: { q: an exact part of the official prompt ("*" = the whole prompt), in: { section id: [subheadings] } }.
// "" is the text before the first subheading. Text listed here gets the "Tételkérdés" frame; everything else is background.
window.OFFICIAL = {
  "01": [
    { q: "működési elvük és kialakításuk", in: {"alap-szenzor":["Két egyszerű kérdés"],"felelet-vazlat":["1. Szenzorok csoportosítása"]} },
    { q: "passzív, aktív", in: {"aktiv-passziv":["Honnan jön az energia?"],"felelet-vazlat":["2. Aktív és passzív szenzor"]} },
    { q: "hagyományos és intelligens szenzorok", in: {"hagyomanyos-intelligens":["Hol készül el a mért érték?","Átmeneti esetek"],"felelet-vazlat":["3. Hagyományos és intelligens szenzor"]} },
    { q: "kategóriák jellemzőit, és mutasson be gyakorlati példákat", in: {"aktiv-passziv":["Honnan jön az energia?"],"hagyomanyos-intelligens":["Hol készül el a mért érték?"],"felelet-vazlat":["2. Aktív és passzív szenzor","3. Hagyományos és intelligens szenzor"]} },
    { q: "hőmérsékletmérés különböző megoldásait", in: {"alap-homerok":["Mit kell tudnia?","A hőmérőcsaládok egy-egy mondatban"],"osszehasonlitas":["Ugyanaz a melegedés, öt válasz","Mikor melyiket?"],"felelet-vazlat":["4. Hőmérsékletmérés: áttekintés"]} },
    { q: "termisztorokra", in: {"felvezetos":["Termisztor"],"felelet-vazlat":["5. Termisztorok"]} },
    { q: "félvezetős hőmérőkre", in: {"felvezetos":["Dióda hőmérő","LM335: hőmérő integrált áramkörben"],"felelet-vazlat":["6. Félvezetős hőmérők"]} },
    { q: "kontakthőmérőkre", in: {"kontakthomero":["Mit jelent a kontakthőmérő?","Bimetál","Higanyos kontakthőmérő","Mit lát belőle a gép?"],"felelet-vazlat":["7. Kontakthőmérők"]} },
    { q: "termoelemekre", in: {"termoelem":["A Seebeck-hatás","Fémpárok és típusok","Hogyan válasszunk?"],"felelet-vazlat":["8. Termoelemek"]} },
    { q: "mérőhíd működési elvét", in: {"alap-mero-hid":["A híd: két osztó egymás mellett"],"hid-elv":["A kapcsolás","Az egyensúly feltétele","Nullmódszer"],"hid-kiteres":["A pontos képlet","Gyors közelítés","A két üzemmód összevetése"],"felelet-vazlat":["9. Mérőhíd"]} },
    { q: "hídkapcsolással megvalósítható hőmérséklet-kompenzáció módszerét", in: {"hid-kompenzacio":["A gond","A megoldás ötlete","Miért adódik össze a szemközti hídágban?","Háromvezetékes bekötés"],"felelet-vazlat":["10. Hőmérséklet-kompenzáció híddal"]} }
  ],
  "02": [
    { q: "fény mérésére alkalmazható érzékelőket", in: {"alap-fenyerzekelo":["Az egyetlen közös trükk","A négy szereplő egy-egy mondatban"],"fenyerzekelok-osszevetese":["Ugyanaz a fény, három válasz","Összefoglaló táblázatok"],"felelet-vazlat":["1. Fényérzékelők: közös elv"]} },
    { q: "fotocella", in: {"fotocella-fotoellenallas":["Fotocella: az elektron kilép az anyagból"],"foton-kuszob":["A fotocella küszöbe"],"felelet-vazlat":["2. Fotocella"]} },
    { q: "fotoellenállás", in: {"fotocella-fotoellenallas":["Fotocella: az elektron kilép az anyagból","Fotoellenállás: az elektron az anyagon belül szabadul fel"],"felelet-vazlat":["3. Fotoellenállás"]} },
    { q: "félvezetős fényérzékelők", in: {"fotodioda-fototranzisztor":["Fotodióda","Fototranzisztor","Fényérzékelő integrált áramkörben"],"foton-kuszob":["A szilícium küszöbe","A fotodióda két üzemmódja"],"felelet-vazlat":["4. Fotodióda, fototranzisztor"]} },
    { q: "emberi szem által érzékelhető fény hullámhossztartományát", in: {"lathato-feny":["A mi kis ablakunk","A színek sorrendje"],"felelet-vazlat":["5. Az emberi szem tartománya"]} },
    { q: "elektromágneses spektrum felépítését", in: {"alap-feny":["Egyetlen hosszú skála"],"em-spektrum":["Két képlet az egész skálára","Séta a skálán"],"felelet-vazlat":["6. A spektrum felépítése"]} },
    { q: "legfontosabb sugárzási tartományokat, és jellemezze azok tulajdonságait", in: {"em-spektrum":["Két képlet az egész skálára","Séta a skálán","Miért hősugárzás az infravörös?"],"ionizalo":["Hol a határ?","Röntgen vagy gamma?"],"felelet-vazlat":["7. A tartományok és tulajdonságaik"]} },
    { q: "rádiófrekvenciás (radaralapú) távolságmérés működési elvét", in: {"alap-radar":["Távolság: visszhanggal"],"radar-elv":["Távolság a futásidőből"],"felelet-vazlat":["8. Radaros távolságmérés"]} },
    { q: "Doppler-effektuson alapuló sebességmérés módszerét", in: {"alap-radar":["Sebesség: hangmagassággal"],"radar-elv":["Sebesség a frekvenciából: a Doppler-hatás"],"doppler-keplet":["A képlet","Honnan jön a kettes szorzó?"],"felelet-vazlat":["9. Sebességmérés Doppler-hatással"]} }
  ],
  "03": [
    { q: "ultrahangos távolságmérés működési elvét", in: {"alap-visszhang":["A visszhang trükkje"],"ultrahang-lepesek":["Öt lépés"],"felelet-vazlat":["1. Ultrahangos távolságmérés: elv"]} },
    { q: "legkisebb és legnagyobb távolságot meghatározó tényezőkre", in: {"alap-visszhang":["Miért nem mérhető akármilyen távolság?"],"ultrahang-hatarok":["Mi szabja meg a legkisebbet?","Mi szabja meg a legnagyobbat?"],"ultrahang-szamok":["A legkisebb távolság kiszámítása","A legnagyobb távolság az időablakból","A frekvencia kompromisszum"],"felelet-vazlat":["2. Legkisebb és legnagyobb távolság"]} },
    { q: "geometriai elven működő lézeres távolságmérés módszerét", in: {"alap-lezer":["Az ujj, amelyik ugrál"],"lezer-haromszogeles":["Mitől háromszög?","Az elrendezés"],"lezer-hiba":["Az egyszerűsített elrendezés"],"felelet-vazlat":["3. Lézeres távolságmérés, geometriai elv"]} },
    { q: "mérési hiba távolságfüggését", in: {"alap-lezer":["Miért pontatlanabb messze?"],"lezer-haromszogeles":["A folt nem egyenletesen mozog"],"lezer-hiba":["A hiba képlete","Honnan jön ez a képlet?"],"felelet-vazlat":["4. Miért nő a hiba a távolsággal"]} },
    { q: "analóg, digitális és kvázi digitális jelekkel történő információtovábbítást", in: {"alap-jelek":["Három módszer ugyanarra a számra"],"jel-analog-digitalis":["Analóg jel","Digitális jel"],"jel-kvazi":["Két szint, de az idő beszél","Frekvencia hordozza: FM-jel","Impulzusszélesség hordozza: PWM-jel"],"jelek-osszevetes":["Mi hordozza az információt?"],"felelet-vazlat":["5. Analóg, digitális, kvázi digitális jel"]} },
    { q: "információt hordozó jellemzőkre", in: {"jelek-osszevetes":["Mi hordozza az információt?"],"felelet-vazlat":["5. Analóg, digitális, kvázi digitális jel"]} },
    { q: "előnyeire és hátrányaira", in: {"alap-jelek":["Mi történik, ha zavar éri a vezetéket?"],"jelek-zajban":["A verseny"],"jelek-osszevetes":["Analóg: egyszerű, de érzékeny","Digitális: zajtűrő, de több kell hozzá","Kvázi digitális: zajtűrő és egyszerű, de időt kér"],"felelet-vazlat":["5. Analóg, digitális, kvázi digitális jel"]} }
  ],
  "04": [
    { q: "PID-szabályozó felépítését és működési elvét blokkvázlat segítségével", in: {"alap-visszacsatolas":["Mit jelent a hiba?"],"pid-blokkvazlat":["A jel útja"],"pid-keplet":["A teljes képlet","Ahogy a mikrovezérlő számolja"],"felelet-vazlat":["1. PID: felépítés, működési elv"]} },
    { q: "arányos (P), integráló (I) és differenciáló (D) tagok szerepét", in: {"alap-harom-tag":["A három tanácsadó"],"p-tag":["A szabály"],"d-tag":["A szabály"],"i-tag":["A szabály"],"pid-osszevetes":["Ki nyer?"],"pid-keplet":["A teljes képlet"],"felelet-vazlat":["2. P, I, D: melyik mit figyel"]} },
    { q: "szabályozási folyamatra gyakorolt hatásukat", in: {"p-tag":["Mit látunk, ha a cél ugrik?","A P tag előnye és gyengéi"],"d-tag":["Hatása","Gyengéi"],"i-tag":["Hatása","Gyengéi"],"pid-osszevetes":["Ki nyer?"],"pid-keplet":["Miért marad hiba a P-szabályozónál?"],"pid-hangolas":["Mit csinál a három gomb?"],"felelet-vazlat":["3. P, I, D: hatás a szabályozásra"]} },
    { q: "pozíciószabályozott szervomotor működését", in: {"alap-szervo":["Mitől okos?"],"szervo-analog":["Két feszültség versenye"],"szervo-digitalis":["A réselt tárcsa","Referenciapont"],"szervo-kis":["Mi van a dobozban?"],"felelet-vazlat":["4. Pozíciószabályozott szervo: működés"]} },
    { q: "analóg és digitális megvalósítások jellemzőire és különbségeire", in: {"alap-szervo":["Kétféleképpen lehet elkészíteni"],"szervo-analog":["Két feszültség versenye"],"szervo-digitalis":["A réselt tárcsa","Referenciapont"],"szervo-kulonbseg":["Irány két jelből","Referenciapont vagy abszolút kódtárcsa","A két szervo összevetése"],"felelet-vazlat":["5. Analóg és digitális szervo"]} }
  ],
  "05": [
    { q: "számlálóelvű", in: {"alap-szamlalo":["A legtürelmesebb játékos"],"szamlalo-tipus":["A szereplők","Működés lépésről lépésre"],"felelet-vazlat":["1. Számlálóelvű átalakító"]} },
    { q: "FLASH", in: {"alap-flash":["Tizenöt ember, egy pillanat"],"flash-tipus":["A szereplők","Működés lépésről lépésre"],"felelet-vazlat":["2. FLASH átalakító"]} },
    { q: "fokozatos közelítés elvén működő (SAR)", in: {"alap-sar":["A mérleg és a négy súly"],"sar-tipus":["A szereplők","Működés lépésről lépésre"],"felelet-vazlat":["3. Fokozatos közelítés (SAR)"]} },
    { q: "átalakítók felépítését és működését blokkvázlatok segítségével", in: {"szamlalo-tipus":["A szereplők","Működés lépésről lépésre"],"flash-tipus":["A szereplők","Működés lépésről lépésre"],"sar-tipus":["A szereplők","Működés lépésről lépésre"],"felelet-vazlat":["1. Számlálóelvű átalakító","2. FLASH átalakító","3. Fokozatos közelítés (SAR)"]} },
    { q: "konverziós sebességét és felbontását meghatározó tényezőket", in: {"alapfogalmak":["Sebesség","Felbontás"],"szamlalo-tipus":["Mitől függ a konverziós idő?","Mitől függ a felbontás?"],"sar-tipus":["Mitől függ a konverziós idő és a felbontás?"],"flash-tipus":["Mitől függ a konverziós idő és a felbontás?"],"szamok":["Mekkora egy lépcső?","Mennyi idő kell?"],"korlatok":["Miért nem lehet akármilyen gyors az órajel?","Mennyi a valóban használható felbontás?"],"felelet-vazlat":["4. Mitől függ a sebesség és a felbontás"]} },
    { q: "működési jellemzőik, előnyeik, hátrányaik", in: {"alap-flash":["A három módszer egymás mellett"],"osszehasonlitas":["Sebesség","Felépítés","Értékelés"],"felelet-vazlat":["5. Összehasonlítás, alkalmazás"]} },
    { q: "alkalmazási lehetőségeik", in: {"osszehasonlitas":["Alkalmazás","Hogyan válassz?"],"felelet-vazlat":["5. Összehasonlítás, alkalmazás"]} }
  ],
  "06": [
    { q: "soros és párhuzamos", in: {"soros-parhuzamos":["Egyetlen lámpával, nyolc jel"],"szinkron-aszinkron":["Soros és párhuzamos"],"felelet-vazlat":["1. Soros és párhuzamos átvitel"]} },
    { q: "szinkron és aszinkron adatátvitel jellemzőit", in: {"orajel-alap":["Karmesterrel vagy karmester nélkül"],"szinkron-aszinkron":["Szinkron és aszinkron"],"felelet-vazlat":["2. Szinkron és aszinkron átvitel"]} },
    { q: "UART interfész felépítését", in: {"uart-felepites":["Egy titkár a processzornak","Blokkvázlat"],"felelet-vazlat":["3. Az UART felépítése"]} },
    { q: "TX és RX vezetékek szerepét", in: {"osszekotes":["Három láb, három drót"],"uart-felepites":["Irányok"],"felelet-vazlat":["4. TX, RX, két eszköz bekötése"]} },
    { q: "két eszköz összekapcsolását blokkvázlat segítségével", in: {"osszekotes":["Három láb, három drót"],"uart-felepites":["Két eszköz összekapcsolása"],"felelet-vazlat":["4. TX, RX, két eszköz bekötése"]} },
    { q: "UART adatkeret felépítését", in: {"keret-alap":["Egy betű útja"],"adatkeret":["A négy szereplő","A formátum rövid jele"],"felelet-vazlat":["5. Az adatkeret"]} },
    { q: "START, STOP, adat- és paritásbitek szerepét", in: {"keret-alap":["Egy betű útja"],"adatkeret":["A négy szereplő","Paritásbit"],"felelet-vazlat":["5. Az adatkeret"]} },
    { q: "baud rate és a bitidő fogalmát", in: {"keret-alap":["Milyen gyorsan?"],"baud-bitido":["A tempó"],"felelet-vazlat":["6. Baud rate, bitidő"]} },
    { q: "adatküldés és adatfogadás folyamatát", in: {"belso-ut":["A léptetőregiszter","Adatküldés","Adatfogadás"],"adas-vetel":["Adatküldés","Adatfogadás 9600 baudnál"],"felelet-vazlat":["7. Adatküldés, adóegység","8. Adatfogadás, vevőegység"]} },
    { q: "UART adó- és vevőegység működését blokkvázlat és idődiagram alapján", in: {"ado-egyseg":["A két asztal","A két jelzés"],"vevo-egyseg":["A szereplők","16-szoros túlmintavételezés","Idődiagram"],"felelet-vazlat":["7. Adatküldés, adóegység","8. Adatfogadás, vevőegység"]} }
  ],
  "07": [
    { q: "SPI kommunikáció működési elvét", in: {"spi-alapelv":["A játék"],"felelet-vazlat":["1. Működési elv"]} },
    { q: "szinkron soros adatátvitel", in: {"spi-alapelv":["Szinkron soros adatátvitel"],"spi-jelek":["Szinkron vagy aszinkron?"],"felelet-vazlat":["1. Működési elv"]} },
    { q: "master–slave kapcsolat jellemzőit", in: {"spi-alapelv":["Master–slave kapcsolat"],"felelet-vazlat":["1. Működési elv"]} },
    { q: "SPI interfész felépítését", in: {"negy-vezetek":["A négy feladat"],"felelet-vazlat":["2. Felépítés, a négy jel"]} },
    { q: "MOSI, MISO, SCK és SS jelek szerepét", in: {"negy-vezetek":["A négy feladat"],"spi-jelek":["A jelek"],"felelet-vazlat":["2. Felépítés, a négy jel"]} },
    { q: "full-duplex adatátvitel folyamatát", in: {"bajtcsere":["Nyolc ütés, nyolc csere"],"leptetoregiszter-gyuru":["A rajz"],"felelet-vazlat":["3. Full-duplex, léptetőregiszterek"]} },
    { q: "léptetőregiszterek működését blokkvázlat segítségével", in: {"bajtcsere":["Nyolc ütés, nyolc csere"],"leptetoregiszter-gyuru":["A rajz"],"felelet-vazlat":["3. Full-duplex, léptetőregiszterek"]} },
    { q: "SPI adatküldés és adatfogadás menetét", in: {"bajtcsere":["Egy átvitel menete"],"kuldes-fogadas":["Öt lépés"],"olvasas-kozombos-bajt":["A válasz késik egy bájtot"],"felelet-vazlat":["4. Adatküldés, adatfogadás"]} },
    { q: "több slave eszköz csatlakoztatásának lehetőségeit", in: {"tobb-slave-alap":["Két ötlet","1. Közvetlen eszközkiválasztás","2. Daisy-chain (láncba fűzés)"],"elonyok-hatranyok":["Közvetlen kiválasztás vagy daisy-chain"],"felelet-vazlat":["5. Több slave: közvetlen kiválasztás","6. Több slave: daisy-chain"]} },
    { q: "közvetlen eszközkiválasztást", in: {"tobb-slave-alap":["1. Közvetlen eszközkiválasztás"],"kozvetlen-kivalasztas":["Egy csengő szól, a többi hallgat"],"felelet-vazlat":["5. Több slave: közvetlen kiválasztás"]} },
    { q: "daisy-chain kialakítást kapcsolási blokkvázlatok alapján", in: {"tobb-slave-alap":["2. Daisy-chain (láncba fűzés)"],"daisy-chain":["Kézről kézre"],"felelet-vazlat":["6. Több slave: daisy-chain"]} }
  ],
  "08": [
    { q: "I²C buszrendszer felépítését, működési elvét", in: {"felepites":["Az ötlet: mindenki ugyanazon a két vezetéken","A két vezeték"],"felelet-vazlat":["1. Felépítés, működési elv, master–slave"]} },
    { q: "master–slave kommunikáció jellemzőit", in: {"felepites":["Master és slave"],"sda-scl-topologia":["Master–slave és adó–vevő: két külön szerep"],"felelet-vazlat":["1. Felépítés, működési elv, master–slave"]} },
    { q: "SDA és SCL vezetékek szerepét", in: {"felepites":["A két vezeték"],"sda-scl-topologia":["Három szó az I²C-ről"],"felelet-vazlat":["2. SDA, SCL, busztopológia"]} },
    { q: "busztopológiát", in: {"sda-scl-topologia":["A topológia"],"felelet-vazlat":["2. SDA, SCL, busztopológia"]} },
    { q: "eszközcímzést", in: {"cimzes":["A címbájt","Hány eszköz fér el?"],"felelet-vazlat":["3. Címzés, több master"]} },
    { q: "több master alkalmazásának lehetőségét", in: {"tobb-master-alap":["Két master egyszerre: buszarbitráció"],"multi-master-arbitracio":["Aki nullát hall, elhallgat","A mi példánk","Két pontosítás"],"felelet-vazlat":["3. Címzés, több master"]} },
    { q: "open-drain kimenetek és a felhúzóellenállások működését kapcsolási vázlat alapján", in: {"kozos-vonal":["A trükk: HIGH-ra senki sem kapcsol"],"open-drain":["A kéz: egy N-csatornás FET","Vigyázat, fordítva jár","Huzalozott ÉS (wired-AND)"],"felelet-vazlat":["4. Open-drain kimenet, felhúzó ellenállás"]} },
    { q: "START, STOP és REPEATED START feltételeket", in: {"start-stop":["Mikor válthat az adat?","A három különleges jel"],"felelet-vazlat":["5. START, STOP, REPEATED START"]} },
    { q: "adatátvitel folyamatát", in: {"beszelgetes":["Mondatról mondatra"],"bajt-ack":["A kilencedik ütés"],"tranzakciok":["Két alapeset","Miért kell a REPEATED START?"],"felelet-vazlat":["6. Adatátvitel, ACK/NACK"]} },
    { q: "ACK/NACK nyugtázás működését idődiagram segítségével", in: {"beszelgetes":["Minden nyolc bit után visszajelzés","Ugyanez a vezetéken"],"bajt-ack":["A kilencedik ütés","Ki nyugtáz?","Mit jelenthet a NACK?"],"felelet-vazlat":["6. Adatátvitel, ACK/NACK"]} },
    { q: "buszarbitráció", in: {"tobb-master-alap":["Két master egyszerre: buszarbitráció"],"multi-master-arbitracio":["Aki nullát hall, elhallgat","A mi példánk","Két pontosítás"],"felelet-vazlat":["7. Buszarbitráció"]} },
    { q: "órajelnyújtás", in: {"tobb-master-alap":["Lassú slave: órajelnyújtás"],"orajelnyujtas":["Megfogja a karmester pálcáját"],"felelet-vazlat":["8. Órajelnyújtás"]} },
    { q: "I²C busz fizikai korlátainak jellemzőit", in: {"tobb-master-alap":["Fizikai korlátok"],"fizikai-korlatok":["Gyors lefutás, lassú felfutás","A felhúzó megválasztása","Sebesség és távolság"],"felelet-vazlat":["9. Fizikai korlátok"]} }
  ],
  "09": [
    { q: "digitális áramköri kimenetek típusait és működésüket kapcsolási vázlatok alapján", in: {"ket-kapcsolo":["Két kapcsoló, semmi más"],"kimeneti-fokozatok":["A négy kimenettípus"],"felelet-vazlat":["1. Kimenettípusok"]} },
    { q: "totem-pole", in: {"totem-pole":["A kapcsolás"],"felelet-vazlat":["1. Kimenettípusok"]} },
    { q: "tri-state", in: {"tri-state":["Egy kimenet, amely el tud hallgatni","Mire jó, és mire kell figyelni?"],"felelet-vazlat":["1. Kimenettípusok"]} },
    { q: "open-collector és open-drain kialakításokra", in: {"open-collector-drain":["Csak az alsó tranzisztor marad","Huzalozott ÉS"],"felelet-vazlat":["1. Kimenettípusok"]} },
    { q: "TTL és CMOS logikai szinteket", in: {"szintek-alap":["Nem mindenki ugyanazt a sávot használja"],"logikai-szintek":["A két család","3,3 V-os eszközök"],"felelet-vazlat":["2. TTL és CMOS szintek"]} },
    { q: "bemeneti és kimeneti feszültségtartományokat (VOH, VOL, VIH, VIL)", in: {"szintek-alap":["Ígéret és elvárás"],"logikai-szintek":["A négy határ"],"felelet-vazlat":["2. TTL és CMOS szintek"]} },
    { q: "logikai szintek kompatibilitásának feltételeit", in: {"zajtavolsag-kompatibilitas":["A három kérdés","Az öt tipikus eset"],"felelet-vazlat":["3. Kompatibilitás feltételei"]} },
    { q: "tiltott feszültségtartomány", in: {"zajos-jel-alap":["A gond: a jel remeg a határon"],"schmitt-trigger":["Tiltott feszültségtartomány"],"felelet-vazlat":["4. Tiltott tartomány, jelváltási idő, Schmitt-trigger"]} },
    { q: "jelváltozási idők", in: {"zajos-jel-alap":["A gond: a jel remeg a határon"],"schmitt-trigger":["Jelváltozási idők"],"felelet-vazlat":["4. Tiltott tartomány, jelváltási idő, Schmitt-trigger"]} },
    { q: "Schmitt-trigger szerepét", in: {"zajos-jel-alap":["A megoldás ott van a fűtésben"],"schmitt-trigger":["Schmitt-trigger"],"felelet-vazlat":["4. Tiltott tartomány, jelváltási idő, Schmitt-trigger"]} },
    { q: "egyirányú jelszintillesztés megvalósítását", in: {"szintillesztes-alap":["A tolmács","Egyirányú jelszintillesztés"],"felelet-vazlat":["5. Egyirányú illesztés: feszültségosztó","6. Egyirányú illesztés: tranzisztor","7. Egyirányú illesztés: Zener-dióda"]} },
    { q: "feszültségosztós", in: {"szintillesztes-oszto":["Az ötlet: osszuk el a feszültséget","Mit tud, és mit nem?"],"felelet-vazlat":["5. Egyirányú illesztés: feszültségosztó"]} },
    { q: "tranzisztoros", in: {"szintillesztes-tranzisztor":["Az ötlet: a gyenge jel csak kapcsol","Működés NPN tranzisztorral","Tulajdonságok"],"felelet-vazlat":["6. Egyirányú illesztés: tranzisztor"]} },
    { q: "Zener-diódás kapcsolásokkal", in: {"szintillesztes-zener":["A dióda és a Zener"],"felelet-vazlat":["7. Egyirányú illesztés: Zener-dióda"]} },
    { q: "kétirányú MOSFET-alapú jelszintillesztés működését kapcsolási rajz alapján", in: {"szintillesztes-alap":["Kétirányú jelszintillesztés"],"ketiranyu-mosfet":["A kapcsolás","A három állapot"],"felelet-vazlat":["8. Kétirányú illesztés: MOSFET"]} }
  ],
  "10": [
    { q: "CAN buszrendszer fizikai felépítését és működési elvét", in: {"attekintes":["A megoldás: egyetlen közös vezetékpár","Egy csomópont három része"],"felelet-vazlat":["1. Felépítés, működési elv"]} },
    { q: "CAN controller és a CAN transceiver szerepét blokkvázlat segítségével", in: {"attekintes":["Egy csomópont három része"],"blokkvazlat":["Ki mit csinál?","A két vonal köztük"],"felelet-vazlat":["2. Controller, transceiver"]} },
    { q: "differenciális jelátvitel működését", in: {"ket-vezetek-alap":["Két összesodort vezeték","Miért jó a különbség?"],"differencialis":["A két vezeték feszültsége","Miért esik ki a zaj?"],"felelet-vazlat":["3. Differenciális jel, domináns és recesszív"]} },
    { q: "domináns és recesszív logikai állapotokat és a hozzájuk tartozó jelalakokat", in: {"ket-vezetek-alap":["A két állapot"],"differencialis":["A két vezeték feszültsége","Huzalozott ÉS"],"felelet-vazlat":["3. Differenciális jel, domináns és recesszív"]} },
    { q: "CAN busztopológiát", in: {"vonal-alap":["Egyetlen hosszú vonal"],"topologia":["A vonal szabályai"],"felelet-vazlat":["4. Topológia, lezárás, sebesség és hossz"]} },
    { q: "lezáróellenállások szerepét", in: {"vonal-alap":["Mire való a lezáróellenállás?"],"topologia":["A vonal szabályai"],"felelet-vazlat":["4. Topológia, lezárás, sebesség és hossz"]} },
    { q: "kommunikációs sebesség és a vezetékhossz kapcsolatát", in: {"vonal-alap":["Hosszabb busz, lassabb adás"],"topologia":["Sebesség és hossz"],"sebesseg-hossz":["Miért függ a sebesség a hossztól?"],"felelet-vazlat":["4. Topológia, lezárás, sebesség és hossz"]} },
    { q: "CAN adatkeret felépítését", in: {"keret-alap":["Mi van a borítékon?"],"adatkeret":["A hét mező"],"felelet-vazlat":["5. Adatkeret, mezők"]} },
    { q: "szabványos és kiterjesztett azonosítókat", in: {"keret-alap":["Szabványos és kiterjesztett azonosító"],"azonositok":["Rövid és hosszú"],"felelet-vazlat":["6. Szabványos és kiterjesztett azonosító"]} },
    { q: "adatkeret egyes mezőinek szerepét", in: {"adatkeret":["A hét mező"],"felelet-vazlat":["5. Adatkeret, mezők"]} },
    { q: "prioritásalapú buszarbitráció működését", in: {"verseny-alap":["Ketten egyszerre kezdenek"],"arbitracio":["A szabály","Példa három csomóponttal","Következmények"],"felelet-vazlat":["7. Prioritásalapú arbitráció"]} },
    { q: "CRC és ACK szerepét", in: {"crc-ack":["CRC: megsérült-e a keret?","ACK: vette-e valaki hibátlanul?","Mit bizonyít a nyugta?"],"felelet-vazlat":["8. CRC és ACK"]} },
    { q: "hibakeretek", in: {"verseny-alap":["Hiba: hibakeret"],"hibakeret":["Az öt hibatípus","A hibakeret felépítése","Mikor indul?","Aktív és passzív hibajelző"],"felelet-vazlat":["9. Hibakeret"]} },
    { q: "túlterhelési keretek jellemzőit", in: {"verseny-alap":["Túlterhelés: „várjatok egy kicsit”"],"tulterheles":["Időkérés két keret között","Hibakeret és túlterhelési keret"],"felelet-vazlat":["10. Túlterhelési keret"]} }
  ],
  "11": [
    { q: "Internet of Things (IoT) fogalmát", in: {"alap-mi-az-iot":["Tárgyak, amelyek maguktól beszélnek"],"definiciok":["Három nézőpont"],"felelet-vazlat":["1. Az IoT fogalma"]} },
    { q: "alapvető jellemzőit", in: {"jellemzok":["Alapvető jellemzők"],"felelet-vazlat":["2. Alapvető jellemzők"]} },
    { q: "legfontosabb alkalmazási területeit", in: {"alap-teruletek":["Ugyanaz az ötlet, hét helyen"],"alkalmazasi-teruletek":["Kilenc terület, négy minta"],"felelet-vazlat":["3. Alkalmazási területek"]} },
    { q: "IoT-rendszer referenciaarchitektúráját", in: {"referencia-architektura":["A négy elem"],"felelet-vazlat":["4. Referenciaarchitektúra"]} },
    { q: "végberendezések (Devices), az átjárók (Gateways), az IoT-platformok (Platforms) és az alkalmazások (Applications) szerepére", in: {"referencia-architektura":["A négy elem"],"felelet-vazlat":["5. A négy elem szerepe"]} },
    { q: "egyes rétegek feladatait, kapcsolatait", in: {"retegek-kapcsolatai":["A négy réteg feladatai","Felelősségek szétosztása és együttműködés"],"felelet-vazlat":["6. Rétegek feladatai, kapcsolatai"]} },
    { q: "adatgyűjtés, az adatfeldolgozás és a vezérlés folyamatát", in: {"alap-lanc":["Az alapkör"],"adatfolyam":["Három szakasz","1. Adatgyűjtés (mérés)","2. Adatfeldolgozás (kiértékelés)","3. Vezérlés (beavatkozás)"],"felelet-vazlat":["7. Adatgyűjtés, feldolgozás, vezérlés"]} }
  ],
  "12": [
    { q: "energiaellátásának lehetséges megoldásait", in: {"alap-miert-energia":["Három út az energiához"],"energiaforrasok":["Két csoport","1. Klasszikus energiaforrások","2. Energia-betakarítás (energy harvesting)"],"felelet-vazlat":["1. Energiaellátási megoldások"]} },
    { q: "hagyományos vezetékes táplálást", in: {"energiaforrasok":["1. Klasszikus energiaforrások"],"felelet-vazlat":["1. Energiaellátási megoldások"]} },
    { q: "primer elemeket", in: {"primer-akkumulator":["","Primer elem: egyszer használható"],"felelet-vazlat":["2. Primer elem"]} },
    { q: "újratölthető akkumulátorokat", in: {"primer-akkumulator":["","Újratölthető akkumulátor"],"felelet-vazlat":["3. Újratölthető akkumulátor"]} },
    { q: "akkumulátoros energiaellátás legfontosabb jellemzőit", in: {"primer-akkumulator":["Az akkumulátoros ellátás jellemzői","Meddig bírja az eszköz?"],"tarolas-szempontok":["A hat szempont"],"felelet-vazlat":["4. Az akkumulátoros ellátás jellemzői"]} },
    { q: "energiasűrűség (energy density) és a teljesítménysűrűség (power density) fogalmára és jelentőségére", in: {"alap-tarolas":["Két külön kérdés"],"energia-teljesitmenysuruseg":["Két sűrűség","Miért számít mindkettő?"],"felelet-vazlat":["5. Energiasűrűség, teljesítménysűrűség"]} },
    { q: "energia-betakarítás (energy harvesting) alapelvét", in: {"alap-betakaritas":["Energia ott, ahol változás van"],"betakaritas-definicio":["A kulcsszó: állapotváltozás"],"felelet-vazlat":["6. Energia-betakarítás: alapelv"]} },
    { q: "lehetséges energiaforrásait", in: {"energiaforrasok":["2. Energia-betakarítás (energy harvesting)"],"betakaritas-lehetosegek-korlatok":["Mely forrás mekkora teljesítményt ad?"],"felelet-vazlat":["7. Betakarítás: források"]} },
    { q: "alkalmazási lehetőségeit és korlátait az IoT-rendszerekben", in: {"betakaritas-lehetosegek-korlatok":["Lehetőségek","Korlátok"],"felelet-vazlat":["8. Alkalmazás és korlátok"]} }
  ],
  "13": [
    { q: "legfontosabb szempontokat", in: {"alap-kompromisszum":["Három kívánság, két találat"],"tervezesi-szempontok":["A kérdőív","1. Műszaki kérdések","2. Energiaigény","3. Hibalehetőségek, karbantartási igény","4. Költségek – teljes birtoklási költség (TCO)","5. Kockázati és jogi kérdések","Megbízhatóság","Topológia"],"felelet-vazlat":["1. Tervezési szempontok"]} },
    { q: "hatótávolságra, az adatátviteli sebességre, az energiafogyasztásra, a késleltetésre, a megbízhatóságra és a hálózati topológiára", in: {"alap-kompromisszum":["Három kívánság, két találat"],"tervezesi-szempontok":["1. Műszaki kérdések","2. Energiaigény","Megbízhatóság","Topológia"],"felelet-vazlat":["2. A hat kiemelt szempont"]} },
    { q: "csoportosítását hatótávolság szerint", in: {"alap-csoportok":["Három kör"],"hatotav-terkep":["Két tengely"],"felelet-vazlat":["3. Csoportosítás hatótáv szerint"]} },
    { q: "PAN, LAN és WAN hálózatokra", in: {"alap-csoportok":["Három kör"],"technologiak-csoportonkent":["A névsor"],"felelet-vazlat":["4. PAN, LAN, WAN technológiái"]} },
    { q: "technológiacsoportok jellemzőit", in: {"osszehasonlitas":["A nagy táblázat","Csoportok szerinti összevetés"],"felelet-vazlat":["5. A csoportok jellemzői"]} },
    { q: "energiaigényét", in: {"osszehasonlitas":["Energiaigény"],"felelet-vazlat":["6. Energiaigény"]} },
    { q: "tipikus IoT-alkalmazási területeit", in: {"osszehasonlitas":["Tipikus alkalmazások"],"felelet-vazlat":["7. Tipikus alkalmazások"]} }
  ],
  "14": [
    { q: "MQTT protokoll célját", in: {"alap-miert-uzenetkuldes":["A folyton kérdezősködő"],"halado-mqtt-jellemzok":["A legrosszabb vonalra tervezve"],"felelet-vazlat":["1. Az MQTT célja"]} },
    { q: "alapvető jellemzőit és működési elvét", in: {"halado-mqtt-jellemzok":["Alapvető jellemzők","Az MQTT legfontosabb szolgáltatásai"],"felelet-vazlat":["2. Jellemzők, működési elv"]} },
    { q: "publish/subscribe kommunikációs modellt", in: {"alap-kozvetito":["A hirdetőtábla"],"felelet-vazlat":["3. Publish/subscribe"]} },
    { q: "broker, a publisher és a subscriber szerepét", in: {"halado-szereplok":["A három szerep"],"felelet-vazlat":["4. Broker, publisher, subscriber"]} },
    { q: "topicok alkalmazását az üzenetek továbbításában", in: {"alap-topic":["A cím, mint egy mappa"],"halado-szereplok":["A szűrés három fajtája","Egy topicstruktúra a gyakorlatban"],"felelet-vazlat":["5. Topicok"]} },
    { q: "QoS-szintek jelentőségére", in: {"halado-qos":["Három szint"],"felelet-vazlat":["6. QoS-szintek"]} },
    { q: "kapcsolatkezelés", in: {"intenziv-kapcsolatkezeles":["A kapcsolat élete","Keep-alive","Last Will (utolsó akarat, Last Will and Testament, LWT)","Retained (megőrzött) üzenet","Munkamenet (session) és állapotai az MQTT 5-ben"],"felelet-vazlat":["7. Kapcsolatkezelés"]} },
    { q: "üzenetkézbesítés megbízhatósági kérdéseire", in: {"halado-qos":["Három szint"],"intenziv-megbizhatosag-biztonsag":["Mitől megbízható a kézbesítés?"],"felelet-vazlat":["8. A kézbesítés megbízhatósága"]} },
    { q: "hitelesítésre, a hozzáférés-szabályozásra és a titkosított kommunikációra", in: {"intenziv-megbizhatosag-biztonsag":["Biztonság"],"felelet-vazlat":["9. Biztonság"]} },
    { q: "tipikus IoT-alkalmazási eseteit", in: {"intenziv-alkalmazasok":["Öt tipikus helyzet"],"felelet-vazlat":["10. IoT-alkalmazások"]} }
  ],
  "15": [
    { q: "Bluetooth és a Bluetooth Low Energy (BLE) technológiák alapvető jellemzőit", in: {"alap-mire-valo":["Két testvér, két természet"],"alap-harom-fajta":["Három fajta eszköz"],"halado-verziok":["A verziók"],"felelet-vazlat":["1. Bluetooth és BLE: jellemzők"]} },
    { q: "működési elveit", in: {"alap-hirdet-kapcsolodik":["A piaci árus"],"felelet-vazlat":["2. Működési elv"]} },
    { q: "alkalmazási területeit", in: {"alap-mire-valo":["Két testvér, két természet"],"felelet-vazlat":["3. Alkalmazás"]} },
    { q: "BLE protokollarchitektúrájának főbb elemeit", in: {"halado-protokollverem":["A csomagolás"],"felelet-vazlat":["4. Protokollarchitektúra"]} },
    { q: "protokollok és profilok szerepét", in: {"halado-protokoll-profil":["Mi a különbség?"],"felelet-vazlat":["5. Protokoll és profil"]} },
    { q: "Generic Access Profile (GAP) feladatait", in: {"halado-gap":["Négy dolog, amit a GAP leír","A négy szerep","Üzemmódok","Eljárások"],"felelet-vazlat":["6. GAP: feladatai"]} },
    { q: "eszközök felfedezésére, a hirdetésre (advertising) és a kapcsolatfelépítésre", in: {"alap-hirdet-kapcsolodik":["A piaci árus"],"halado-gap":["Eljárások"],"intenziv-link-layer":["Ki kicsoda melyik szinten?"],"felelet-vazlat":["7. Felfedezés, hirdetés, kapcsolatfelépítés"]} },
    { q: "Generic Attribute Profile (GATT) működését", in: {"intenziv-gatt":["A fiókos szekrény","Attribútumok és UUID"],"felelet-vazlat":["8. GATT: működés"]} },
    { q: "service, characteristic és descriptor fogalmát", in: {"intenziv-gatt":["Attribútum-hierarchia"],"felelet-vazlat":["9. Service, characteristic, descriptor"]} },
    { q: "adatok olvasásának, írásának", in: {"intenziv-olvas-ir-ertesit":["Olvasás és írás"],"felelet-vazlat":["10. Olvasás, írás, értesítés"]} },
    { q: "értesítések (notifications) használatának lehetőségeit", in: {"intenziv-olvas-ir-ertesit":["Értesítés (notification)"],"felelet-vazlat":["10. Olvasás, írás, értesítés"]} }
  ],
  "16": [
    { q: "ipari robotok alaptípusait kinematikai felépítés szerint", in: {"alap-tipusok-1":["","Descartes: három csúszó csukló","Hengerkoordinátás: fordul, emel, kinyúl","Gömbkoordinátás: fordul, dönti a karját, kinyúl"],"alap-tipusok-2":["SCARA: gyors kar vízszintes síkban","Antropomorf: az emberi karhoz hasonló","Delta: három kar egy kis lapon","Négytengelyes palettázó"],"kinematikai-lanc":["","Soros vagy párhuzamos?","A csuklóképlet leolvasása"],"harom-tengelyes":["","Descartes (lineáris, portál): TTT","Hengerkoordinátás: RTT","Gömbkoordinátás (polár): RRT"],"scara-antropomorf":["SCARA: RRTR vagy RRRT","Antropomorf (csuklós) kar: RRRRRR"],"delta-osszehasonlitas":["Delta robot","Négytengelyes palettázó robot","Felépítés és munkatér"],"felelet-vazlat":["1. Alapfogalmak","2. Alaptípusok és alkalmazásuk"]} },
    { q: "tipikus alkalmazási területeit", in: {"alap-valasztas":["Tipikus alkalmazások egy helyen"],"harom-tengelyes":["Descartes (lineáris, portál): TTT","Hengerkoordinátás: RTT","Gömbkoordinátás (polár): RRT"],"scara-antropomorf":["SCARA: RRTR vagy RRRT","Antropomorf (csuklós) kar: RRRRRR"],"delta-osszehasonlitas":["Delta robot","Négytengelyes palettázó robot"],"felelet-vazlat":["2. Alaptípusok és alkalmazásuk"]} },
    { q: "robotválasztás szempontjait", in: {"alap-valasztas":["A robotválasztás szempontjai"],"szempontok":["1. Gazdaságosság","2. Mozgásképesség","3. Sebesség, termelékenység","4. Munkatér mérete és alakja","5. Teherbírás (payload)","6. Pontosság: kétféle van","7. Környezet és rögzítés","8. Biztonság","9. Egyéb funkciók"],"felelet-vazlat":["3. Robotválasztás szempontjai"]} },
    { q: "megfelelő felépítésű robotkar megválasztásának módszerét", in: {"alap-valasztas":["","A módszer három kérdése"],"modszer":[""],"peldak":["A választás menete lépésről lépésre"],"felelet-vazlat":["4. A választás módszere","5. Példák"]} }
  ],
  "17": [
    { q: "robotcsukló egyszerűsített dinamikai modelljét", in: {"alap-rugo-csillapito":["A robotcsukló egyszerűsített dinamikai modellje"],"modell-pd":["","Az erők"],"mozgasegyenlet":["Felírás","Normálalak"],"felelet-vazlat":["1. A robotcsukló egyszerűsített modellje"]} },
    { q: "PD és PID szabályozó elvi működését", in: {"alap-rugo-csillapito":["Mi köze ehhez a szabályozónak?"],"modell-pd":["Mit csinál a csillapítás?"],"mozgasegyenlet":["A gyökök döntenek"],"torveny-hangolas":["A teljes PID-törvény"],"felelet-vazlat":["2. PD és PID működése"]} },
    { q: "rendszer energetikai viszonyait", in: {"alap-energia-surlodas":["Energetikai viszonyok: miért leng, és mitől áll meg?"],"energia":["","Csak rugóval: az összeg állandó","Csillapítóval: az összeg fogy"],"torveny-hangolas":["Energiamérleg képlettel"],"felelet-vazlat":["3. Energetikai viszonyok"]} },
    { q: "száraz súrlódás hatását", in: {"alap-energia-surlodas":["A száraz súrlódás hatása"],"surlodas-i-tag":["Miben más, mint a csillapító?","A maradó hiba"],"torveny-hangolas":["A száraz súrlódás képlete"],"felelet-vazlat":["4. Száraz súrlódás hatása"]} },
    { q: "annak kiküszöbölését", in: {"alap-energia-surlodas":["Hogyan küszöböljük ki? Az I taggal"],"surlodas-i-tag":["A megoldás: I tag","Más módszerek"],"felelet-vazlat":["5. A súrlódás kiküszöbölése"]} },
    { q: "motortípusokat", in: {"alap-hajtas":["Milyen motorok jöhetnek szóba?"],"motorok":["","Kefés egyenáramú (DC) motor","Léptetőmotor","Kefe nélküli motor: BLDC és PMSM","Aszinkron motor","Összehasonlítás","Szervomotor"],"felelet-vazlat":["6. Motortípusok"]} },
    { q: "útmérő rendszereket", in: {"alap-hajtas":["Útmérő rendszerek"],"utmeres":["","Három felosztás","Inkrementális enkóder két csatornával","Referenciafelvétel"],"felelet-vazlat":["7. Útmérő rendszerek"]} },
    { q: "H-híd működését", in: {"alap-hid-pwm":["Irány: a H-híd"],"h-hid-pwm":["A H-híd működése"],"hajtas-keplettel":["A H-híd kényes pontjai"],"felelet-vazlat":["8. H-híd"]} },
    { q: "impulzus szélesség modulációt", in: {"alap-hid-pwm":["Sebesség: gyors ki-be kapcsolgatás"],"h-hid-pwm":["Impulzusszélesség-moduláció (PWM, pulse width modulation)"],"felelet-vazlat":["9. Impulzusszélesség-moduláció"]} }
  ],
  "18": [
    { q: "ipari robotok programozásának alapvető módszereit", in: {"alap-tanitas":["Három módja van a tanításnak"],"online-modszerek":["","Betanító pultos programozás (teach-in)","Kézi vezetés (lead-through, playback)"],"szoveges-offline-vegyes":["Szöveges programozás","Offline, szimulációs programozás","Vegyes (hibrid) módszer"],"felelet-vazlat":["1. Programozási módszerek"]} },
    { q: "bázis-, szerszám- (TCP) és felhasználói koordinátarendszerek szerepét", in: {"alap-harom-keret":["Láb, kéz, asztal"],"keretek":["Hol van, mi mozdítja el, mire jó?"],"asztal-elmozdul":["Honnan mértél?","További előny: több azonos munkahely","Mire nem jó?"],"felelet-vazlat":["2. Koordináta-rendszerek"]} },
    { q: "a TCP és a terhelési adatok beállításának jelentőségét", in: {"alap-tcp-teher":["","1. Hol van a szerszám csúcsa? (TCP-beállítás)","2. Milyen nehéz, és hol a súlya? (terhelési adatok)"],"tcp-teher-adatok":["TCP-beállítás: hat szám","Terhelési adatok (Payload): három dolog"],"tcp-bemeres":["","1. út: megadás számokkal","2. út: bemérés több ponttal"],"tcp-hiba":["Miért fontos a mozgásoknál?","Mekkora a hiba?"],"terhelesi-adatok":["Mire használja a vezérlő?","A súlypont távolsága is számít","Mi történik hibás adatnál?","Átváltás megfogáskor"],"felelet-vazlat":["3. A TCP beállítása","4. A terhelési adatok beállítása"]} }
  ],
  "19": [
    { q: "csukló-, lineáris és körinterpolációs robotmozgások közötti különbségeket", in: {"alap-harom-ut":["Három mód A-ból B-be","A nevük"],"csuklomozgas":["","Mit interpolál?","Hogyan működik, lépésenként?","Szinkron csuklómozgás","Röviden"],"ut-nem-egyenes":["","Két dolog, amit külön kell választani"],"linearis-mozgas":["","Mit interpolál?","Hogyan működik, lépésenként?","Röviden"],"kormozgas":["","Három pont","Röviden"],"osszevetes-valasztas":[""],"felelet-vazlat":["1. Csukló-, lineáris és körmozgás"]} },
    { q: "mozgásutasítások legfontosabb paramétereit", in: {"alap-parameterek":["Hat kérdés"],"parameterek":["1. Mozgástípus","2. Célpont","3. Sebesség","4. Gyorsulás","5. Pontos megállás vagy átsimítás","6. Szerszám (TCP)","7. Felhasználói keret"],"felelet-vazlat":["2. A mozgásutasítás paraméterei"]} },
    { q: "mozgástípusok gyakorlati alkalmazási lehetőségeit", in: {"alap-mire-jo":["Számít az út?"],"alkalmazasok":["","Átrakási feladat (pick-and-place)"],"osszevetes-valasztas":["A választás menete"],"felelet-vazlat":["3. Melyiket mire"]} }
  ],
  "20": [
    { q: "pick-and-place feladat programozásának lépéseit", in: {"elokeszites":["A feladat","1. A feladat elemzése és a megfogó","2. TCP: [0; 0; 100; 0; 0; 0]","3. Terhelési adatok (Payload)","4. Melyik keretben adjuk meg a pontokat?"],"program-lepesei":["Két mozgás, egy minta","Felkészülés","Felvétel","Lerakás"],"beallitasok":["A két mozgás beállításai"],"felelet-vazlat":["1. A programozás lépései"]} },
    { q: "robotpozíciók meghatározására", in: {"alap-pontok":["Az öt pont"],"robotpoziciok":["A póz hat szám","Az öt pont a feladatban","Három mód a megadásra","Eltolás: Base-ben +100, szerszámkeretben −100"],"felelet-vazlat":["2. Robotpozíciók"]} },
    { q: "megközelítési és eltávolodási mozgásokra", in: {"alap-pontok":["Miért kell a megközelítési pont?","Kétféle mozgás"],"megkozelites":["Miért lineáris a le és a fel?","Miért csuklómozgás a két hely között?","Milyen magas legyen a megközelítési pont?"],"felelet-vazlat":["3. Megközelítés, eltávolodás"]} },
    { q: "megfogó vezérlésére", in: {"alap-megfogo":["Zár, vár, indul","Honnan tudja a robot, hogy megvan a tárgy?"],"megfogo-vezerlese":["Mindig ebben a sorrendben","1. Kapcsolás digitális kimenettel","2. Várakozás","3. Terhelésváltás"],"felelet-vazlat":["4. A megfogó vezérlése"]} },
    { q: "biztonságos végrehajtás szempontjaira", in: {"alap-biztonsag":["Három kérdés","1. Mi védi az embert?","2. Mi véd az ütközéstől?","3. Mi történik, ha valami nem sikerül?"],"biztonsag":["1. A cella biztonsága","2. A program biztonsága","3. A megfogó biztonsága","A program kipróbálása lépésről lépésre"],"hibakezeles":["A négy tipikus baj","Négy szabály"],"felelet-vazlat":["5. Biztonságos végrehajtás"]} }
  ]
};
