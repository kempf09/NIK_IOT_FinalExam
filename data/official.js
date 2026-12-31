// Which part of the material answers which part of the official exam question.
// Per topic: { q: an exact part of the official prompt ("*" = the whole prompt), in: { section id: [subheadings] } }.
// "" is the text before the first subheading. Text listed here gets the "Tételkérdés" frame; everything else is background.
window.OFFICIAL = {
  "01": [
    { q: "működési elvük és kialakításuk", in: {"alap-szenzor":["Két egyszerű kérdés"]} },
    { q: "passzív, aktív", in: {"aktiv-passziv":["Honnan jön az energia?"]} },
    { q: "hagyományos és intelligens szenzorok", in: {"hagyomanyos-intelligens":["Hol készül el a mért érték?","Átmeneti esetek"]} },
    { q: "kategóriák jellemzőit, és mutasson be gyakorlati példákat", in: {"aktiv-passziv":["Honnan jön az energia?"],"hagyomanyos-intelligens":["Hol készül el a mért érték?"]} },
    { q: "hőmérsékletmérés különböző megoldásait", in: {"alap-homerok":["Mit kell tudnia?","A hőmérőcsaládok egy-egy mondatban"],"osszehasonlitas":["Ugyanaz a melegedés, öt válasz","Mikor melyiket?"]} },
    { q: "termisztorokra", in: {"felvezetos":["Termisztor"]} },
    { q: "félvezetős hőmérőkre", in: {"felvezetos":["Dióda hőmérő","LM335: hőmérő integrált áramkörben"]} },
    { q: "kontakthőmérőkre", in: {"kontakthomero":["Mit jelent a kontakthőmérő?","Bimetál","Higanyos kontakthőmérő","Mit lát belőle a gép?"]} },
    { q: "termoelemekre", in: {"termoelem":["A Seebeck-hatás","Fémpárok és típusok","Hogyan válasszunk?"]} },
    { q: "mérőhíd működési elvét", in: {"alap-mero-hid":["A híd: két osztó egymás mellett"],"hid-elv":["A kapcsolás","Az egyensúly feltétele","Nullmódszer"],"hid-kiteres":["A pontos képlet","Gyors közelítés","A két üzemmód összevetése"]} },
    { q: "hídkapcsolással megvalósítható hőmérséklet-kompenzáció módszerét", in: {"hid-kompenzacio":["A gond","A megoldás ötlete","Miért adódik össze a szemközti hídágban?","Háromvezetékes bekötés"]} },
    { q: "*", in: {"felelet-vazlat":[""]} }
  ],
  "02": [
    { q: "fény mérésére alkalmazható érzékelőket", in: {"alap-fenyerzekelo":["Az egyetlen közös trükk","A négy szereplő egy-egy mondatban"],"fenyerzekelok-osszevetese":["Ugyanaz a fény, három válasz","Összefoglaló táblázatok"]} },
    { q: "fotocella", in: {"fotocella-fotoellenallas":["Fotocella: az elektron kilép az anyagból"],"foton-kuszob":["A fotocella küszöbe"]} },
    { q: "fotoellenállás", in: {"fotocella-fotoellenallas":["Fotocella: az elektron kilép az anyagból","Fotoellenállás: az elektron az anyagon belül szabadul fel"]} },
    { q: "félvezetős fényérzékelők", in: {"fotodioda-fototranzisztor":["Fotodióda","Fototranzisztor","Fényérzékelő integrált áramkörben"],"foton-kuszob":["A szilícium küszöbe","A fotodióda két üzemmódja"]} },
    { q: "emberi szem által érzékelhető fény hullámhossztartományát", in: {"lathato-feny":["A mi kis ablakunk","A színek sorrendje"]} },
    { q: "elektromágneses spektrum felépítését", in: {"alap-feny":["Egyetlen hosszú skála"],"em-spektrum":["Két képlet az egész skálára","Séta a skálán"]} },
    { q: "legfontosabb sugárzási tartományokat, és jellemezze azok tulajdonságait", in: {"em-spektrum":["Két képlet az egész skálára","Séta a skálán","Miért hősugárzás az infravörös?"],"ionizalo":["Hol a határ?","Röntgen vagy gamma?"]} },
    { q: "rádiófrekvenciás (radaralapú) távolságmérés működési elvét", in: {"alap-radar":["Távolság: visszhanggal"],"radar-elv":["Távolság a futásidőből"]} },
    { q: "Doppler-effektuson alapuló sebességmérés módszerét", in: {"alap-radar":["Sebesség: hangmagassággal"],"radar-elv":["Sebesség a frekvenciából: a Doppler-hatás"],"doppler-keplet":["A képlet","Honnan jön a kettes szorzó?"]} },
    { q: "*", in: {"felelet-vazlat":[""]} }
  ],
  "03": [
    { q: "ultrahangos távolságmérés működési elvét", in: {"alap-visszhang":["A visszhang trükkje"],"ultrahang-lepesek":["Öt lépés"]} },
    { q: "legkisebb és legnagyobb távolságot meghatározó tényezőkre", in: {"alap-visszhang":["Miért nem mérhető akármilyen távolság?"],"ultrahang-hatarok":["Mi szabja meg a legkisebbet?","Mi szabja meg a legnagyobbat?"],"ultrahang-szamok":["A legkisebb távolság kiszámítása","A legnagyobb távolság az időablakból","A frekvencia kompromisszum"]} },
    { q: "geometriai elven működő lézeres távolságmérés módszerét", in: {"alap-lezer":["Az ujj, amelyik ugrál"],"lezer-haromszogeles":["Mitől háromszög?","Az elrendezés"],"lezer-hiba":["Az egyszerűsített elrendezés"]} },
    { q: "mérési hiba távolságfüggését", in: {"alap-lezer":["Miért pontatlanabb messze?"],"lezer-haromszogeles":["A folt nem egyenletesen mozog"],"lezer-hiba":["A hiba képlete","Honnan jön ez a képlet?"]} },
    { q: "analóg, digitális és kvázi digitális jelekkel történő információtovábbítást", in: {"alap-jelek":["Három módszer ugyanarra a számra"],"jel-analog-digitalis":["Analóg jel","Digitális jel"],"jel-kvazi":["Két szint, de az idő beszél","Frekvencia hordozza: FM-jel","Impulzusszélesség hordozza: PWM-jel"],"jelek-osszevetes":["Mi hordozza az információt?"]} },
    { q: "információt hordozó jellemzőkre", in: {"jelek-osszevetes":["Mi hordozza az információt?"]} },
    { q: "előnyeire és hátrányaira", in: {"alap-jelek":["Mi történik, ha zavar éri a vezetéket?"],"jelek-zajban":["A verseny"],"jelek-osszevetes":["Analóg: egyszerű, de érzékeny","Digitális: zajtűrő, de több kell hozzá","Kvázi digitális: zajtűrő és egyszerű, de időt kér"]} },
    { q: "*", in: {"felelet-vazlat":[""]} }
  ],
  "04": [
    { q: "PID-szabályozó felépítését és működési elvét blokkvázlat segítségével", in: {"alap-visszacsatolas":["Mit jelent a hiba?"],"pid-blokkvazlat":["A jel útja"],"pid-keplet":["A teljes képlet","Ahogy a mikrovezérlő számolja"],"felelet-vazlat":["1. PID: felépítés, működési elv"]} },
    { q: "arányos (P), integráló (I) és differenciáló (D) tagok szerepét", in: {"alap-harom-tag":["A három tanácsadó"],"p-tag":["A szabály"],"d-tag":["A szabály"],"i-tag":["A szabály"],"pid-osszevetes":["Ki nyer?"],"pid-keplet":["A teljes képlet"],"felelet-vazlat":["2. P, I, D: melyik mit figyel"]} },
    { q: "szabályozási folyamatra gyakorolt hatásukat", in: {"p-tag":["Mit látunk, ha a cél ugrik?","A P tag előnye és gyengéi"],"d-tag":["Hatása","Gyengéi"],"i-tag":["Hatása","Gyengéi"],"pid-osszevetes":["Ki nyer?"],"pid-keplet":["Miért marad hiba a P-szabályozónál?"],"pid-hangolas":["Mit csinál a három gomb?"],"felelet-vazlat":["3. P, I, D: hatás a szabályozásra"]} },
    { q: "pozíciószabályozott szervomotor működését", in: {"alap-szervo":["Mitől okos?"],"szervo-analog":["Két feszültség versenye"],"szervo-digitalis":["A réselt tárcsa","Referenciapont"],"szervo-kis":["Mi van a dobozban?"],"felelet-vazlat":["4. Pozíciószabályozott szervo: működés"]} },
    { q: "analóg és digitális megvalósítások jellemzőire és különbségeire", in: {"alap-szervo":["Kétféleképpen lehet elkészíteni"],"szervo-analog":["Két feszültség versenye"],"szervo-digitalis":["A réselt tárcsa","Referenciapont"],"szervo-kulonbseg":["Irány két jelből","Referenciapont vagy abszolút kódtárcsa","A két szervo összevetése"],"felelet-vazlat":["5. Analóg és digitális szervo"]} }
  ],
  "05": [
    { q: "számlálóelvű", in: {"alap-szamlalo":["A legtürelmesebb játékos"],"szamlalo-tipus":["A szereplők","Működés lépésről lépésre"]} },
    { q: "FLASH", in: {"alap-flash":["Tizenöt ember, egy pillanat"],"flash-tipus":["A szereplők","Működés lépésről lépésre"]} },
    { q: "fokozatos közelítés elvén működő (SAR)", in: {"alap-sar":["A mérleg és a négy súly"],"sar-tipus":["A szereplők","Működés lépésről lépésre"]} },
    { q: "átalakítók felépítését és működését blokkvázlatok segítségével", in: {"szamlalo-tipus":["A szereplők","Működés lépésről lépésre"],"flash-tipus":["A szereplők","Működés lépésről lépésre"],"sar-tipus":["A szereplők","Működés lépésről lépésre"]} },
    { q: "konverziós sebességét és felbontását meghatározó tényezőket", in: {"alapfogalmak":["Sebesség","Felbontás"],"szamlalo-tipus":["Mitől függ a konverziós idő?","Mitől függ a felbontás?"],"sar-tipus":["Mitől függ a konverziós idő és a felbontás?"],"flash-tipus":["Mitől függ a konverziós idő és a felbontás?"],"szamok":["Mekkora egy lépcső?","Mennyi idő kell?"],"korlatok":["Miért nem lehet akármilyen gyors az órajel?","Mennyi a valóban használható felbontás?"]} },
    { q: "működési jellemzőik, előnyeik, hátrányaik", in: {"alap-flash":["A három módszer egymás mellett"],"osszehasonlitas":["Sebesség","Felépítés","Értékelés"]} },
    { q: "alkalmazási lehetőségeik", in: {"osszehasonlitas":["Alkalmazás","Hogyan válassz?"]} },
    { q: "*", in: {"felelet-vazlat":["","1. Számlálóelvű átalakító (1. rajz)","2. FLASH átalakító (2. rajz)","3. Fokozatos közelítés, SAR (3. rajz)","4. A konverziós sebességet meghatározó tényezők","5. A felbontást meghatározó tényezők","6. Összehasonlítás"]} }
  ],
  "06": [
    { q: "soros és párhuzamos", in: {"soros-parhuzamos":["Egyetlen lámpával, nyolc jel"],"szinkron-aszinkron":["Soros és párhuzamos"]} },
    { q: "szinkron és aszinkron adatátvitel jellemzőit", in: {"orajel-alap":["Karmesterrel vagy karmester nélkül"],"szinkron-aszinkron":["Szinkron és aszinkron"]} },
    { q: "UART interfész felépítését", in: {"uart-felepites":["Egy titkár a processzornak","Blokkvázlat"]} },
    { q: "TX és RX vezetékek szerepét", in: {"osszekotes":["Három láb, három drót"],"uart-felepites":["Irányok"]} },
    { q: "két eszköz összekapcsolását blokkvázlat segítségével", in: {"osszekotes":["Három láb, három drót"],"uart-felepites":["Két eszköz összekapcsolása"]} },
    { q: "UART adatkeret felépítését", in: {"keret-alap":["Egy betű útja"],"adatkeret":["A négy szereplő","A formátum rövid jele"]} },
    { q: "START, STOP, adat- és paritásbitek szerepét", in: {"keret-alap":["Egy betű útja"],"adatkeret":["A négy szereplő","Paritásbit"]} },
    { q: "baud rate és a bitidő fogalmát", in: {"keret-alap":["Milyen gyorsan?"],"baud-bitido":["A tempó"]} },
    { q: "adatküldés és adatfogadás folyamatát", in: {"belso-ut":["A léptetőregiszter","Adatküldés","Adatfogadás"],"adas-vetel":["Adatküldés","Adatfogadás 9600 baudnál"]} },
    { q: "UART adó- és vevőegység működését blokkvázlat és idődiagram alapján", in: {"ado-egyseg":["A két asztal","A két jelzés"],"vevo-egyseg":["A szereplők","16-szoros túlmintavételezés","Idődiagram"]} },
    { q: "*", in: {"felelet-vazlat":["","1. Soros és párhuzamos adatátvitel","2. Szinkron és aszinkron adatátvitel","3. Az UART felépítése, TX és RX, két eszköz összekapcsolása","4. Az adatkeret","5. Baud rate és bitidő","6. Az adatküldés és az adóegység","7. Az adatfogadás és a vevőegység"]} }
  ],
  "07": [
    { q: "SPI kommunikáció működési elvét", in: {"spi-alapelv":["A játék"]} },
    { q: "szinkron soros adatátvitel", in: {"spi-alapelv":["Szinkron soros adatátvitel"],"spi-jelek":["Szinkron vagy aszinkron?"]} },
    { q: "master–slave kapcsolat jellemzőit", in: {"spi-alapelv":["Master–slave kapcsolat"]} },
    { q: "SPI interfész felépítését", in: {"negy-vezetek":["A négy feladat"]} },
    { q: "MOSI, MISO, SCK és SS jelek szerepét", in: {"negy-vezetek":["A négy feladat"],"spi-jelek":["A jelek"]} },
    { q: "full-duplex adatátvitel folyamatát", in: {"bajtcsere":["Nyolc ütés, nyolc csere"],"leptetoregiszter-gyuru":["A rajz"]} },
    { q: "léptetőregiszterek működését blokkvázlat segítségével", in: {"bajtcsere":["Nyolc ütés, nyolc csere"],"leptetoregiszter-gyuru":["A rajz"]} },
    { q: "SPI adatküldés és adatfogadás menetét", in: {"bajtcsere":["Egy átvitel menete"],"kuldes-fogadas":["Öt lépés"],"olvasas-kozombos-bajt":["A válasz késik egy bájtot"]} },
    { q: "több slave eszköz csatlakoztatásának lehetőségeit", in: {"tobb-slave-alap":["Két ötlet","1. Közvetlen eszközkiválasztás","2. Daisy-chain (láncba fűzés)"],"elonyok-hatranyok":["Közvetlen kiválasztás vagy daisy-chain"]} },
    { q: "közvetlen eszközkiválasztást", in: {"tobb-slave-alap":["1. Közvetlen eszközkiválasztás"],"kozvetlen-kivalasztas":["Egy csengő szól, a többi hallgat"]} },
    { q: "daisy-chain kialakítást kapcsolási blokkvázlatok alapján", in: {"tobb-slave-alap":["2. Daisy-chain (láncba fűzés)"],"daisy-chain":["Kézről kézre"]} },
    { q: "*", in: {"felelet-vazlat":["","1. Működési elv, szinkron soros adatátvitel, master–slave kapcsolat","2. Az interfész felépítése, a négy jel","3. Full-duplex átvitel, léptetőregiszterek","4. Az adatküldés és az adatfogadás menete","5. Több slave: közvetlen eszközkiválasztás","6. Több slave: daisy-chain"]} }
  ],
  "08": [
    { q: "I²C buszrendszer felépítését, működési elvét", in: {"felepites":["Az ötlet: mindenki ugyanazon a két vezetéken","A két vezeték"]} },
    { q: "master–slave kommunikáció jellemzőit", in: {"felepites":["Master és slave"],"sda-scl-topologia":["Master–slave és adó–vevő: két külön szerep"]} },
    { q: "SDA és SCL vezetékek szerepét", in: {"felepites":["A két vezeték"],"sda-scl-topologia":["Három szó az I²C-ről"]} },
    { q: "busztopológiát", in: {"sda-scl-topologia":["A topológia"]} },
    { q: "eszközcímzést", in: {"cimzes":["A címbájt","Hány eszköz fér el?"]} },
    { q: "több master alkalmazásának lehetőségét", in: {"tobb-master-alap":["Két master egyszerre: buszarbitráció"],"multi-master-arbitracio":["Aki nullát hall, elhallgat","A mi példánk","Két pontosítás"]} },
    { q: "open-drain kimenetek és a felhúzóellenállások működését kapcsolási vázlat alapján", in: {"kozos-vonal":["A trükk: HIGH-ra senki sem kapcsol"],"open-drain":["A kéz: egy N-csatornás FET","Vigyázat, fordítva jár","Huzalozott ÉS (wired-AND)"]} },
    { q: "START, STOP és REPEATED START feltételeket", in: {"start-stop":["Mikor válthat az adat?","A három különleges jel"]} },
    { q: "adatátvitel folyamatát", in: {"beszelgetes":["Mondatról mondatra"],"bajt-ack":["A kilencedik ütés"],"tranzakciok":["Két alapeset","Miért kell a REPEATED START?"]} },
    { q: "ACK/NACK nyugtázás működését idődiagram segítségével", in: {"beszelgetes":["Minden nyolc bit után visszajelzés","Ugyanez a vezetéken"],"bajt-ack":["A kilencedik ütés","Ki nyugtáz?","Mit jelenthet a NACK?"]} },
    { q: "buszarbitráció", in: {"tobb-master-alap":["Két master egyszerre: buszarbitráció"],"multi-master-arbitracio":["Aki nullát hall, elhallgat","A mi példánk","Két pontosítás"]} },
    { q: "órajelnyújtás", in: {"tobb-master-alap":["Lassú slave: órajelnyújtás"],"orajelnyujtas":["Megfogja a karmester pálcáját"]} },
    { q: "I²C busz fizikai korlátainak jellemzőit", in: {"tobb-master-alap":["Fizikai korlátok"],"fizikai-korlatok":["Gyors lefutás, lassú felfutás","A felhúzó megválasztása","Sebesség és távolság"]} },
    { q: "*", in: {"felelet-vazlat":["","1. Felépítés, működési elv, master–slave kommunikáció","2. SDA, SCL, busztopológia, eszközcímzés, több master","3. Open-drain kimenet és felhúzó ellenállás","4. START, STOP, REPEATED START","5. Az adatátvitel folyamata, ACK/NACK","6. Buszarbitráció","7. Órajelnyújtás","8. Fizikai korlátok"]} }
  ],
  "09": [
    { q: "digitális áramköri kimenetek típusait és működésüket kapcsolási vázlatok alapján", in: {"ket-kapcsolo":["Két kapcsoló, semmi más"],"kimeneti-fokozatok":["A négy kimenettípus"]} },
    { q: "totem-pole", in: {"totem-pole":["A kapcsolás"]} },
    { q: "tri-state", in: {"tri-state":["Egy kimenet, amely el tud hallgatni","Mire jó, és mire kell figyelni?"]} },
    { q: "open-collector és open-drain kialakításokra", in: {"open-collector-drain":["Csak az alsó tranzisztor marad","Huzalozott ÉS"]} },
    { q: "TTL és CMOS logikai szinteket", in: {"szintek-alap":["Nem mindenki ugyanazt a sávot használja"],"logikai-szintek":["A két család","3,3 V-os eszközök"]} },
    { q: "bemeneti és kimeneti feszültségtartományokat (VOH, VOL, VIH, VIL)", in: {"szintek-alap":["Ígéret és elvárás"],"logikai-szintek":["A négy határ"]} },
    { q: "logikai szintek kompatibilitásának feltételeit", in: {"zajtavolsag-kompatibilitas":["A három kérdés","Az öt tipikus eset"]} },
    { q: "tiltott feszültségtartomány", in: {"zajos-jel-alap":["A gond: a jel remeg a határon"],"schmitt-trigger":["Tiltott feszültségtartomány"]} },
    { q: "jelváltozási idők", in: {"zajos-jel-alap":["A gond: a jel remeg a határon"],"schmitt-trigger":["Jelváltozási idők"]} },
    { q: "Schmitt-trigger szerepét", in: {"zajos-jel-alap":["A megoldás ott van a fűtésben"],"schmitt-trigger":["Schmitt-trigger"]} },
    { q: "egyirányú jelszintillesztés megvalósítását", in: {"szintillesztes-alap":["A tolmács","Egyirányú jelszintillesztés"]} },
    { q: "feszültségosztós", in: {"szintillesztes-oszto":["Az ötlet: osszuk el a feszültséget","Mit tud, és mit nem?"]} },
    { q: "tranzisztoros", in: {"szintillesztes-tranzisztor":["Az ötlet: a gyenge jel csak kapcsol","Működés NPN tranzisztorral","Tulajdonságok"]} },
    { q: "Zener-diódás kapcsolásokkal", in: {"szintillesztes-zener":["A dióda és a Zener"]} },
    { q: "kétirányú MOSFET-alapú jelszintillesztés működését kapcsolási rajz alapján", in: {"szintillesztes-alap":["Kétirányú jelszintillesztés"],"ketiranyu-mosfet":["A kapcsolás","A három állapot"]} },
    { q: "*", in: {"felelet-vazlat":["","1. A digitális kimenetek típusai és működésük","2. TTL és CMOS szintek, feszültségtartományok","3. A kompatibilitás feltételei","4. Tiltott feszültségtartomány, jelváltozási idők, Schmitt-trigger","5. Egyirányú jelszintillesztés","6. Kétirányú MOSFET-alapú jelszintillesztés"]} }
  ],
  "10": [
    { q: "CAN buszrendszer fizikai felépítését és működési elvét", in: {"attekintes":["A megoldás: egyetlen közös vezetékpár","Egy csomópont három része"]} },
    { q: "CAN controller és a CAN transceiver szerepét blokkvázlat segítségével", in: {"attekintes":["Egy csomópont három része"],"blokkvazlat":["Ki mit csinál?","A két vonal köztük"]} },
    { q: "differenciális jelátvitel működését", in: {"ket-vezetek-alap":["Két összesodort vezeték","Miért jó a különbség?"],"differencialis":["A két vezeték feszültsége","Miért esik ki a zaj?"]} },
    { q: "domináns és recesszív logikai állapotokat és a hozzájuk tartozó jelalakokat", in: {"ket-vezetek-alap":["A két állapot"],"differencialis":["A két vezeték feszültsége","Huzalozott ÉS"]} },
    { q: "CAN busztopológiát", in: {"vonal-alap":["Egyetlen hosszú vonal"],"topologia":["A vonal szabályai"]} },
    { q: "lezáróellenállások szerepét", in: {"vonal-alap":["Mire való a lezáróellenállás?"],"topologia":["A vonal szabályai"]} },
    { q: "kommunikációs sebesség és a vezetékhossz kapcsolatát", in: {"vonal-alap":["Hosszabb busz, lassabb adás"],"topologia":["Sebesség és hossz"],"sebesseg-hossz":["Miért függ a sebesség a hossztól?"]} },
    { q: "CAN adatkeret felépítését", in: {"keret-alap":["Mi van a borítékon?"],"adatkeret":["A hét mező"]} },
    { q: "szabványos és kiterjesztett azonosítókat", in: {"keret-alap":["Szabványos és kiterjesztett azonosító"],"azonositok":["Rövid és hosszú"]} },
    { q: "adatkeret egyes mezőinek szerepét", in: {"adatkeret":["A hét mező"]} },
    { q: "prioritásalapú buszarbitráció működését", in: {"verseny-alap":["Ketten egyszerre kezdenek"],"arbitracio":["A szabály","Példa három csomóponttal","Következmények"]} },
    { q: "CRC és ACK szerepét", in: {"crc-ack":["CRC: megsérült-e a keret?","ACK: vette-e valaki hibátlanul?","Mit bizonyít a nyugta?"]} },
    { q: "hibakeretek", in: {"verseny-alap":["Hiba: hibakeret"],"hibakeret":["Az öt hibatípus","A hibakeret felépítése","Mikor indul?","Aktív és passzív hibajelző"]} },
    { q: "túlterhelési keretek jellemzőit", in: {"verseny-alap":["Túlterhelés: „várjatok egy kicsit”"],"tulterheles":["Időkérés két keret között","Hibakeret és túlterhelési keret"]} },
    { q: "*", in: {"felelet-vazlat":["","1. Fizikai felépítés és működési elv","2. Controller és transceiver","3. Differenciális jelátvitel, domináns és recesszív állapot","4. Topológia, lezárás, sebesség és hossz","5. Az adatkeret, a mezők és az azonosítók","6. Prioritásalapú buszarbitráció","7. CRC és ACK","8. Hibakeret és túlterhelési keret"]} }
  ],
  "11": [
    { q: "Internet of Things (IoT) fogalmát", in: {"alap-mi-az-iot":["Tárgyak, amelyek maguktól beszélnek"],"definiciok":["Három nézőpont"]} },
    { q: "alapvető jellemzőit", in: {"jellemzok":["Alapvető jellemzők"]} },
    { q: "legfontosabb alkalmazási területeit", in: {"alap-teruletek":["Ugyanaz az ötlet, hét helyen"],"alkalmazasi-teruletek":["Kilenc terület, négy minta"]} },
    { q: "IoT-rendszer referenciaarchitektúráját", in: {"referencia-architektura":["A négy elem"]} },
    { q: "végberendezések (Devices), az átjárók (Gateways), az IoT-platformok (Platforms) és az alkalmazások (Applications) szerepére", in: {"referencia-architektura":["A négy elem"]} },
    { q: "egyes rétegek feladatait, kapcsolatait", in: {"retegek-kapcsolatai":["A négy réteg feladatai","Felelősségek szétosztása és együttműködés"]} },
    { q: "adatgyűjtés, az adatfeldolgozás és a vezérlés folyamatát", in: {"alap-lanc":["Az alapkör"],"adatfolyam":["Három szakasz","1. Adatgyűjtés (mérés)","2. Adatfeldolgozás (kiértékelés)","3. Vezérlés (beavatkozás)"]} },
    { q: "*", in: {"felelet-vazlat":[""]} }
  ],
  "12": [
    { q: "energiaellátásának lehetséges megoldásait", in: {"alap-miert-energia":["Három út az energiához"],"energiaforrasok":["Két csoport","1. Klasszikus energiaforrások","2. Energia-betakarítás (energy harvesting)"]} },
    { q: "hagyományos vezetékes táplálást", in: {"energiaforrasok":["1. Klasszikus energiaforrások"]} },
    { q: "primer elemeket", in: {"primer-akkumulator":["","Primer elem: egyszer használható"]} },
    { q: "újratölthető akkumulátorokat", in: {"primer-akkumulator":["","Újratölthető akkumulátor"]} },
    { q: "akkumulátoros energiaellátás legfontosabb jellemzőit", in: {"primer-akkumulator":["Az akkumulátoros ellátás jellemzői","Meddig bírja az eszköz?"],"tarolas-szempontok":["A hat szempont"]} },
    { q: "energiasűrűség (energy density) és a teljesítménysűrűség (power density) fogalmára és jelentőségére", in: {"alap-tarolas":["Két külön kérdés"],"energia-teljesitmenysuruseg":["Két sűrűség","Miért számít mindkettő?"]} },
    { q: "energia-betakarítás (energy harvesting) alapelvét", in: {"alap-betakaritas":["Energia ott, ahol változás van"],"betakaritas-definicio":["A kulcsszó: állapotváltozás"]} },
    { q: "lehetséges energiaforrásait", in: {"energiaforrasok":["2. Energia-betakarítás (energy harvesting)"],"betakaritas-lehetosegek-korlatok":["Mely forrás mekkora teljesítményt ad?"]} },
    { q: "alkalmazási lehetőségeit és korlátait az IoT-rendszerekben", in: {"betakaritas-lehetosegek-korlatok":["Lehetőségek","Korlátok"]} },
    { q: "*", in: {"felelet-vazlat":[""]} }
  ],
  "13": [
    { q: "legfontosabb szempontokat", in: {"alap-kompromisszum":["Három kívánság, két találat"],"tervezesi-szempontok":["A kérdőív","1. Műszaki kérdések","2. Energiaigény","3. Hibalehetőségek, karbantartási igény","4. Költségek – teljes birtoklási költség (TCO)","5. Kockázati és jogi kérdések","Megbízhatóság","Topológia"]} },
    { q: "hatótávolságra, az adatátviteli sebességre, az energiafogyasztásra, a késleltetésre, a megbízhatóságra és a hálózati topológiára", in: {"alap-kompromisszum":["Három kívánság, két találat"],"tervezesi-szempontok":["1. Műszaki kérdések","2. Energiaigény","Megbízhatóság","Topológia"]} },
    { q: "csoportosítását hatótávolság szerint", in: {"alap-csoportok":["Három kör"],"hatotav-terkep":["Két tengely"]} },
    { q: "PAN, LAN és WAN hálózatokra", in: {"alap-csoportok":["Három kör"],"technologiak-csoportonkent":["A névsor"]} },
    { q: "technológiacsoportok jellemzőit", in: {"osszehasonlitas":["A nagy táblázat","Csoportok szerinti összevetés"]} },
    { q: "energiaigényét", in: {"osszehasonlitas":["Energiaigény"]} },
    { q: "tipikus IoT-alkalmazási területeit", in: {"osszehasonlitas":["Tipikus alkalmazások"]} },
    { q: "*", in: {"felelet-vazlat":[""]} }
  ],
  "14": [
    { q: "MQTT protokoll célját", in: {"alap-miert-uzenetkuldes":["A folyton kérdezősködő"],"halado-mqtt-jellemzok":["A legrosszabb vonalra tervezve"]} },
    { q: "alapvető jellemzőit és működési elvét", in: {"halado-mqtt-jellemzok":["Alapvető jellemzők","Az MQTT legfontosabb szolgáltatásai"]} },
    { q: "publish/subscribe kommunikációs modellt", in: {"alap-kozvetito":["A hirdetőtábla"]} },
    { q: "broker, a publisher és a subscriber szerepét", in: {"halado-szereplok":["A három szerep"]} },
    { q: "topicok alkalmazását az üzenetek továbbításában", in: {"alap-topic":["A cím, mint egy mappa"],"halado-szereplok":["A szűrés három fajtája","Egy topicstruktúra a gyakorlatban"]} },
    { q: "QoS-szintek jelentőségére", in: {"halado-qos":["Három szint"]} },
    { q: "kapcsolatkezelés", in: {"intenziv-kapcsolatkezeles":["A kapcsolat élete","Keep-alive","Last Will (utolsó akarat, Last Will and Testament, LWT)","Retained (megőrzött) üzenet","Munkamenet (session) és állapotai az MQTT 5-ben"]} },
    { q: "üzenetkézbesítés megbízhatósági kérdéseire", in: {"halado-qos":["Három szint"],"intenziv-megbizhatosag-biztonsag":["Mitől megbízható a kézbesítés?"]} },
    { q: "hitelesítésre, a hozzáférés-szabályozásra és a titkosított kommunikációra", in: {"intenziv-megbizhatosag-biztonsag":["Biztonság"]} },
    { q: "tipikus IoT-alkalmazási eseteit", in: {"intenziv-alkalmazasok":["Öt tipikus helyzet"]} },
    { q: "*", in: {"felelet-vazlat":[""]} }
  ],
  "15": [
    { q: "Bluetooth és a Bluetooth Low Energy (BLE) technológiák alapvető jellemzőit", in: {"alap-mire-valo":["Két testvér, két természet"],"alap-harom-fajta":["Három fajta eszköz"],"halado-verziok":["A verziók"]} },
    { q: "működési elveit", in: {"alap-hirdet-kapcsolodik":["A piaci árus"]} },
    { q: "alkalmazási területeit", in: {"alap-mire-valo":["Két testvér, két természet"]} },
    { q: "BLE protokollarchitektúrájának főbb elemeit", in: {"halado-protokollverem":["A csomagolás"]} },
    { q: "protokollok és profilok szerepét", in: {"halado-protokoll-profil":["Mi a különbség?"]} },
    { q: "Generic Access Profile (GAP) feladatait", in: {"halado-gap":["Négy dolog, amit a GAP leír","A négy szerep","Üzemmódok","Eljárások"]} },
    { q: "eszközök felfedezésére, a hirdetésre (advertising) és a kapcsolatfelépítésre", in: {"alap-hirdet-kapcsolodik":["A piaci árus"],"halado-gap":["Eljárások"],"intenziv-link-layer":["Ki kicsoda melyik szinten?"]} },
    { q: "Generic Attribute Profile (GATT) működését", in: {"intenziv-gatt":["A fiókos szekrény","Attribútumok és UUID"]} },
    { q: "service, characteristic és descriptor fogalmát", in: {"intenziv-gatt":["Attribútum-hierarchia"]} },
    { q: "adatok olvasásának, írásának", in: {"intenziv-olvas-ir-ertesit":["Olvasás és írás"]} },
    { q: "értesítések (notifications) használatának lehetőségeit", in: {"intenziv-olvas-ir-ertesit":["Értesítés (notification)"]} },
    { q: "*", in: {"felelet-vazlat":[""]} }
  ],
  "16": [
    { q: "ipari robotok alaptípusait kinematikai felépítés szerint", in: {"alap-tipusok-1":["","Descartes: három csúszó csukló","Hengerkoordinátás: fordul, emel, kinyúl","Gömbkoordinátás: fordul, dönti a karját, kinyúl"],"alap-tipusok-2":["SCARA: gyors kar vízszintes síkban","Antropomorf: az emberi karhoz hasonló","Delta: három kar egy kis lapon","Négytengelyes palettázó"],"kinematikai-lanc":["","Soros vagy párhuzamos?","A csuklóképlet leolvasása"],"harom-tengelyes":["","Descartes (lineáris, portál): TTT","Hengerkoordinátás: RTT","Gömbkoordinátás (polár): RRT"],"scara-antropomorf":["SCARA: RRTR vagy RRRT","Antropomorf (csuklós) kar: RRRRRR"],"delta-osszehasonlitas":["Delta robot","Négytengelyes palettázó robot","Felépítés és munkatér"]} },
    { q: "tipikus alkalmazási területeit", in: {"alap-valasztas":["Tipikus alkalmazások egy helyen"],"harom-tengelyes":["Descartes (lineáris, portál): TTT","Hengerkoordinátás: RTT","Gömbkoordinátás (polár): RRT"],"scara-antropomorf":["SCARA: RRTR vagy RRRT","Antropomorf (csuklós) kar: RRRRRR"],"delta-osszehasonlitas":["Delta robot","Négytengelyes palettázó robot"]} },
    { q: "robotválasztás szempontjait", in: {"alap-valasztas":["A robotválasztás szempontjai"],"szempontok":["1. Gazdaságosság","2. Mozgásképesség","3. Sebesség, termelékenység","4. Munkatér mérete és alakja","5. Teherbírás (payload)","6. Pontosság: kétféle van","7. Környezet és rögzítés","8. Biztonság","9. Egyéb funkciók"]} },
    { q: "megfelelő felépítésű robotkar megválasztásának módszerét", in: {"alap-valasztas":["","A módszer három kérdése"],"modszer":[""],"peldak":["A választás menete lépésről lépésre"]} },
    { q: "*", in: {"felelet-vazlat":["","1. Bevezetés: alapfogalmak","2. Alaptípusok kinematikai felépítés szerint, tipikus alkalmazással","3. A robotválasztás szempontjai","4. A megfelelő felépítésű robotkar megválasztásának módszere"]} }
  ],
  "17": [
    { q: "robotcsukló egyszerűsített dinamikai modelljét", in: {"alap-rugo-csillapito":["A robotcsukló egyszerűsített dinamikai modellje"],"modell-pd":["","Az erők"],"mozgasegyenlet":["Felírás","Normálalak"]} },
    { q: "PD és PID szabályozó elvi működését", in: {"alap-rugo-csillapito":["Mi köze ehhez a szabályozónak?"],"modell-pd":["Mit csinál a csillapítás?"],"mozgasegyenlet":["A gyökök döntenek"],"torveny-hangolas":["A teljes PID-törvény"]} },
    { q: "rendszer energetikai viszonyait", in: {"alap-energia-surlodas":["Energetikai viszonyok: miért leng, és mitől áll meg?"],"energia":["","Csak rugóval: az összeg állandó","Csillapítóval: az összeg fogy"],"torveny-hangolas":["Energiamérleg képlettel"]} },
    { q: "száraz súrlódás hatását", in: {"alap-energia-surlodas":["A száraz súrlódás hatása"],"surlodas-i-tag":["Miben más, mint a csillapító?","A maradó hiba"],"torveny-hangolas":["A száraz súrlódás képlete"]} },
    { q: "annak kiküszöbölését", in: {"alap-energia-surlodas":["Hogyan küszöböljük ki? Az I taggal"],"surlodas-i-tag":["A megoldás: I tag","Más módszerek"]} },
    { q: "motortípusokat", in: {"alap-hajtas":["Milyen motorok jöhetnek szóba?"],"motorok":["","Kefés egyenáramú (DC) motor","Léptetőmotor","Kefe nélküli motor: BLDC és PMSM","Aszinkron motor","Összehasonlítás","Szervomotor"]} },
    { q: "útmérő rendszereket", in: {"alap-hajtas":["Útmérő rendszerek"],"utmeres":["","Három felosztás","Inkrementális enkóder két csatornával","Referenciafelvétel"]} },
    { q: "H-híd működését", in: {"alap-hid-pwm":["Irány: a H-híd"],"h-hid-pwm":["A H-híd működése"],"hajtas-keplettel":["A H-híd kényes pontjai"]} },
    { q: "impulzus szélesség modulációt", in: {"alap-hid-pwm":["Sebesség: gyors ki-be kapcsolgatás"],"h-hid-pwm":["Impulzusszélesség-moduláció (PWM, pulse width modulation)"]} },
    { q: "*", in: {"felelet-vazlat":["","1. A robotcsukló egyszerűsített dinamikai modellje (1. rajz)","2. A PD és a PID elvi működése (2. rajz)","3. Energetikai viszonyok","4. Száraz súrlódás és kiküszöbölése","5. Motortípusok","6. Útmérő rendszerek","7. A H-híd működése (3. rajz)","8. Impulzusszélesség-moduláció (4. rajz)"]} }
  ],
  "18": [
    { q: "ipari robotok programozásának alapvető módszereit", in: {"alap-tanitas":["Három módja van a tanításnak"],"online-modszerek":["","Betanító pultos programozás (teach-in)","Kézi vezetés (lead-through, playback)"],"szoveges-offline-vegyes":["Szöveges programozás","Offline, szimulációs programozás","Vegyes (hibrid) módszer"]} },
    { q: "bázis-, szerszám- (TCP) és felhasználói koordinátarendszerek szerepét", in: {"alap-harom-keret":["Láb, kéz, asztal"],"keretek":["Hol van, mi mozdítja el, mire jó?"],"asztal-elmozdul":["Honnan mértél?","További előny: több azonos munkahely","Mire nem jó?"]} },
    { q: "a TCP és a terhelési adatok beállításának jelentőségét", in: {"alap-tcp-teher":["","1. Hol van a szerszám csúcsa? (TCP-beállítás)","2. Milyen nehéz, és hol a súlya? (terhelési adatok)"],"tcp-teher-adatok":["TCP-beállítás: hat szám","Terhelési adatok (Payload): három dolog"],"tcp-bemeres":["","1. út: megadás számokkal","2. út: bemérés több ponttal"],"tcp-hiba":["Miért fontos a mozgásoknál?","Mekkora a hiba?"],"terhelesi-adatok":["Mire használja a vezérlő?","A súlypont távolsága is számít","Mi történik hibás adatnál?","Átváltás megfogáskor"]} },
    { q: "*", in: {"felelet-vazlat":["","1. Az ipari robotok programozásának alapvető módszerei","2. A bázis-, szerszám- (TCP) és felhasználói koordinátarendszer szerepe","3. A TCP beállításának jelentősége","4. A terhelési adatok beállításának jelentősége"]} }
  ],
  "19": [
    { q: "csukló-, lineáris és körinterpolációs robotmozgások közötti különbségeket", in: {"alap-harom-ut":["Három mód A-ból B-be","A nevük"],"csuklomozgas":["","Mit interpolál?","Hogyan működik, lépésenként?","Szinkron csuklómozgás","Röviden"],"ut-nem-egyenes":["","Két dolog, amit külön kell választani"],"linearis-mozgas":["","Mit interpolál?","Hogyan működik, lépésenként?","Röviden"],"kormozgas":["","Három pont","Röviden"],"osszevetes-valasztas":[""]} },
    { q: "mozgásutasítások legfontosabb paramétereit", in: {"alap-parameterek":["Hat kérdés"],"parameterek":["1. Mozgástípus","2. Célpont","3. Sebesség","4. Gyorsulás","5. Pontos megállás vagy átsimítás","6. Szerszám (TCP)","7. Felhasználói keret"]} },
    { q: "mozgástípusok gyakorlati alkalmazási lehetőségeit", in: {"alap-mire-jo":["Számít az út?"],"alkalmazasok":["","Átrakási feladat (pick-and-place)"],"osszevetes-valasztas":["A választás menete"]} },
    { q: "*", in: {"felelet-vazlat":["","1. A csukló-, lineáris és körinterpolációs robotmozgások közötti különbségek","2. A mozgásutasítások legfontosabb paraméterei","3. Az egyes mozgástípusok gyakorlati alkalmazási lehetőségei"]} }
  ],
  "20": [
    { q: "pick-and-place feladat programozásának lépéseit", in: {"elokeszites":["A feladat","1. A feladat elemzése és a megfogó","2. TCP: [0; 0; 100; 0; 0; 0]","3. Terhelési adatok (Payload)","4. Melyik keretben adjuk meg a pontokat?"],"program-lepesei":["Két mozgás, egy minta","Felkészülés","Felvétel","Lerakás"],"beallitasok":["A két mozgás beállításai"]} },
    { q: "robotpozíciók meghatározására", in: {"alap-pontok":["Az öt pont"],"robotpoziciok":["A póz hat szám","Az öt pont a feladatban","Három mód a megadásra","Eltolás: Base-ben +100, szerszámkeretben −100"]} },
    { q: "megközelítési és eltávolodási mozgásokra", in: {"alap-pontok":["Miért kell a megközelítési pont?","Kétféle mozgás"],"megkozelites":["Miért lineáris a le és a fel?","Miért csuklómozgás a két hely között?","Milyen magas legyen a megközelítési pont?"]} },
    { q: "megfogó vezérlésére", in: {"alap-megfogo":["Zár, vár, indul","Honnan tudja a robot, hogy megvan a tárgy?"],"megfogo-vezerlese":["Mindig ebben a sorrendben","1. Kapcsolás digitális kimenettel","2. Várakozás","3. Terhelésváltás"]} },
    { q: "biztonságos végrehajtás szempontjaira", in: {"alap-biztonsag":["Három kérdés","1. Mi védi az embert?","2. Mi véd az ütközéstől?","3. Mi történik, ha valami nem sikerül?"],"biztonsag":["1. A cella biztonsága","2. A program biztonsága","3. A megfogó biztonsága","A program kipróbálása lépésről lépésre"],"hibakezeles":["A négy tipikus baj","Négy szabály"]} },
    { q: "*", in: {"felelet-vazlat":["","1. Az ipari robottal megvalósított pick-and-place feladat programozásának lépései","2. A robotpozíciók meghatározása","3. Megközelítési és eltávolodási mozgások","4. A megfogó vezérlése","5. A biztonságos végrehajtás szempontjai"]} }
  ]
};
