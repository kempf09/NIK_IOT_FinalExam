// Official exam topic list (tételsor), IoT, beágyazott rendszerek és robotika specializáció, 2026/27/1.
// `module: true` means topics/tNN.js exists and is loaded by the site.
window.SYLLABUS = {
  "term": "2026/27/1",
  "subjects": [
    {
      "id": "bes",
      "code": "NKXBE1HBNF",
      "title": "Beágyazott és érzékelőalapú rendszerek",
      "topics": [
        1,
        2,
        3,
        4,
        5
      ]
    },
    {
      "id": "bep",
      "code": "NKXBP1HBNF",
      "title": "Beágyazott eszközök programozása, kommunikációs protokollok",
      "topics": [
        6,
        7,
        8,
        9,
        10
      ]
    },
    {
      "id": "iot",
      "code": "NKXSI1HBNF",
      "title": "Szenzorhálózatok, IoT rendszerek",
      "topics": [
        11,
        12,
        13,
        14,
        15
      ]
    },
    {
      "id": "rob",
      "code": "NBXRT1HBNF",
      "title": "Robottechnika alapjai",
      "topics": [
        16,
        17,
        18,
        19,
        20
      ]
    }
  ],
  "topics": [
    {
      "id": "01",
      "n": 1,
      "subject": "bes",
      "title": "Szenzorok csoportosítása, hőmérsékletmérés, mérőhíd",
      "prompt": "Csoportosítsa a számítógéphez kapcsolható szenzorokat működési elvük és kialakításuk szerint (passzív, aktív, hagyományos és intelligens szenzorok)! Magyarázza el az egyes kategóriák jellemzőit, és mutasson be gyakorlati példákat! Tekintse át a hőmérsékletmérés különböző megoldásait, különös tekintettel a termisztorokra, a félvezetős hőmérőkre, a kontakthőmérőkre és a termoelemekre! Mutassa be a mérőhíd működési elvét, valamint a hídkapcsolással megvalósítható hőmérséklet-kompenzáció módszerét!",
      "module": false
    },
    {
      "id": "02",
      "n": 2,
      "subject": "bes",
      "title": "Fényérzékelők, EM spektrum, radar és Doppler",
      "prompt": "Mutassa be a fény mérésére alkalmazható érzékelőket (fotocella, fotoellenállás, félvezetős fényérzékelők), valamint az emberi szem által érzékelhető fény hullámhossztartományát! Szemléltesse az elektromágneses spektrum felépítését, jelölje meg a legfontosabb sugárzási tartományokat, és jellemezze azok tulajdonságait! Magyarázza el a rádiófrekvenciás (radaralapú) távolságmérés működési elvét, továbbá a Doppler-effektuson alapuló sebességmérés módszerét!",
      "module": false
    },
    {
      "id": "03",
      "n": 3,
      "subject": "bes",
      "title": "Ultrahangos és lézeres távolságmérés, jelátvitel",
      "prompt": "Mutassa be az ultrahangos távolságmérés működési elvét, különös tekintettel a mérhető legkisebb és legnagyobb távolságot meghatározó tényezőkre! Magyarázza el a geometriai elven működő lézeres távolságmérés módszerét, és indokolja a mérési hiba távolságfüggését! Hasonlítsa össze az analóg, digitális és kvázi digitális jelekkel történő információtovábbítást! Térjen ki az információt hordozó jellemzőkre, valamint az egyes megoldások előnyeire és hátrányaira!",
      "module": false
    },
    {
      "id": "04",
      "n": 4,
      "subject": "bes",
      "title": "PID-szabályozó és szervomotor",
      "prompt": "Ismertesse a PID-szabályozó felépítését és működési elvét blokkvázlat segítségével! Magyarázza el az arányos (P), integráló (I) és differenciáló (D) tagok szerepét, valamint a szabályozási folyamatra gyakorolt hatásukat! Mutassa be egy tipikus pozíciószabályozott szervomotor működését, kitérve az analóg és digitális megvalósítások jellemzőire és különbségeire!",
      "module": false
    },
    {
      "id": "05",
      "n": 5,
      "subject": "bes",
      "title": "A/D átalakítók: számláló, FLASH, SAR",
      "prompt": "Mutassa be a számlálóelvű, a FLASH és a fokozatos közelítés elvén működő (SAR) analóg–digitális átalakítók felépítését és működését blokkvázlatok segítségével! Magyarázza el az egyes megoldások konverziós sebességét és felbontását meghatározó tényezőket! Hasonlítsa össze az átalakítási eljárásokat működési jellemzőik, előnyeik, hátrányaik és alkalmazási lehetőségeik alapján!",
      "module": false
    },
    {
      "id": "06",
      "n": 6,
      "subject": "bep",
      "title": "Soros és párhuzamos átvitel, UART",
      "prompt": "Ismertesse a soros és párhuzamos, valamint a szinkron és aszinkron adatátvitel jellemzőit! Mutassa be az UART interfész felépítését, a TX és RX vezetékek szerepét, valamint két eszköz összekapcsolását blokkvázlat segítségével! Ismertesse az UART adatkeret felépítését, a START, STOP, adat- és paritásbitek szerepét, továbbá a baud rate és a bitidő fogalmát! Mutassa be az adatküldés és adatfogadás folyamatát, valamint az UART adó- és vevőegység működését blokkvázlat és idődiagram alapján!",
      "module": false
    },
    {
      "id": "07",
      "n": 7,
      "subject": "bep",
      "title": "SPI",
      "prompt": "Ismertesse az SPI kommunikáció működési elvét, a szinkron soros adatátvitel és a master–slave kapcsolat jellemzőit! Mutassa be az SPI interfész felépítését, a MOSI, MISO, SCK és SS jelek szerepét! Ismertesse a full-duplex adatátvitel folyamatát és a léptetőregiszterek működését blokkvázlat segítségével! Mutassa be az SPI adatküldés és adatfogadás menetét, valamint több slave eszköz csatlakoztatásának lehetőségeit, a közvetlen eszközkiválasztást és a daisy-chain kialakítást kapcsolási blokkvázlatok alapján!",
      "module": false
    },
    {
      "id": "08",
      "n": 8,
      "subject": "bep",
      "title": "I²C busz",
      "prompt": "Ismertesse az I²C buszrendszer felépítését, működési elvét és a master–slave kommunikáció jellemzőit! Mutassa be az SDA és SCL vezetékek szerepét, a busztopológiát, az eszközcímzést és a több master alkalmazásának lehetőségét! Ismertesse az open-drain kimenetek és a felhúzóellenállások működését kapcsolási vázlat alapján! Mutassa be a START, STOP és REPEATED START feltételeket, az adatátvitel folyamatát és az ACK/NACK nyugtázás működését idődiagram segítségével! Ismertesse a buszarbitráció, az órajelnyújtás és az I²C busz fizikai korlátainak jellemzőit!",
      "module": false
    },
    {
      "id": "09",
      "n": 9,
      "subject": "bep",
      "title": "Digitális kimenetek, logikai szintek, szintillesztés",
      "prompt": "Ismertesse a digitális áramköri kimenetek típusait és működésüket kapcsolási vázlatok alapján, különös tekintettel a totem-pole, tri-state, open-collector és open-drain kialakításokra! Mutassa be a TTL és CMOS logikai szinteket, a bemeneti és kimeneti feszültségtartományokat (VOH, VOL, VIH, VIL), valamint a logikai szintek kompatibilitásának feltételeit! Ismertesse a tiltott feszültségtartomány, a jelváltozási idők és a Schmitt-trigger szerepét! Mutassa be az egyirányú jelszintillesztés megvalósítását feszültségosztós, tranzisztoros és Zener-diódás kapcsolásokkal, valamint a kétirányú MOSFET-alapú jelszintillesztés működését kapcsolási rajz alapján!",
      "module": false
    },
    {
      "id": "10",
      "n": 10,
      "subject": "bep",
      "title": "CAN busz",
      "prompt": "Ismertesse a CAN buszrendszer fizikai felépítését és működési elvét, valamint a CAN controller és a CAN transceiver szerepét blokkvázlat segítségével! Mutassa be a differenciális jelátvitel működését, a domináns és recesszív logikai állapotokat és a hozzájuk tartozó jelalakokat! Ismertesse a CAN busztopológiát, a lezáróellenállások szerepét, valamint a kommunikációs sebesség és a vezetékhossz kapcsolatát! Mutassa be a CAN adatkeret felépítését, a szabványos és kiterjesztett azonosítókat, valamint az adatkeret egyes mezőinek szerepét! Ismertesse a prioritásalapú buszarbitráció működését, a CRC és ACK szerepét, továbbá a hibakeretek és túlterhelési keretek jellemzőit!",
      "module": false
    },
    {
      "id": "11",
      "n": 11,
      "subject": "iot",
      "title": "IoT fogalma és referenciaarchitektúra",
      "prompt": "Ismertesse az Internet of Things (IoT) fogalmát, alapvető jellemzőit és legfontosabb alkalmazási területeit. Mutassa be egy általános IoT-rendszer referenciaarchitektúráját, különös tekintettel a végberendezések (Devices), az átjárók (Gateways), az IoT-platformok (Platforms) és az alkalmazások (Applications) szerepére. Ismertesse az egyes rétegek feladatait, kapcsolatait, valamint az adatgyűjtés, az adatfeldolgozás és a vezérlés folyamatát.",
      "module": false
    },
    {
      "id": "12",
      "n": 12,
      "subject": "iot",
      "title": "IoT energiaellátás, energy harvesting",
      "prompt": "Mutassa be az IoT-végberendezések energiaellátásának lehetséges megoldásait, beleértve a hagyományos vezetékes táplálást, a primer elemeket és az újratölthető akkumulátorokat. Ismertesse az akkumulátoros energiaellátás legfontosabb jellemzőit, különös tekintettel az energiasűrűség (energy density) és a teljesítménysűrűség (power density) fogalmára és jelentőségére. Mutassa be az energia-betakarítás (energy harvesting) alapelvét, lehetséges energiaforrásait, valamint az ilyen megoldások alkalmazási lehetőségeit és korlátait az IoT-rendszerekben.",
      "module": false
    },
    {
      "id": "13",
      "n": 13,
      "subject": "iot",
      "title": "IoT kommunikáció tervezése, PAN/LAN/WAN",
      "prompt": "Ismertesse az IoT-rendszerek kommunikációjának tervezése során figyelembe veendő legfontosabb szempontokat, különös tekintettel a hatótávolságra, az adatátviteli sebességre, az energiafogyasztásra, a késleltetésre, a megbízhatóságra és a hálózati topológiára. Mutassa be a vezeték nélküli kommunikációs technológiák csoportosítását hatótávolság szerint, különös tekintettel a PAN, LAN és WAN hálózatokra. Hasonlítsa össze az egyes technológiacsoportok jellemzőit, energiaigényét és tipikus IoT-alkalmazási területeit.",
      "module": false
    },
    {
      "id": "14",
      "n": 14,
      "subject": "iot",
      "title": "MQTT",
      "prompt": "Ismertesse az MQTT protokoll célját, alapvető jellemzőit és működési elvét. Mutassa be a publish/subscribe kommunikációs modellt, a broker, a publisher és a subscriber szerepét, valamint a topicok alkalmazását az üzenetek továbbításában. Térjen ki a különböző QoS-szintek jelentőségére, a kapcsolatkezelés és az üzenetkézbesítés megbízhatósági kérdéseire, továbbá a protokoll biztonsági megoldásaira, különös tekintettel a hitelesítésre, a hozzáférés-szabályozásra és a titkosított kommunikációra. Ismertesse az MQTT tipikus IoT-alkalmazási eseteit.",
      "module": false
    },
    {
      "id": "15",
      "n": 15,
      "subject": "iot",
      "title": "Bluetooth és BLE",
      "prompt": "Ismertesse a Bluetooth és a Bluetooth Low Energy (BLE) technológiák alapvető jellemzőit, működési elveit és alkalmazási területeit. Mutassa be a BLE protokollarchitektúrájának főbb elemeit, valamint a protokollok és profilok szerepét. Részletezze a Generic Access Profile (GAP) feladatait, különös tekintettel az eszközök felfedezésére, a hirdetésre (advertising) és a kapcsolatfelépítésre. Ismertesse a Generic Attribute Profile (GATT) működését, a service, characteristic és descriptor fogalmát, valamint az adatok olvasásának, írásának és az értesítések (notifications) használatának lehetőségeit.",
      "module": false
    },
    {
      "id": "16",
      "n": 16,
      "subject": "rob",
      "title": "Ipari robotok típusai, robotválasztás",
      "prompt": "Ismertesse az ipari robotok alaptípusait kinematikai felépítés szerint. Mutassa a be az egyes robottípusok tipikus alkalmazási területeit. Ismertesse a robotválasztás szempontjait és az adott feladathoz megfelelő felépítésű robotkar megválasztásának módszerét.",
      "module": false
    },
    {
      "id": "17",
      "n": 17,
      "subject": "rob",
      "title": "Robotcsukló dinamikája, PD/PID, hajtások",
      "prompt": "Ismertesse a robotcsukló egyszerűsített dinamikai modelljét és azon keresztül a PD és PID szabályozó elvi működését. Mutassa be a rendszer energetikai viszonyait, a száraz súrlódás hatását és annak kiküszöbölését. Ismertesse a robotok hajtásrendszerében alkalmazható motortípusokat, útmérő rendszereket és a digitális hajtástechnika szempontjából a H-híd működését és az impulzus szélesség modulációt.",
      "module": false
    },
    {
      "id": "18",
      "n": 18,
      "subject": "rob",
      "title": "Robotprogramozás és koordinátarendszerek",
      "prompt": "Ismertesse az ipari robotok programozásának alapvető módszereit! Mutassa be a bázis-, szerszám- (TCP) és felhasználói koordinátarendszerek szerepét, valamint a TCP és a terhelési adatok beállításának jelentőségét!",
      "module": false
    },
    {
      "id": "19",
      "n": 19,
      "subject": "rob",
      "title": "Robotmozgások: csukló, lineáris, kör",
      "prompt": "Ismertesse a csukló-, lineáris és körinterpolációs robotmozgások közötti különbségeket! Mutassa be a mozgásutasítások legfontosabb paramétereit, valamint az egyes mozgástípusok gyakorlati alkalmazási lehetőségeit!",
      "module": false
    },
    {
      "id": "20",
      "n": 20,
      "subject": "rob",
      "title": "Pick-and-place feladat programozása",
      "prompt": "Mutassa be egy ipari robot segítségével megvalósított pick-and-place feladat programozásának lépéseit! Térjen ki a robotpozíciók meghatározására, a megközelítési és eltávolodási mozgásokra, a megfogó vezérlésére és a biztonságos végrehajtás szempontjaira!",
      "module": false
    }
  ]
};
