# Szenzorhálózatok, IoT rendszerek – a hivatalos előadásdiák kivonata

Ez a fájl a tárgy hivatalos előadásdiáinak teljes, diánkénti kivonata. **Ez az egyetlen forrás** a 11–15. tétel tananyagához: a tananyag ebből készül, a PDF-eket nem kell újra elolvasni.

- **Tárgy:** a diák fejléce „Szenzorhálózatok, IoT rendszerek”, a csomag neve `NIXSI1IBNE`. A tételsorban a tárgy kódja `NKXSI1HBNF`.
- **Forrásfájlok** (a feltöltött `NIXSI1IBNE_presentations.zip`-ből):
  - `IoT-ea-01-v2.pdf` (34 dia)
  - `IoT-ea-02a.pdf` (52 dia)
  - `IOT-BLE.pdf` (22 dia)
  - `MQ.pdf` (23 dia)
  - `add-on/HA-IoT-eng-1.pdf` (16 dia)
  - `add-on/HA-IoT-pres-2.pdf` (32 dia)
- **Készült:** 2026. 12. 19.

## Konvenciók

- **Szöveg:** a diák szövege az eredeti nyelven és a lehető legpontosabban szerepel. A definíciók, felsorolások, számok és rövidítések szó szerint vannak átvéve. Csak a PDF-kinyerés hibáit javítottuk: elválasztást és törött sorokat.
- **Ábrák:** szöveges leírásként szerepelnek, `> **Ábra:**` sorban, úgy, hogy újrarajzolhatók legyenek. Ahol a leírás nagyobb felbontású képen ellenőrizve lett, ez jelölve van.
- **Kihagyott tartalom:** a kódpéldák `[Kódpélda kihagyva: …]` jelöléssel szerepelnek, mert a vizsga szóbeli. A díszítő képek `[Kép: …]` jelölést kapnak.
- **Megjegyzések:** `> **Megjegyzés (kivonatoló):**` = a kivonatoló megjegyzése (pl. levágott szöveg, gyanús állítás). Ez nem a dia tartalma.
- **Kiegészítő anyag:** a két add-on pakli angol nyelvű. Egyikük sem érint 11–15. tételrészt (megbízhatóság, rendelkezésre állás témájúak), ezért ott csak a diák címlistája szerepel.

## Lefedettség a 11–15. tételhez

A `ZH` jelölés a kiegészítő hallgatói jegyzetre (`docs/forras/ZH-jegyzet.md`) utal; ha a jegyzet és a diák eltérnek, a diák az irányadók.

Jelölések: **teljes** = a dia(k) a tételrészt érdemben lefedik; **részleges** = érintik, de hiányos; **nincs** = a diákon nem szerepel. A diaszám előtt a pakli rövid neve áll: `01` = IoT-ea-01-v2, `02a` = IoT-ea-02a, `BLE` = IOT-BLE, `MQ` = MQ.

### 11. tétel – IoT fogalma, referenciaarchitektúra

| Tételrész | Diák | Mélység |
|---|---|---|
| IoT fogalma | 01: 3–4 | teljes |
| alapvető jellemzők (M2M / IoT / SCADA elhatárolás, eredet) | 01: 5–6 | részleges |
| legfontosabb alkalmazási területek | 01: 7–17 | teljes |
| általános referenciaarchitektúra | 01: 19, 24 | teljes |
| végberendezések (Devices / Things) | 01: 20; 02a: 2–6 (jelek, szenzorok) | teljes |
| átjárók (Gateways) | 01: 21 | teljes |
| IoT-platformok (Platforms) | 01: 22, 24 (platform-példa ábra) | teljes |
| alkalmazások (Applications) | 01: 23 | teljes |
| rétegek feladatai, kapcsolatai | 01: 19–24 | részleges |
| adatgyűjtés, adatfeldolgozás, vezérlés folyamata | 01: 18; 02a: 2–9 | részleges |
| (kiegészítő) biztonság, megbízhatóság | 01: 25–31 | nem tételkövetelmény |

### 12. tétel – IoT-végberendezések energiaellátása

| Tételrész | Diák | Mélység |
|---|---|---|
| hagyományos vezetékes táplálás | 02a: 26 („üzemi” betáplálás) | részleges (egy sor) |
| primer elemek | – | **nincs** |
| újratölthető akkumulátorok | 02a: 25 (energiatárolás szempontjai); ZH: 9. pont (méret, tömeg, működési körülmények, töltés, élettartam, biztonság) | részleges |
| energiasűrűség (energy density) | ZH: 9. pont („Energiasűrűség Wh/kg”) | részleges (csak a mértékegység) |
| teljesítménysűrűség (power density) | ZH: 9. pont („Teljesítménysűrűség kW/kg”; „ez a kettő alapján kategorizáljuk” az energiatárolókat) | részleges (csak a mértékegység) |
| energy harvesting alapelve | 02a: 26 (definíció) | részleges |
| harvesting energiaforrásai | 02a: 26 ábra (RF, mozgás, fény, hőmérséklet, teljesítménytartományokkal) | részleges |
| alkalmazási lehetőségek és korlátok | 02a: 26 ábra („Energy Harvesting Acceptable” ≈ 100 mW-ig) | részleges |

### 13. tétel – IoT-kommunikáció tervezése, PAN / LAN / WAN

| Tételrész | Diák | Mélység |
|---|---|---|
| tervezési szempontok (hatótávolság, adatsebesség, energia, késleltetés, megbízhatóság, topológia) | 02a: 28–30 | részleges |
| csoportosítás hatótávolság szerint (PAN, LAN, WAN) | ZH: 10. pont ábrája (WPAN / WLAN / WWAN / LPWAN / V2V / WRAN, hatótáv és adatsebesség szerint); 02a: 41 („Range” sor) | teljes (közelítő ábra alapján) |
| technológiacsoportok összehasonlítása (frekvencia, sebesség, hatótáv, topológia) | 02a: 38–41 | részleges |
| mobil / 5G / LPWA (NB-IoT, LTE-M) | 02a: 32–36 | részleges |
| Wi-Fi | 02a: 38, 43 | részleges |
| energiaigény és tipikus IoT-alkalmazások csoportonként | 02a: 38–41 | részleges |

### 14. tétel – MQTT

| Tételrész | Diák | Mélység |
|---|---|---|
| célja, alapvető jellemzői | 02a: 44–46; MQ: 15, 17, 21 | teljes |
| publish/subscribe modell; broker, publisher, subscriber szerepe | 02a: 44–46; MQ: 6, 10, 18 | teljes |
| topicok alkalmazása | 02a: 46, 49; MQ: 21–23 (topic-struktúra példa) | teljes (a wildcardok szintaxisa **nincs**) |
| QoS-szintek | 02a: 47; MQ: 19 | teljes |
| kapcsolatkezelés, kézbesítés megbízhatósága (keep-alive, Last Will, retained, session) | 02a: 47–48; MQ: 19, 21 | teljes |
| biztonság: hitelesítés, hozzáférés-szabályozás, titkosítás | MQ: 21 (egy sor: TLS, hitelesítés, ACL); 02a: 49 (a titkosítás csak említve, a dia a szűrésről szól) | részleges (minimális) |
| tipikus IoT-alkalmazási esetek | 02a: 45; MQ: 10, 14, 20, 22–23 | részleges |

### 15. tétel – Bluetooth és BLE

| Tételrész | Diák | Mélység |
|---|---|---|
| Bluetooth és BLE alapvető jellemzői, működési elvei | BLE: 2–3, 5–6 | részleges |
| alkalmazási területek | BLE: 20 (csak a pulzusmérő-példa) | **nincs** érdemben |
| BLE protokollarchitektúra főbb elemei | BLE: 3, 6–9 | teljes |
| protokollok és profilok szerepe | BLE: 4 | teljes |
| GAP: felfedezés, advertising, kapcsolatfelépítés | BLE: 5, 10–16 | teljes (a kapcsolatfelépítés részleges) |
| GATT működése | BLE: 5, 8, 12, 17–18 | teljes |
| service, characteristic, descriptor | BLE: 19–20 | teljes (a descriptornak csak ábra van, definíció nincs) |
| olvasás, írás, értesítések (notifications) | BLE: 8, 18, 20 | részleges |

### Ami a diákról hiányzik (más forrásból kell)

- **11. tétel:**
  - a rétegek közötti adat- és vezérlési folyamat lépésről lépésre;
  - a referenciaarchitektúra általános (nem platform-példa) rétegmodellje.
- **12. tétel:** a ZH-jegyzet kiegészíti (energiasűrűség Wh/kg, teljesítménysűrűség kW/kg, az energiatárolás szempontjai), de továbbra is hiányzik:
  - a primer elemek és az akkumulátortípusok;
  - az energiasűrűség és a teljesítménysűrűség jelentésének kifejtése (a jegyzet csak a mértékegységet adja);
  - a harvesting korlátai: kis teljesítmény, ingadozás, tárolás szükségessége.
- **13. tétel:** a PAN / LAN / WAN csoportosítást a ZH-jegyzet ábrája lefedi. Hiányzik még:
  - a megbízhatóság és a topológia mint tervezési szempont;
  - az energiaigény csoportonkénti összevetése.
- **14. tétel:**
  - a wildcardok (`+`, `#`) szintaxisa;
  - a biztonság részletei: felhasználónév/jelszó vagy tanúsítványos hitelesítés, ACL, TLS.
- **15. tétel:**
  - a Bluetooth/BLE alkalmazási területei;
  - a descriptor definíciója;
  - a kapcsolatfelépítés részletei;
  - a read / write / notify / indicate műveletek részletei.

---

## Szenzorhálózatok, IoT rendszerek – Első előadás (`IoT-ea-01-v2.pdf`)

### 1. dia – (címdia) Szenzorhálózatok, IoT rendszerek – Első előadás, 2021. ősz-tél, Bringye Zsolt

### 2. dia – Miről lesz ma szó?
- Mi az, hogy IoT?
- Mire jó? Használati eset példák
- Hogyan néz ki? Architektúra modellek
- Megbízhatóság, biztonság kérdései

### 3. dia – IoT definíció(k)
- The Internet of Things (IoT) describes the network of physical objects—“things”—that are embedded with sensors, software, and other technologies for the purpose of connecting and exchanging data with other devices and systems over the internet. These devices range from ordinary household objects to sophisticated industrial tools. With more than 7 billion connected IoT devices today, experts are expecting this number to grow to 10 billion by 2020 and 22 billion by 2025. [Oracle]
- A “thing” is any object with embedded electronics that can transfer data over a network — without any human interaction. [IBM]
- “Group of infrastructures interconnecting connected objects and allowing their management, data mining and the access to the data they generate.” [Internet of Things: a definition & taxonomy, IEEE publ.]

### 4. dia – IoT definíció(k)
- “Group of infrastructures interconnecting connected objects and allowing their management, data mining and the access to the data they generate.” [Internet of Things: a definition & taxonomy, IEEE publ.]
- Connected object
  - connected object could be: “Sensor(s) and/or actuator(s) carrying out a specific function and that are able to communicate with other equipment. It is part of an infrastructure allowing the transport, storage, processing and access to the generated data by users or other systems.”

### 5. dia – IoT
- Buzzword, hype, stb?
  - Google Trends: keresés „IoT” kifejezésre (világszerte)
- 1982 - Carnegie Mellon univ. - network (ARPANET) connected coke machine – Első IoT eszköz(nek tartják)
> **Ábra:** Google Trends vonaldiagram az „IoT” keresésre (világszerte), 2004. jan. – 2020. ápr.: 2014 végéig közel 0–10 körüli érték, utána meredek emelkedés, 2016–2017 körül eléri a ~100-at, majd ~75–100 között ingadozik. Alatta IEEE Xplore találatok az „IoT” kifejezésre: Showing 1-25 of 48,478; Conferences (36,597), Journals (8,429), Magazines (1,592), Early Access Articles (1,158), Books (662), Standards (29), Courses (11).

### 6. dia – IoT és „társai”
- M2M - machine to machine
  - Autonóm eszközök közötti kommunikáció (humán közreműködés nélkül). Az eszközök közötti kommunikáció rendszer függő és könnyen lehet, hogy valamilyen IP-től eltérő megoldást használ.
- IoT – Internet of Things
  - Az eszközök adatait egy központi rendszerbe aggregáljuk. A végponti eszközök használhatnak nem-IP protokollt, de ebben az esetben átjárókon keresztül mégis kapcsolódnak az internet hálózathoz.
- SCADA - supervisory control and data acquistion
  - Ipari vezérlő eszközök, tipikusan PLC alapon. Egészen a közelmúltig a hálózati kapcsolat nem volt jellemző rájuk, a kommunikáció egyedi kommunikációs megoldásokon alapult (pl. ModBus).

### 7. dia – Használati esetek (példák)
- Ipari (industrtial and manufacturing)
- Fogyasztói (consumer)
- Kereskedelem, marketing
- Egyészségügy
- Szállítás és logisztika
- Mezőgazdaság
- Energia
- Okos városok
- Katonaság és kormányzat

### 8. dia – Használati esetek (példák): Ipari
- Ipari (industrtial and manufacturing)
  - Megelőző karbantartás (használat, elhasználódás)
  - Igények valós idejű kezelése (felesleges várakozások)
  - Energia felhasználás hatékonyság növelése
  - Biztonsági rendszerek (problémák detektálása)
  - Szakértői rendszerek (egyébként emberi beavatkozászt igénylő problémák megoldására)
> **Ábra:** (a 8–15. dián ismétlődő) navigációs sáv 9 kategóriával: Ipar, Fogyasztók, Kereskedelem, Egészségügy, Szállítás, Mezőgazdaság, Energia, Okos város, Kormányzat; az aktuális téma kiemelve.

### 9. dia – Használati esetek (példák): Fogyasztói
- Fogyasztói (consumer)
  - Okos otthonok (biztonság, HVAC, okos világítás, energia ellátás, öntözés, ...)
  - Viselhető eszközök (okosórák ... okos öltözet)
  - Háziállat (követés, okos ajtó)

### 10. dia – Használati esetek (példák): Kereskedelem, marketing
- Célzott reklámok (pl. kirakatban)
- Vevői viselkedés figyelés (eladótérben)
- Árukövetés (raktárkészlet, lopás, ...)
- Vezetői felelősségbiztosítás objektív kockázatok alapján
- End-to-end integritás
- Viselkedés figyelés szórakoztató központokban, múzeumokban

### 11. dia – Használati esetek (példák): Egészségügy
- Otthonápolás
- Prediktív és preventív egészségügy (adatok, tanulás)
- Demens és idős emberek felügyelete
- Kórházi egyközök, felszerelések nyilvántartása, követése
- Gyógyszerek követése, biztonsága
- Távoli (tele) medicina
- Beteg elesés/rosszullét érzékelés

### 12. dia – Használati esetek (példák): Szállítás és logisztika
- Flotta követés
- Közterület fenntartó, városgondoksági járművek útvonal tervezése és monitorozása (szemét szállítás, takarítás, hóeltakarítás)
- Hűtött szállítmányok követése, biztonságok környezet ellenőrzése
- Jármű (vasúti kocsi, utánfutó, stb.) követés
- Szállítmány követés
- Járművek megelőző karbantartása

### 13. dia – Használati esetek (példák): Mezőgazdaság
- Okos öntözés és trágyázás
- Okos világítás (pl. szárnyasoknál)
- Élőállat egészség monitorozás, követés
- Munkagépek megelőző karbantartása
- Drón alapú földterület vizsgálatok
- Termelő-fogyasztó lánc követés
- Robot alapú mezőgazdaság
- Időjárás, természeti környezet monitorozás

### 14. dia – Használati esetek (példák): Energia
- Fúrótorony működés ellenőrzés, elemzés
- Napelem farmok távoli monitorozása, menedzsmentje és karbantartása
- Szélturbinák távoli monitorozása, menedzsmentje és karbantartása
- Veszélyes üzemek (pl. nukleáris erőmű) működés monitorozása, elemzése
- Okos mérők (elektromosság, gáz, víz)
- Használattól függő tarifák

### 15. dia – Használati esetek (példák): Okos városok
- Légszennyezettség mérés, elemzés, beavatkozás
- Mikroklíma alapú előrejelzések
- Igény alapú szemét szállítás
- Forgalom menedzsment smart közlekedési lámpák
- Igény alapú közvilágítás (energia megtakarítás)
- Okos úttisztítás vezérlés (pl. síkosság mentesítés, hóeltakarítás)
- Parkok, közterek okos öntése
- Okos kamerák, közbiztonság
- Okos parkolók
- Infrastruktúra (utak, hidak, stb.) állapot követés és karbantarts menedzsment

### 16. dia – Példa: városi hősziget-hatás
> **Ábra:** Két színes hőtérkép Budapest környékéről [BME, TDK dolg.]: „2010. nyár nappal” és „2010. nyár éjjel”; a Gellért-hegy nyíllal jelölve, 10 km-es méretarány. Közös színskála −6-tól 6-ig (kék = hidegebb, piros = melegebb; hőmérséklet-eltérés, mértékegység nincs kiírva). Nappal a belváros erősen meleg (piros, kb. +4…+6), a külső terület hidegebb; éjjel a belváros sárga/narancs (kb. +2…+4), a környezet zöld/kékes (kb. 0…−2).

### 17. dia – Használati esetek (példák): Fegyveres erők és kormányzat
- Terrorfenyegetés azonosítás mozgási minták alapján
- Tömeg monitorozás drónokkal
- Robbanóanyag érzékelő szenzorok
- Katonák valós idejű követése
- Szenzorok veszélyes/ellenséges területek monitorozására (megfigyelésére)
- Vízszint, áramlás szenzorok (árvíz, stb.)

### 18. dia – Architektúra (nulladik közelítés)
> **Ábra:** Bal oldalon „Világ” (épületek). A Világból „Mérés” nyíl vezet egy központi nagy dobozba, a dobozból „Beavatkozás” nyíl vezet vissza a Világba. A központi doboz szövege: „Adat kiértékelés, adat elemzés, következtetés, akció, [beavatkozás]”; belsejében „Config” (dokumentum) és „History” (adatbázis-henger). Jobb felül „Model” (épületek ikonja) szövegbuborékkal: „Egy nézete a világnak – Probléma/feladat – Domain tudás !!!”; szaggatott nyíl a Világtól a Modelhez (a modell a világ egy nézete). A központi doboz kétirányú nyilakkal kapcsolódik egy felhasználóhoz (ember ikon) és egy szerverhez/rendszerhez (jobb oldalon).

### 19. dia – IoT „távolról” (elemek)
> **Ábra:** Négy oszlop (doboz) egymás mellett: „Devices (things)” (ikonok: lámpaoszlop, széf, teherautó, helymeghatározás, WiFi, közlekedési lámpa, chip, jelerősség, gyár, kamera, Bluetooth, szélmalom, hőmérő), „Gateways” (router, adótorony, parabola antenna), „IoT Platform” (ikonok: szabályok/folyamat, fogaskerekek, lánc, szűrő, hálózat, puzzle, szerver, adatbázis, hierarchia), „Application” (naptár/táblázat, levél, felhő–számítógép, ellenőrzőlista, trenddiagram). Forrás: [Build Your Own IoT Platform, Apress]

### 20. dia – IoT „távolról” - Things
- Az IoT megoldások kulcsfontosságú elemei – kapcsolat a „fizikai világgal”
- Fizikai érzékelők és beavatkozók
  - Fizikai jeleket alakítanak elektromos jellé/adattá és viszont
  - Rendkívül széles a megoldások köre
- Kialakítás szerint
  - Vannak „klasszikus” szenzorok, amelyeket illeszteni kell egy MCU-hoz
  - Vannak „okos” szenzorok, amelyek önmagukban képesek kapcsolódni a rendszerhez
- Különféle jellemzőik – más-más megoldás
  - Igénybe vétel: fogyasztói, ipari, katonai felhasználás
  - Pontosság, megbízhatóság, stb.: fogyasztó, orvosi műszer, ipari, stb.
  - Méret, fogyasztás, stb.
> **Ábra:** (21–23. dián is) kis ábra a 19. dia négy oszlopáról; az aktuális oszlop (itt Devices) piros kerettel kiemelve.

### 21. dia – IoT „távolról” - Gateways
- Egyes szenzor/beavatkozó (things) eszközök önmagukban képesek szabványos és biztonságos IP alapú kommunikációra (WiFi, GSM, stb.)
- A Gateway a things réteg és az IoT platform közötti kapcsolat kialakítását biztosítja ha erre az eszköz nem képes, mert:
  - Eszköz oldalon nincs elegendő hardver erőforrás (CPU, memória, energia)
  - Nincs megfelelő kommunikációs infrastruktúra (pl. rural areas)
- A Gateway ilyenkor átjáró az IP világ és az eszköz kommunikáció (BT, BLE, ZigBee, LoRa, stb.) között
- Opcionálisan Edge computing képességek is
> **Ábra:** kis ábra a négy oszloppal, a Gateways oszlop piros kerettel kiemelve.

### 22. dia – IoT „távolról” – IoT platform
- A teljes IoT megoldás irányítása
- Kommunikáció a végpontokkal
- Adatáramlás biztosítása
- „Nyers” adatok összegyűjtése, tárolása
- Végponti eszközök menedzsmentje
> **Ábra:** kis ábra a négy oszloppal, az IoT Platform oszlop piros kerettel kiemelve.

### 23. dia – IoT „távolról” – Applications
- Üzleti logika megvalósítása
- Sok esetben nagyvállalati (enterprise) alkalmazásokhoz kapcsolódva
  - ERP
  - HIS
  - Stb.
- Felhasználói felület, adatok megjelenítése (érthető formában)
> **Ábra:** kis ábra a négy oszloppal, az Application oszlop kiemelve.

### 24. dia – IoT platform példa
> **Ábra:** Nagy lekerekített keret (az IoT platform), alatta külön sáv: „Devices / Things – Applications – Other Systems”; a platform és a sáv között három kétirányú nyíl. A platform blokkjai: bal oldalon „Microservices”; felső sor: „Time-series Storage and Data Management”, „Rule Engine”, „Device Manager”; középen „Message Router & Communication Management”; alsó sor: „ReST API Interface”, „Edge Interface, Message Broker, Message Bus”; jobb oldalon nagy blokk: „Application and User Management”. Kapcsolatok (110 dpi-s képen ellenőrizve): Microservices ↔ Time-series Storage; Microservices ↔ Message Router; Microservices ↔ ReST API; Message Router ↔ Time-series Storage és egy külön Message Router → Time-series Storage nyíl; Rule Engine → Time-series Storage és Time-series Storage ↔ Rule Engine; Message Router → Rule Engine és Message Router ↔ Rule Engine; Rule Engine → Device Manager; Device Manager ↔ Application and User Management; Rule Engine ↔ Application and User Management; Message Router → Application and User Management (vastag, egyirányú); Message Router ↔ Edge Interface; ReST API → Edge Interface és Edge Interface → ReST API (két ellentétes nyíl); Edge Interface → Application and User Management.

### 25. dia – IoT tervezés
- Rendszerek – folyamatok, használati esetek, hibalehetőségek
  - End-to-end gondolkodás
    - Mi is a feladat?
      - Még nem az a kérdés, hogy hogyan oldjuk meg!
      - Prekoncepciók, megvalósíthatóság
    - Top-down vs bottom-up megközelítés
  - Biztonság, megbízhatóság akár szó szerint élet-halál kérdése lehet
    - De kevésbé dramatikusan is sok kockázattal szembesülhetünk
- [Kép: könyvborító – Embedded Software Development for Safety-Critical Systems, Second Edition]

### 26. dia – IoT tervezés
- Rendszerek – folyamatok, használati esetek, hibalehetőségek
  - Hibák: ebben a világban a „kilépek és újra próbálom” megközelítés nem mindig járható út
  - Rendszer → Alkotóelemei
    - Feladatok/felelősségek szétosztása (ne maradjon ki)
      - Hardver/szoftver (egy egységen belül) – Therac 25, 1985-87 / 6 emberélet*
      - Egységek között
    - Együttműködés
      - Adatok/parancsok/stb. értelmezése – Mars Climate Orbiter, 1999
        „An investigation indicated that the failure resulted from a navigational error due to commands from Earth being sent in English units (in this case, pound-seconds) without being converted into the metric standard (Newton-seconds).” [solarsystem.nasa.gov]
  - Elosztott rendszerek – hibalehetőségek tömkelegei
    - „Akkor tudhatod, hogy elosztott rendszeren dolgozol, ha egy általad soha nem hallott számítógép meghibásodása megakadályoz téged bármiféle munka elvégzésében.” (Leslie Lamport)
- *[https://tildesites.bowdoin.edu/~allen/courses/cs260/readings/therac.pdf]

### 27. dia – Biztonság (Security)
- Beágyazott rendszerek esetén sokáig nem volt igazából „izgalmas”
  - Nem is ok nélkül, de... Pl: Stuxnet, 2010
- Oldalsáv (27–31. dián): **C**onfidentality (bizalmasság), **I**ntegrity (integritás), **A**vailability (rendelkezésre állás)
> **Ábra:** A Stuxnet támadási útja (kép: Vámos Sándor): USB-ről fertőzött „1. terminal” (WinCC) → Ethernet / TCP/IP switch → „1. SCADA szerver” és „2. SCADA szerver” (MPI) → Profibus → „1. S7-300 PLC” és „2. S7-400 PLC” → I/O → dúsító centrifugák. Szintek balról jobbra: SCADA szint, Vezérlés (PLC) szint, Terepi szint. A fertőzés terjedése piros nyilakkal jelölve.
> **Megjegyzés (kivonatoló):** a C, I, A díszített nagy kezdőbetűk képként szerepelnek, ezért hiányoznak a PDF szövegéből (110 dpi-s képen ellenőrizve). A „Confidentality” helyesírás a dián így szerepel.

### 28. dia – Biztonság (Security)
- Bizalmasság
  - Csak arra felhatalmazottak férhetnek hozzá az adatokhoz
  - Személyes, üzleti, stb. információk
    - A következő személyes adatok „különlegesnek” minősülnek, és különleges adatkezelési feltételek vonatkoznak rájuk:
      - a faji vagy etnikai hovatartozásra, a politikai véleményre, a vallási vagy világnézeti meggyőződésre utaló személyes adatok;
      - szakszervezeti tagság;
      - személyazonosításra használt genetikai adatok és biometrikus adatok;
      - egészségügyi adatok;
      - a nemi életre vagy a nemi irányultságra vonatkozó személyes adatok. [(EU) 2016/679 RENDELETE]
  - IoT vonatkozás: egészségügyi adatok, merre járok (mi/ki van még ott), stb.
  - Megoldási lehetőség: titkosítás

### 29. dia – Biztonság (Security)
- Integritás
  - Nem történik meg adatrekord engedély nélküli
    - Módosítása
    - Hozzáadása
    - Törlése
  - Az integritás sérülésének komoly következményei lehetnek
    - Mérési adatok meghamisítása esemény generálás vagy éppen esemény elfedés céljából
    - Emberi egészség veszélybe kerülhet, működési hibák léphetnek fel
  - Megoldási lehetőség: elektronikus aláírás (de ez sem ennyire egyszerű – láncolások!)

### 30. dia – Biztonság (Security)
- Rendelkezésre állás
  - Az adat/rendszer ott és akkor elérhető, amikor szükséges
  - A rendelkezésre állás sérülése katasztrofális következményekkel is járhat!
  - Denial of Service – el sem kell rontani, elég megbénítani (pl. hibás kérésekkel)
  - A ”klasszikus” redundancián alapuló megoldások nem jelentenek biztos megoldást – sokféle megoldás, a potenciális támadási módoktól függően

### 31. dia – Biztonság (security)
- Nincs tökéletes biztonság
- A biztonság sosincs ingyen, a valós ráfordítások mellett
  - Funkcionalitást korlátozhatja
  - Használhatóságot ronthatja
- -> Biztonsági kontrolloknak a kockázatokkal kell arányban lennie
  - Kockázat elemzés
  - „Risk-apetite”
- Security by desing
- „A chain is only as strong as its weakest link” – szerencsére nem!

### 32. dia – Témák (teljesség igénye nélkül)
- TCP/IP
- WiFi
- Bluetooth
- BLE
- ZigBee
- LoRa
- LTE, 5G
- Edge
- Constrained devices
- Gateway
- Fog Computing
- Sensors
- Cloud
- Security
- MQTT
- Node-RED
- ESP32

### 33. dia – Számonkérés
- Szorgalmi időszak
  - Labor (aláírás)
    - Félév közepe táján egy zárthelyi (1-5)
    - Csoportos házi feladat a félév végéig (1-5)
  - Előadás
    - Szorgalmi időszakban nincs számonkérés
- Vizsgaidőszak
  - Vizsga előadás anyagából (1-5)
  - Végeredmény: 0.7 * vizsga + 0.1 * zárthelyi + 0.2 * házi
- Megajánlott jegy - csak jeles vagy jó
  - Extra feladat (egyéni), szorgalmi időszak végén előadáson bemutatva (1-5)
  - Jeles: házi és extra jeles, zh legalább közepes
  - Jó: házi és extra legalább jó, zh legalább közepes

### 34. dia – (záródia) Köszönöm a Figyelmet!

---

## Szenzorhálózatok, IoT rendszerek – Második előadás, Bringye Zsolt, 2021. ősz-tél (`IoT-ea-02a.pdf`)

### 1. dia – (címdia) Szenzorhálózatok, IoT rendszerek – Második előadás, 2021. ősz-tél, Bringye Zsolt

### 2. dia – Mérés, adatgyűjtés
- Fizikai jel -> adat
- Közvetlen mérés – analóg szenzorok
  - Analóg jel (ellenállás, feszültség)
  - Impulzus (impulzus szám, impulzus szélesség)
- Szenzorok digitális kimenettel – mi már adatot (digitális jelet) kapunk
  - RS-232, RS-485
  - I2C
  - SPI
  - CAN bus
  - 1Wire
  - ...

### 3. dia – Mérés, adatgyűjtés
- Mérés alap ellenőrzése – a jel önmagában hihető?
  - Logikai és Fizikai határértékek – domain tudás!
- Sokszor több jellemző együttes vizsgálata szükséges -> mikor forr a víz?
- Mérések ismételhetősége
  - Labor -> volt egy kis mozgás a mért adatban
  - Ötlet: dobjuk el az alsó n bitet...
    - 1. mérés 1 1 0 0 0 1 1 1 = 199
    - 2. mérés 1 1 0 0 1 0 0 0 = 200
  - Egyéb ötlet? Átlag, módusz,...
- [Forrás: ELTE Fizikai kémia előadások 4.]

### 4. dia – További szenzor kérdések
- Szenzor adatlap!
- Szenzor méréshatárok
  - 3,6 [R/h] – nem jó, de nem is tragikus
- Pontosság
- Reagálási idő, késleltetés
  - [CdS] Photoresistors also exhibit a certain degree of latency between exposure to light and the subsequent decrease in resistance, usually around 10 milliseconds. The lag time when going from lit to dark environments is even greater, often as long as one second. [Wikipedia]
- Egyéb tulajdonságok– pl. hőmérséklet függés, stb.
- Kalibráció, konfigurálhatóság – időben változhat -> NVRAM?!
> **Ábra:** [Kép: a „3,6 [R/h]" felirathoz tartozó kép a dián; a szöveg alapján a méréshatár-példa illusztrációja, a szöveg kimenetét nem rendereltem.]

### 5. dia – Szenzorok
- Nem mindenki hardveres mérnök
- Valós terepen a dolgok „kicsit" bonyolultabbak – pl. 2, 3 vs 4 vezetékes hőmérő
> **Ábra:** Három ellenállásos hőmérő bekötési rajza: „2-wire connection" (egy piros és egy fehér vezeték), „3-wire connection" (két piros, egy fehér vezeték), „4-wire connection" (két piros, két fehér vezeték). Mellette könyvborító (Make: Encyclopedia of Electronic Components Vol. 3 – Sensors).

### 6. dia – Jelek időállandói
- Ismét fizikai tulajdonság
  - Lassan változó jelek ... Nagyon gyorsan változó jelek
  - Jelalak, átlag, integrál...
- Pl. környezeti hőmérséklet változása
- Pl. fénymérés: állandó fény vs vaku
- Pl. kézremegés jellemzői (alcheimer kór)
> **Ábra:** Vaku fényerősségének időbeli lefutása (Elinchrom Pro HD 500, forrás: ePhotozine). Tengelyek: x = Time in µs (0–1200), y = Flash Illuminance in k Lx (0–3500). Gyors felfutás kb. 100 µs körül, csúcs kb. 3200 k Lx kb. 150 µs-nál, majd lassú lecsengés ~1000 µs-ig. Jelölt időtartamok: „t0.5 = 202 µs" (zöld) és „t0.1 = 690 µs" (piros).

### 7. dia – Idő...
- Mért adat érvényességi ideje (vezérlés, riasztás, gyűjtés)
  - Latency (felhő...)
- Mérési adatok gyűjtése (eszköz, központ) – pótlás kérdése
  - Pótlás nem triviális – származtatott adatok, újrafeldolgozás, ...
- Adat „tömörítés" – sávszélesség -> származtatott adatok használata

### 8. dia – Beavatkozás
- Adatból fizikai jel
  - Két állapotú, diszkrét, folytonos(nak tekinthető)
  - Bináris output, PWM, DAC, [digitális parancsok]
- Mért adatok + opc. egyéb info alapján
- Központban vagy a végeken? Esetleg a kettő között...
  - Idő (késleltetés)
  - Rendelkezésre álló adatok
  - Rendelkezésre álló erőforrások
  - Függés!
- Autonóm működés? Akár csökkentett módban
  - Működés hiba esetén?

### 9. dia – „Nagy" rendszerek
- Központosított szolgáltatás és/vagy központosított adat
- Központosított algoritmus: a rendszer összes adata alapján születő döntés lenne a legoptimálisabb, de a gyűjtés túl sok kommunikáció.
- Elvárások a decentralizált algoritmusokkal szemben:
  - Nincs teljes információ a rendszer állapotáról
  - A döntéseket helyi információk alapján hozzuk
  - Egyetlen gép meghibásodása miatt sem állhat meg az algoritmus
  - Nincs globális óra

### 10. dia – Azok a fránya hibák
- Fogalmak
  - Meghibásodott rendszer: specifikációját nem képes teljesíteni
  - A hiba oka a hibaok: ami a hibához vezet
  - A hibák csoportosítása
    - Alkalmi hiba (egyszeri hiba)
    - Ismétlődő hiba (nem reprodukálható, de jelentkezik)
    - Állandó hiba (reprodukálható)
- Meghibásodás modellek
  - Összeomlás: megáll, de előtte jó volt
  - Kiesés: válasz kimarad
  - Időzítési hiba
  - Válaszhiba: van válasz, de rossz
  - Váratlan hiba: látszólag jó válasz, de mégis hibás

### 11. dia – Nincs tökéletes rendszer...
- Közös megegyezés hibás rendszerekben
  - Két hadsereg pr. (jó folyamatok, hibás kommunikáció)
  - Bizánci tábornokok pr. (jó kommunikáció, hibás folyamatok)
- De: a redundancia sem old meg minden problémát
  - Maradvány kockázatok és kockázati éhség
> **Ábra:** Táblázat „node availability: 95%" felirattal; sorok n/s = 2…8, oszlopok 0…7 (az eredményül kapott rendszer-rendelkezésre állás százalékban). Értékek soronként (oszlop 0, 1, 2, …):
>
> | n/s | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
> |---|---|---|---|---|---|---|---|---|
> | 2 | 90,000% | 99,750% | | | | | | |
> | 3 | 85,000% | 99,250% | 99,988% | | | | | |
> | 4 | 80,000% | 98,500% | 99,950% | 99,999% | | | | |
> | 5 | 75,000% | 97,500% | 99,875% | 99,997% | 100,000% | | | |
> | 6 | 70,000% | 96,250% | 99,750% | 99,991% | 100,000% | 100,000% | | |
> | 7 | 65,000% | 94,750% | 99,563% | 99,978% | 99,999% | 100,000% | 100,000% | 99,99999999609% (nyíllal kiemelve) |
> | 8 | 60,000% | 93,000% | 99,300% | 99,956% | 99,998% | 100,000% | 100,000% | 100,000% |
>
> (A 0. és 1. oszlop piros háttérrel kiemelt a 7. és 8. soroknál, ill. a 0. oszlop végig.) A dia nem magyarázza, hogy n és s pontosan mit jelent.

### 12. dia – Availability vs Reliability
- They aren't synonyms!
- Types of failures
  - The system fails to give answer (in timely manner) ⇒ availability
  - The systems responds but the response is wrong ⇒ reliability
- Increasing availability usually reduces reliability and vice versa
- For example, there is a server which executes calculations. If we want a more reliable answer, we can use two servers (e.g., using different algorithms). At the end we compare the results provided by the two servers. If the results are different (the difference is bigger than a predefined limit) we omit to answer. Due to usage of the duplicated system, the probability of the wrong response will be lower (the reliability will be higher), but the availability will be lower because we need two running server at once (instead of one)

### 13. dia – Safety – more than one meaning
- There is no 'real' risk of damage during service/ maintenance of the system. It can be:
  - Using physical design elements (e.g., insulators) ⇒ passive safety
  - Using a software which check the status of the system (e.g., the front door) and stop it when sbody opens the housing ⇒ functional safety (something must continue to function in order to keep the system safe)
- Safety, Liveness, fairness
  - Safety: the system never does anything bad
  - Liveness: the system eventually gives something good
  - Fairness: if the system attempts actions, then those actions will eventually succeed (e.g., there is no starvation)
    - Strong fairness: all the trying of the system will succeed
    - Weak fairness: at least one of trying will succeed

### 14. dia – Accidental Systems
- When the developers of the whole system unaware (or doesn't know) that there is a component with hidden dependence to an external component/service
- For example, there was an GPS error on a 500 tons ship. Few ticks later the team detected that the radar has stopped working too.
  - The manufacturer of the radar said that there is no interdependence between the radar and the GPS unit
  - Later turned out that there was a small module in the radar system which needed the GPS signal – but the developers of the radar system didn't know it
    - And most likely the radar wasn't tested without GPS

### 15. dia – Availability vs Reliability
- There are cases when safety demands high reliability and other cases when safety demands high availability
- Systems with off-line mode belongs to first category
  - For example, automatic blood sample analyzing lab: a late answer is mostly frustrating, but a false negative answer can be dangerous
- There are other systems when continuous availability is more important than reliability (for example there are self-correcting algorithms used)

### 16. dia – Example cases
- 1) There is a system with one calculation unit. If the unit works, the systems send its answer as an output.
- 2) There is a system with two units and a comparator. The system send output only when both units gave the same answer.
- 3) There is a system with two units. The system use the answer of a unit as output which answers first.

| case | Availability | Reliability |
|---|---|---|
| 1 | A=1 | R=1 |
| 2 | A<1 | R>1 |
| 3 | A>1 | R<1 |

### 17. dia – Usefulness vs Safety
- A plane that doesn't take off is safe (but not really useful)
- A balance between safety and usefulness is an important design objective
- Possible system states

| State | Safe? | Useful? | Ext. stress? |
|---|---|---|---|
| Operating, no dangerous condition | Y | Y | N |
| Safe state, no dangerous condition | Y | N | N |
| Operating, dangerous condition | N | N | Y |
| Safe state, dangerous condition | Y | N | Y |

### 18. dia – Security vs Performance vs Safety
- More than a decade ago physical isolation was enough measure to keep the system secure
- Inter-device communication channels (GSM, Wi-Fi, BT) and reliance on external services (e.g. GPS) provide attack surfaces
- Over-the-air programming is a useful feature (e.g., install emergency patches) but it provides an opportunity for the attackers (and there are some safety concerns too)
- Poor security can produce a safety hazard, but security measures almost always compromises system performance
  - e.g., using encryption or simply hashing for passwords needs a lot of CPU time (or a hardware based accelerator)

### 19. dia – Security vs Performance vs Safety
- In his work Harold Thimbleby shown the tension between usability, security and safety:
  - Usability is about making systems easy to use for everyone
  - Security is about making system easy to use for designated people and very hard for everyone else
  - Safety is about stopping the right people doing bad things (by mistake). In a safe system these errors should not escalate towards incidents
- A secure system may not be very usable. In turn, this will encourage its users to find workarounds to make their daily use of the system more 'user friendly' (e.g., sharing passwords and user accounts)
- But…
  - Performance is sometimes a 'hard' requirement – for example regulations specifies the wake-up time of a reverse-facing camera in cars
  - From security viewpoint the malicious developer with legitimate access to the source code is a very serious hazard

### 20. dia – Performance vs Reliability
- Increasing the reliability typically yields higher product costs and reduced performance (replication, diversification)

### 21. dia – And finally…
- Budget limits – costs and expenses
- Time-to-market constraints
- Available resources
- Laws and regulations
- Rivals (their products, their strategy, etc.)

### 22. dia – Fault, Error, and Failure
- A programmer may introduce a fault into a program by typing something unintended into an editor. A fault is a passive flaw, and it also called a bug.
- Sometimes a fault may cause the program to perform in a way that produces an unintended outcome, the fault having caused an error.
- Sometimes an error may cause a failure (a failure has occurred if a functional unit is no longer able to perform its required function).

### 23. dia – Fault, Error, and Failure
> **Ábra:** Három sor, mindegyikben Fault -> Error -> Failure (nyilak) doboz-lánc, a sorok egymásba fűződnek. 1. sor: Fault („There is a fault in Fred's training") -> Error („As a result, he makes an error and puts a fault into the code") -> Failure (pontozott nyíl; „The error may cause Fred to lose his job"). Az 1. sor Error-jából lefelé nyíl a 2. sor Fault dobozához („The fault Fred introduced"). 2. sor: Fault -> Error („The fault causes data to be overwritten") -> Failure („The database fault changes the stored dosage"). A 2. sor Error-jából lefelé nyíl a 3. sor Fault-jához („The corrupted data represent a fault in the database"). 3. sor: Fault -> Error -> Failure („The incorrect dosage causes patient distress"). Tanulság: egy hiba (fault) hibás állapotot (error) okoz, ami újabb hibát (fault) szülhet, és végül meghibásodáshoz (failure) vezethet.

### 24. dia – (fejezetcím) Energia ellátás a „végeken"

### 25. dia – Energia tárolása
- méret
- tömeg
- működési körülmények
- töltés
- élettartam
- biztonsági kérdések

### 26. dia – Energiaforrások
- Klasszikus:
  - „üzemi" betáplálás
  - generátor (hagyományos)
  - solar panelek
  - szélturbina (akár kicsi)
  - Nukleáris energia (???)
- Energy harvesting: any system that represents a change in state (for example, hot to cold, radio signals, light) can convert its form of energy into electrical energy.
> **Ábra:** (110 dpi-s képen ellenőrizve) Vízszintes, balról jobbra növekvő teljesítmény-skála (nyíl), osztásai: 10nW, 100nW, 1uW, 10uW, 100uW, 1mW, 10mW, 100mW, 1W, 10W, 100W. Az osztásokhoz rendelt eszközök (fogyasztás): 10nW – uProcessor Standby; 100nW – Real Time Clock; 1uW – Wristwatch, Small Calculator; 10uW – RFID Tag; 100uW – Hearing Aid, Sensors, Remotes; 1mW – Wireless Sensor, FM Transceiver; 10mW – Bluetooth 4 Transceiver; 100mW – GPS; 1W – GSM Cellular Transceiver; 10W – Laptop, Tablet; 100W – Power Tools, Small Server.
> Lekerekített keret „Energy Harvesting Acceptable” felirattal: a skála elejétől (10nW) kb. 100mW-ig (a GPS-ig bezárólag) tart; az 1W-os GSM-től felfelé már a kereten kívül esik.
> A skála alatt kapcsos zárójelekkel a betakarítható források tartománya: 100nW–10uW: „RF Signals, Human Movement”; 10uW–1mW: „Indoor Light, Human Temperature”; 1mW–100mW: „Mechanical Movement, Industrial Temperatures”.

### 27. dia – (fejezetcím) Kommunikáció

### 28. dia – Kérdések
- Műszaki kérdések
  - Technológia
    - Vezetékes/vezeték mentes
    - Működési körülmények, igények (zaj, elektromosság, rálátás, stb.)
    - Méret
  - Architektúra
  - Bővíthetőség, módosíthatóság
  - Teljesítmény
    - Hatótávolság
    - Késleltetés
    - Sávszélesség
  - Security (CIA)
- Energia igény
- Hibalehetőségek, karbantartás igény
- Költségek – TCO
  - Kialakítás, bővítés/módosítás
  - Működtetés (díjak, karbantartás)
- Kockázati és jogi kérdések
  - Engedélyek
  - Időtállóság (2G, 3G, 4G…)
  - Szolgáltató függés (kiválthatóság), garanciák
    - technológia elterjedtsége, hazai szolgáltatók, stb.

### 29. dia – Kérdések
[A 28. diával szó szerint azonos tartalom, ismétlés.]

### 30. dia – Kérdések
[A 28. diával szó szerint azonos tartalom, ismétlés.]

### 31. dia – (fejezetcím) Vezeték nélküli technológiák

### 32. dia – 5G (src: Sierra Wireless)
> **Ábra:** (110 dpi-s képen ellenőrizve) „THE EVOLUTION TO 5G” – idővonal 1990 / 2000 / 2010 / 2020, alul generációs sáv: 2G | 3G | 4G | 5G. Narancs oszlopok a késleltetést (LATENCY) jelzik, generációnként egyre alacsonyabbak: 1990 (2G): 700–400 ms; 2000 (3G): 200–75 ms; 2010 (4G): 60–15 ms; 2020 (5G): „5G NR LATENCY” 10–0,2 ms.
> Sebesség (SPEED) görbe mentén a technológiák: GSM, GPRS, EDGE, CDMA – 56 Kbps; UMTS, CDMA, HSPA – 1–5 Mbps; LTE – 5–20 Mbps; LTE-A – 50–300 Mbps; LTE-A PRO – 600 Mbps–2,5 Gbps; 5G NR SUB-6 – Up to 70+ Gbps; 5G NR mmWave – Up to 200+ Gbps. Külön ág (alacsony sebesség, IoT): LPWA (LTE-M, NB-IOT) – 50–300 Kbps; 5G LPWA – 145 Kbps–1 Mbps.

### 33. dia – 5G (src: Sierra Wireless)
> **Ábra:** „5G is coming in waves and bringing in new use cases…" – öt hullám (WAVE 1–5+) időrendben, nyíl mentén: Wave 1 (–), Wave 2 – 2019, Wave 3 – 2020, Wave 4 – 2022, Wave 5+ – 2022+.
> - WAVE 1 – FIXED WIRELESS ACCESS: mmWave NR; Huge capacity; Low cost/bit; High data speed; Low latency
> - WAVE 2 – CONSUMER SMARTPHONES: Sub-6GHz NR; Good coverage; Mobility; More capacity
> - WAVE 3 – ENHANCED MOBILE BROADBAND (eMBB): Broad coverage; High capacity; High data speed; Integrated device
> - WAVE 4 – 5G LPWA / MASSIVE IoT (mMTC): Rel 15 LTE-M/NB-IoT; Low cost/current; High coverage; High capacity
> - WAVE 5 + – FUTURE 5G USE CASES: Industrial IoT or URLLC; Ultra reliable NR; Ultra low latency NR; Satellite
> Alul ikonok az alkalmazásokról (otthon, telefon, eszközök, járművek, ipar).

### 34. dia – 5G (src: Sierra Wireless)
> **Ábra:** „5G is creating new business opportunities". Bal oldalon három fő előny: LOWER LATENCY (Enabling real-time applications like AR/VR); HIGHER CAPACITY (More devices can be online at once); HIGHER SPEED (Data will move faster, easily exceed 5 Gbps). Jobb oldalon nyolc iparág:
> - AGRICULTURE: Optimize processes, monitor crops, generate real-time data, increase automation
> - INSURANCE: Real-time data reports following accidents and natural disasters, plus enhanced use of telematics
> - ENTERTAINMENT: Faster HD streaming, improved user experience, higher gaming performance
> - HEALTHCARE: Efficient data management, transmit high-res scans, remote robotic surgery, advanced wellness wearable
> - TRANSPORTATION: More control over public and private transportation systems, connected infrastructures, and autonomous vehicles
> - MANUFACTURING: Build smart factories with AI, AR, and robotics
> - PUBLIC SAFETY: Enhance real-time video, secure communications and media sharing
> - SUPPLY CHAIN MANAGEMENT: Expand use of IoT sensors to increase production, streamline processes, and reduce costs

### 35. dia – 5G (src: Sierra Wireless)
> **Ábra:** „Plan your path to 5G carefully" – három sor, jobb oldalt három hengeres oszlop: Cost, Impact on Design, Impact on Deployment (az ikonok száma jelzi a mértéket).
> - 4G LPWA -> 5G LPWA: „Advancing your design from 4G LPWA to 5G LPWA is a simple firmware upgrade with no hardware change." (1 ikon/oszlop: legkisebb költség és hatás)
> - 4G LTE -> 5G Sub-6: „Going from LTE to 5G Sub-6 requires a new radio and potential improvements in product design." (2 ikon: közepes)
> - 4G LTE / 5G Sub-6 -> 5G mmWave: „Upgrading from LTE or 5G Sub-6 to 5G mmWave will require a major product redesign." (legtöbb ikon: legnagyobb költség és hatás)

### 36. dia – 5G (src: Sierra Wireless)
> **Ábra:** „Things to consider when designing or deploying" – két oszlop.
> - DESIGNING WITH A MODULE: Higher heat; Higher power; New certification process; Special antenna handling; PCI Express instead of USB3; Additional security obligations
> - DEPLOYING A ROUTER: Higher heat; Higher power; Antenna with 4X4 downlink MIMO; High-speed Ethernet; Wi-Fi 6 to match 5G

### 37. dia – (fejezetcím) Wi-Fi – IP-alapú kommunikáció

### 38. dia – Előnyök
- Széles körben elterjedt, komoly támogatással
- Szabványos: IEEE802.11
  - Folyamatosan fejlődő szabvány, egyre újabb és újabb képességekkel
  - most: IEEE802.11ay, de IEEE802.11bi már kidolgozás alatt
- Különféle frekvencia tartományokat támogatnak, IoT szempontból az 1GHz alatti megoldások érdekesek (fogyasztás)
  - 802.11af (2014): White-Fi, Super Wi-Fi néven is ismert, a VHF és UHF TV sávok „white space" spektrumát használja
  - 802.11ah (2016): Wi-Fi HaLow néven ismert, 900 MHz-en működik. A 2.4/5 GHz-es megoldásnál alacsonyabb energia felhasználású – IoT megoldásokhoz ideális lehet. Energia felhasználása a BT megoldáshoz közeli.

### 39. dia – Wi-Fi HaLow
- IoT felhasználás előnyei
> **Ábra:** „Wi-Fi HaLow™ for IoT" (forrás: wi-fi.org), két oszlop. Features: Sub-1 GHz spectrum operation; Narrow band OFDM channels; Several device power saving modes; Native IP support; Latest Wi-Fi® security. Benefits: Long range: approximately 1 km; Penetration through walls and other obstacles; Supports coin cell battery devices for months or years; No need for proprietary hubs or gateways.

### 40. dia – Wi-Fi HaLow
- IoT felhasználás előnyei
> **Ábra:** Egymásra rakott blokkok (alulról felfelé), forrás: wi-fi.org: Wi-Fi HaLow – Sub-1 GHz: „Best for IoT; long range, low power connectivity, penetration through walls"; Wi-Fi 4 – 2.4 and 5 GHz: „Good coverage for every day, light bandwidth connectivity needs"; Wi-Fi 5; Wi-Fi 6 – 2.4 and 5 GHz: „High capacity and speed for most advanced applications" (5 GHz: „Great for daily use and functionality; supports multiple users"); Wi-Fi 6E – 6 GHz: „160 MHz channels enable next-level user experiences"; WiGig – 60 GHz: „For extremely high definition or virtual reality applications".

### 41. dia – Wi-Fi HaLow
- Összevetés (src: Wi-Fi HaLow Technology Overview)
> **Ábra:** Összehasonlító táblázat (a Wi-Fi HaLow oszlop zöldes kiemeléssel):
>
> | Attributes | Wi-Fi HaLow | Bluetooth Low Energy | Z-Wave | Zigbee | Wi-SUN | Sigfox | LoRaWAN | NB-IoT |
> |---|---|---|---|---|---|---|---|---|
> | Frequency | Sub-1 GHz | 2.4 GHz | Sub-1 GHz | 2.4 GHz / Sub-1 GHz | Sub-1 GHz | Sub-1 GHz | Sub-1 GHz | Licensed |
> | Data rate (bps) | 150 k - 86.7 M² | 125 k - 2 M | 9.6 – 100 k | 250 k | 6.25 k – 800 k (50 k default) | 100 or 600 | 300 – 27 k | 20 k – 127 k |
> | Range (m) | > 1 k | < 100 | < 30 | < 20 | < 1 k | < 40 k | < 10 k | < 10 k |
> | Subscription required | No | No | No | No | No | Yes | Yes | Yes |
> | TCP/IP (internet) | Supports | - | - | - | - | - | - | - |
> | Network topology | Star / Relays | P2P* / Mesh | Mesh | Mesh | Mesh | Star | Star | Star |
> A „²" és „*" lábjegyzetek a dián nem láthatók.

### 42. dia – Még mindig HaLow
> [Kép: HaLow hardver fotók – Morse Micro HaLow SoC (MM61xx), Morse Micro HaLow developers kit, Newracom-alapú Wi-Fi HaLow Raspberry Pi HAT modul (Alfa Network AHPI7292S), BLE module (Renesas RX23W)] Csak termékfotók, további információ nincs.

### 43. dia – Wi-Fi jellemzők
- Wi-Fi üzemmódok
  - Infrastruktúra (access point, wi-fi client)
  - ad-hoc
- Biztonsági megoldások
  - WEP
  - WPA (3) – PSK
  - WPA (3) – Ent (EAP /Extensible Authentication Protocol/ – pl. RADIUS)

### 44. dia – TCP/IP
- Miért is nagy szám?
- Protokollok
  - Custom TCP vagy UDP alapú megoldások
  - TFTP, telnet, ssh
  - http(s) alapú protokollok
  - WebSocket
  - REST alapú web szolgáltatások
  - MQTT
  - Constrained Application Protocol (CoAP)

### 45. dia – MQTT
- MQTT: MQ Telemetry Transport
  - publish/subscribe,
  - extremely simple and lightweight messaging protocol,
  - designed for constrained devices and
  - low-bandwidth, high-latency or unreliable networks
- MQTT was an internal and proprietary protocol for IBM for many years until being released in 2010 as a royalty-free product (MQTT 5 OAIS, MQTT 3.1.1 ISO and OAIS std.)
  - MQTT was standardized and accepted into the OASIS consortium
  - MQTT is also an ISO standard
- MQTT is a pub/sub architecture but is not a message queue
  - Message queues by nature store messages while MQTT does not.
  - In MQTT, if no one is subscribing (or listening) to a topic, it is simply ignored and lost
- Architecture
  - Clients
    - a client transmitting a message is called a publisher (producer);
    - a client receiving a message is called a subscriber (consumer).
    - MQTT may have many producers and many consumers
  - In the center is an MQTT broker who has the responsibility of connecting clients and filtering data
> **Megjegyzés (kivonatoló):** „MQTT 5 OAIS" – a dián így szerepel (valószínűleg OASIS-t jelent); a „MQTT is a pub/sub architecture but is not a message queue" állítás ellentmondhat annak, hogy a brókerek (QoS 1/2, persistent session) tárolhatnak üzenetet – a dia szerint viszont nem tárol.

### 46. dia – MQTT properties
- MQTT decouples publishers from consumers
  - There is no need to directly identify a publisher and consumer based on physical aspects
  - MQTT and other pub/sub models are also time-invariant. This implies that a message published by one client may be read and responded to at any time by a subscriber.
  - Because of the lack of physical and time relationships, pub/sub models scale very well to extreme capacity.
- MQTT is data format agnostic
  - Any type of data may reside in the payload, which is why both the publishers and subscribers must both understand and agree to the data format.
  - JSON text and binary data, however, are the most common data payload types.
- MQTT v5 properties
  - Shared subscriptions
    - in previous versions of MQTT, different clients subscribing to a common subscription would each receive a copy of a message
    - If a subscription is shared with multiple clients, each client receives messages from the group in a round-robin fashion
  - Topic Aliases
    - many devices constantly publishing small messages but at a high frequency
    - those devices may have limited power available --> managing the amount of data transmitted is crucial.
    - A significant portion of that data may be very long topic names, Topic aliases allow lengthy topic names to be replaced by an integer value.

### 47. dia – MQTT architecture details
- MQTT can retain a message on a broker indefinitely.
  - A retained message on a broker is sent to any client that subscribes to that MQTT topic branch.
  - The message is transmitted immediately to that new client. This allows a new client to receive a status or signal from a newly subscribed topic without waiting.
- MQTT defines an optional facility called Last Will and Testament (LWT)
  - An LWT is a message a client specifies during the connect phase.
  - If a client disconnects from a broker connection ungracefully (for example, keep-alive timeout, I/O error, or the client closing the session without a disconnect), the broker is then obligated to broadcast the LWT message to all other subscribed clients to that topic.
- Even though MQTT is based on TCP, connections can still be lost, especially in a wireless sensor environment.
  - MQTT uses a keep-alive system.
- There are three levels of quality of service in MQTT:
  - QoS-0 (non-assured transmission): This is the minimal QoS level. It is a best-effort delivery process without the receiver acknowledging a message or the sender reattempting transmission.
  - QoS-1 (assured transmission): This mode will guarantee delivery of the message at least once to the receiver.
  - QoS-2 (assured service on applications): This is the highest level of QoS, which ensures and informs both the sender and receiver that a message has been transmitted correctly.

### 48. dia – MQTT states
- Connect
  - Publish
  - Subscribe
- Disconnect
> **Ábra:** „MQTT V5 State Transition" állapotdiagram. Állapotok: Void (felül), Session Exists (connected), Session Exists (disconnected) (órával jelölve), Void (alul).
> - Void -> Session Exists (connected): „Connect; Connack returns SessionPresent = false".
> - Session Exists (connected) -> Session Exists (disconnected): két nyíl, „Disconnect" és „Network Break"; a Network Break mellett nagy nyíl: „Send Will, if Will on Session expiry NOT set".
> - A „Connect; cleanStart = false; Connack returns SessionPresent = true” feliratú nyíl a rajzon a connected állapotból indul balra lefelé, a feliratnál megtörik, és a disconnected állapotba mutat (100 dpi-s képen ellenőrizve).
> **Megjegyzés (kivonatoló):** a nyíl iránya a rajzon fordított. A felirat értelme (újracsatlakozás a meglévő munkamenethez, SessionPresent = true) az MQTT 5 szerint a disconnected → connected átmenet. A tananyagban ezt az irányt kell használni.
> - Session Exists (disconnected) -> Void (alul): „Connect; cleanStart = true (and creates a NEW session)"; mellette nagy nyíl: „Send Will, if Will on Session expiry IS set".

### 49. dia – MQTT Filtering
- The MQTT broker has the responsibility of filtering data. Such filters provide:
  - Subject filtering: By design, clients subscribe to topics and certain topic branches and do not receive more data than they want. Each published message must contain a topic, and the broker is responsible for either rebroadcasting that message to subscribed clients or ignoring it.
  - Content filtering: Brokers have the ability to inspect and filter published data. Thus, any data not encrypted can be managed by the broker before being stored or published to other clients.
  - Type filtering: A client listening to a subscribed data stream can apply their own filters as well. Incoming data can be parsed, and the data stream either processed further or ignored.

### 50. dia – Constrained Application Protocol (CoAP)
- The Constrained Application Protocol (CoAP) is the product of the IETF (RFC7228). The core protocol is now based on RFC7252.
- It is specifically intended as a communication protocol for constrained devices. The protocol is unique as it was first tailored for M2M communication between edge nodes.
- CoAP is based on the concept of mimicking and replacing heavy HTTP abilities and usage with a lightweight equivalent for IoT.
  - It is not an HTTP replacement as it does lack features; HTTP requires more powerful and service-oriented systems.
- CoAP has two basic layers:
  - Request/response layer: Responsible for sending and receiving RESTful- based queries.
  - Transactional layer: Handles single message exchanges between endpoints using one of the four basic message types.
    - Confirmable (CON): Requires an ACK.
    - Non-confirmable (NON): Requires no ACK. It is essentially a fire-and-forget message or broadcast.
    - Acknowledgement (ACK): Acknowledges a CON message.
    - Reset (RST): Indicates that a CON message has been received but the context is missing.
  - The transaction layer also supports multicasting and congestion control:
> **Megjegyzés (kivonatoló):** a dia „RFC7228"-at említ a CoAP kapcsán; a szöveg a dián így szerepel. A mondat a diát záró kettősponttal csonkán ér véget.

### 51. dia – (záródia) Köszönöm a Figyelmet!

### 52. dia – WebSocket (wikipedia)
- Kétirányú, duplex kommunikációs csatornák kiépítését teszi lehetővé egyetlen TCP kapcsolaton
  - Webböngészőben futó alkalmazás képessé tételére a szerverrel való kétirányú kommunikációra
  - A WebSocketet megelőzően nem volt lehetséges komplexebb, a szerverrel valós idejű kommunikációt igénylő webes alkalmazást a HTTP-kapcsolat nem rendeltetésszerű használata nélkül megvalósítani
- Fő cél a webböngészőkben és webszervereken való implementáció, más kliens-szerver megoldásokban is használható
- A WebSocket API-t a W3C szabványosítja, míg a WebSocket protokollt az IETF az RFC 6455-ben írja le

---

## Bluetooth és BLE (`IOT-BLE.pdf`)

### 1. dia – (címdia) BLE (Bluetooth Low Energy) – Szenzorhálózatok, IoT rendszerek

### 2. dia – Bluetooth és BLE
> **Ábra:** Táblázat a Bluetooth verziókról (forrás: androidauthority.com, history of Bluetooth). Oszlopok: Data Transfer Speed | Typical Max Range | Key New Features.
>
> | Verzió | Data Transfer Speed | Typical Max Range | Key New Features |
> |---|---|---|---|
> | Bluetooth 1.0 (1999) | 0.7 Mbps | ~10m (33 ft) | – |
> | Bluetooth 2.0 (2004) | 1 Mbps core; 3 Mbps with EDR | ~30m (100 ft) | Enhanced Data Rate (EDR); Secure Simple Pairing (BT 2.1) |
> | Bluetooth 3.0 (2009) | 3 Mbps with EDR (24 Mbps over HS 802.11 link) | ~30m (100 ft) | High Speed (HS); L2CAP Enhanced Modes; Enhanced Power Control |
> | Bluetooth 4.0 (2013) | 3 Mbps with EDR; 1 Mbps Low Energy | ~60m (200 ft) | Low Energy (BLE); Core Specification Addenda 1-4 (BT 4.1); IoT features (BT 4.2) |
> | Bluetooth 5 (2017) | 3 Mbps with EDR; 2 Mbps Low Energy | ~240m (800 ft) | Slot Available Masking (SAM); LE Long Range; Core Specification Addenda 6 (BT 5.1); LE Audio (BT 5.2) |
>
> A Bluetooth 4.0 sorra kék nyíl mutat, felirata: „Low Energy”.

### 3. dia – BLE ≠ Bluetooth Light
> **Ábra:** Három egymás melletti protokollverem, alul rádiós hullám-szimbólumokkal összekötve (forrás: Getting Started with BLE).
> - Bluetooth (classic or BR/EDR), alulról felfelé: BR/EDR PHY; Link Manager; L2CAP; RFCOMM; SPP.
> - Bluetooth SMART READY (dual mode or BR/EDR/LE), alulról felfelé: BR/EDR + LE PHY (teljes szélesség); Link Manager (bal) és Link Layer (jobb); L2CAP (teljes szélesség); RFCOMM (bal) és SMP, ATT (jobb); SPP (bal), GAP, GATT (jobb).
> - Bluetooth SMART (single mode or BLE), alulról felfelé: LE PHY; Link Layer; L2CAP; SMP és ATT; GAP és GATT.

### 4. dia – Protokollok és profilok
- Protokoll: a BLE megoldások szabványos építő kövei – horizontális rétegek, az adatcseréhez szükséges elemek (csomag formátumok, routing, multiplexing, encoding/decoding)
- Profil: azt adja meg, hogy egy adott feladat teljesítéséhez milyen módon kell a protokollokat használni – vertikális szeletek
  - Generikus profilok, ezeket a szabvány definiálja (pl. GAP és GATT)
  - Felhasználási eset implementálásához szükséges profilok – ezek egy része a BT SIG által definiált/elfogadott, míg mások gyártó specifikusak
> **Ábra:** Bluetooth SMART (single mode or BLE) verem (forrás: Getting Started with BLE), felülről lefelé: GAP | GATT; SMP | ATT; L2CAP; Link Layer; LE PHY.

### 5. dia – Pár fogalom
- Link Layer szint
  - Nincs aktív kapcsolat
    - Advertiser: elérhetőségét hirdető eszköz (ún. advertising csomagokkal)
    - Scanner: eszközöket (advertising csomagokat) kereső eszköz
  - Aktív kapcsolat kiépül(t)
    - Master: a kapcsolatot kezdeményező eszköz (magasabb az erőforrás igénye)
    - Slave: az elérhetőségüket hirdető és a kapcsolódási kérést elfogadó eszköz
- Attribute protocol szint
  - Client: adatot kér a szervertől (vagy adatot frissít a szerveren)
  - Server: végrehajtja a kliens kérését és választ küld rá
- Master és Slave eszköz is lehet Client vagy Server (vagy mindkettő egyszerre)!

### 6. dia – Protokollok és profilok (LE PHY, Link Layer)
- LE PHY: Physical Layer
  - Az analóg kommunikációért felelős réteg – analóg jelek kódolása és dekódolása, digitális jelek előállítása
  - 2.4 GHz ISM (Industrial, Scientific, and Medical) sáv
- Link Layer
  - Ez az egyelen hard real-time réteg
  - A következőkért felel: advertising, scanning, and creating/maintaining connections
- L2CAP: Logical Link Control and Adaption Protocol
- SMP: Security Manager
- ATT: Attribute Protocol
- GAP: Generic Access Profile
- GATT: Generic Attribute Profile
> **Ábra:** ugyanaz a BLE verem, mint a 4. dián (GAP|GATT; SMP|ATT; L2CAP; Link Layer; LE PHY).

### 7. dia – Protokollok és profilok (L2CAP, SMP)
- LE PHY: Physical Layer
- Link Layer
- L2CAP: Logical Link Control and Adaption Protocol
  - Protokoll multiplexing: felsőbb rétegbeli protokollok → BLE csomag formátum
  - Csomagok szétbontása és összeillesztése
- SMP: Security Manager
  - kulcs alapú megoldás,
  - kapcsolat titkosítás
  - felek megbízható azonosítása
- ATT: Attribute Protocol
- GAP: Generic Access Profile
- GATT: Generic Attribute Profile
> **Ábra:** ugyanaz a BLE verem (GAP|GATT; SMP|ATT; L2CAP; Link Layer; LE PHY).

### 8. dia – Protokollok és profilok (ATT, GATT)
- LE PHY: Physical Layer
- Link Layer
- L2CAP: Logical Link Control and Adaption Protocol
- SMP: Security Manager
- ATT: Attribute Protocol
  - kliens/szerver protokoll attribútumok kezelésére
  - A szerver által tárol adatok ún. attribútumok formájában tárolódnak, amelyeket UUID azonosít
  - A kliens attribútum írási és olvasási műveleteket kezdeményezhet
- GAP: Generic Access Profile
- GATT: Generic Attribute Profile
  - ATT-n alapuló, magasabb réteg béli elem
  - Szolgáltatásokat definiál, amelyekhez adatok tartoznak
  - Meghatározza az adatok szervezését és cseréjét
> **Ábra:** ugyanaz a BLE verem (GAP|GATT; SMP|ATT; L2CAP; Link Layer; LE PHY).

### 9. dia – Protokollok és profilok (GAP)
- LE PHY: Physical Layer
- Link Layer
- L2CAP: Logical Link Control and Adaption Protocol
- SMP: Security Manager
- ATT: Attribute Protocol
- GAP: Generic Access Profile
  - Meghatározza, hogy az eszközök alacsony szinten hogyan kommunikálnak egymással
    - service discovery
    - connection
    - security operations, stb.
- GATT: Generic Attribute Profile
> **Ábra:** ugyanaz a BLE verem (GAP|GATT; SMP|ATT; L2CAP; Link Layer; LE PHY).

### 10. dia – GAP esetek
- A GAP az eszközök közötti kommunikáció alábbi dimenzióit definiálja:
  - Szerepek (Roles): négyféle szerep, amely meghatározza, hogy az eszköz miként kapcsolódik be a kommunikációba
  - Üzemmódok (Modes): a szerepek további finomítása, eszközök különféle – időben változó – állapotainak jelölésére
  - Eljárások (Procedures): adott cél elérése (feladat végrehajtása) érdekében végrehajtott akciók egymásutánja
  - Biztonság (Security): az, ami…
> **Megjegyzés (kivonatoló):** a Biztonság pont a dián megszakad („az, ami…”), nincs befejezve.

### 11. dia – Szerepek
- A GAP az alábbi négy szerepet határozza meg:
  - Broadcaster: csak adás alapú (jóváhagyást nem váró), kapcsolat mentes eset, amikor a szereplő broadcast üzenet formájában küld ki hirdetési (advertisting) csomagokat, benne foglalt limitált mennyiségű adattal – nem is tudja/érdekli, hogy veszi-e valaki egyáltalán
  - Observer: a broadcaster párja, ami a broadcast üzenetekre figyel
  - Central: link szintű „master”, ami a kapcsolatok kezdeményezője és egy időben több kapcsolatot is kezel(het). A central szereplő figyeli a hirdetési üzeneteket és csatlakozást kezdeményez a kiválasztott eszközhöz
  - Peripheral: link szintű „slave”, amely hirdetési üzeneteket küld és csatlakozási kérésekre vár a central szereplőtől
- Egy eszköz egy időben több szerepben is lehet

### 12. dia – Egy kis konfúzió…
- Link Layer szint
  - Nincs aktív kapcsolat
    - Advertiser: elérhetőségét hirdető eszköz
    - Scanner: eszközöket (advertising csomagokat) kereső eszköz
  - Aktív kapcsolat kiépül(t)
    - Master: a kapcsolatot kezdeményező eszköz
    - Slave: az elérhetőségüket hirdető és a kapcsolódási kérést elfogadó eszköz
- GATT
  - Client: adatot kér a szervertől
  - Server: végrehajtja a kliens kérését és választ küld rá
- GAP
  - Broadcaster
  - Observer
  - Central: link szintű „master”
  - Peripheral: link szintű „slave”

### 13. dia – (GAP üzemmódok és eljárások táblázatai)
> **Ábra:** Két táblázat (forrás nincs megadva), a második az elsőtől jobbra lejjebb eltolva.
>
> Felső táblázat (üzemmódok):
>
> | Mode | Applicable Role(s) | Applicable Peer Procedure(s) |
> |---|---|---|
> | Broadcast | Broadcaster | Observation |
> | Non-discoverable | Peripheral | N/A |
> | Limited discoverable | Peripheral | Limited and General discovery |
> | General discoverable | Peripheral | General discovery |
> | Non-connectable | Peripheral, broadcaster, observer | N/A |
> | Any connectable | Peripheral | Any connection establishment |
>
> Alsó táblázat (eljárások):
>
> | Procedure | Applicable Role(s) | Applicable Peer Mode(s) |
> |---|---|---|
> | Observation | Observer | Broadcast |
> | Limited discovery | Central | Limited discoverable |
> | General discovery | Central | Limited and General discoverable |
> | Name discovery | Peripheral, central | N/A |
> | Any connection establishment | Central | Any connectable |
> | Connection parameter update | Peripheral, central | N/A |
> | Terminate connection | Peripheral, central | N/A |

### 14. dia – (GAP táblázatok: Broadcast kiemelés)
> **Ábra:** Ugyanaz a két táblázat, mint a 13. dián (Mode / Procedure). A felső táblázat „Broadcast” sorára nyíl mutat egy szürke szövegdoboz felé:
> „Broadcaster egyirányú adatküldése Observerek felé (advertising). Nincs visszajelzés. Tartalmazhat limitált hosszú felhasználói adatot (31 byte)”

### 15. dia – (GAP táblázatok: felderítési módozatok kiemelés)
> **Ábra:** Ugyanaz a két táblázat, mint a 13. dián. A felső táblázat Non-discoverable / Limited discoverable / General discoverable soraira kapcsos zárójel mutat egy szürke szövegdoboz felé:
> „Különféle felderítési módozatok. Limited: csak időszakosan hirdet, egyre kevésbé használt”

### 16. dia – (GAP táblázatok: Directed Connectable)
> **Ábra:** Ugyanaz a két táblázat, mint a 13. dián. A felső táblázat „Any connectable” sorától nyíl mutat lefelé egy szürke szövegdobozra:
> „+1: Directed Connectable mode: „fast reconnect””

### 17. dia – GATT
- Újra
  - Client: adatot kér a szervertől
  - Server: végrehajtja a kliens kérését és választ küld rá
- Universally unique identifier (UUID):
  - 128-bit (16 bytes) szám, ami nagy valószínűséggel világ szinten egyedi
  - UUID szabványos: ITU-T Rec. X.667, más néven ISO/IEC 9834-8:2005
  - Hatékonysági okokból (a 27 byte payload-on belül a 16 byte túl sok lenne) a BT specifikáció definiál egy 16 bites és egy 32 bites UUID formátumot is. Ezek a specifikációban megadott módon és értékekkel szabványos 128 bites értékké alakíthatók
- Attribútumok
  - A legkisebb önállóan címezhető és értelmezhető adat egység
  - Az attribútumok a szerveren vannak tárolva, és a kliens eléri őket (akár módosításra is)

### 18. dia – GATT attribútumok
> **Ábra:** Attribútum-táblázat, oszlopok: Handle | Type | Permissions | Value | Value length.
>
> | Handle | Type | Permissions | Value | Value length |
> |---|---|---|---|---|
> | 0x0201 | UUID1 (16-bit) | Read only, no security | 0x180A | 2 |
> | 0x0202 | UUID2 (16-bit) | Read only, no security | 0x2A29 | 2 |
> | 0x0215 | UUID3 (16-bit) | Read/write, authorization required | "a readable UTF-8 string" | 23 |
> | 0x030C | UUID4 (128-bit) | Write only, no security | {0xFF, 0xFF, 0x00, 0x00} | 4 |
> | 0x030D | UUID5 (128-bit) | Read/write, authenticated encryption required | 36.43 | 8 |
> | 0x031A | UUID1 (16-bit) | Read only, no security | 0x1801 | 2 |
>
> Két szürke megjegyzés nyíllal: a Handle oszlopra mutat: „Attribútum egyedi, perzisztens azonosítója a szerveren”; a Type oszlopra mutat: „Lehet szabványos (pl. pulzusszám, hőmérséklet) vagy egyedi”.

### 19. dia – Attribútum hierarchia
- Service: koncepcionálisan összetartozó attribútumok összessége. Kb. osztály az OO világban
- Karakterisztika: adat konténer, amely metaadatot (pl. engedélyezett műveletek) és adat értéket tárol
> **Ábra:** „GATT server” keret, benne egymásba ágyazva: Service (1) → két Characteristic, mindegyikben szaggatott keretes Descriptor (+ „…”); a szerveren belül második Service → egy Characteristic → Descriptor (+ „…”); a végén „…”.

### 20. dia – GATT Heart Rate Service
> **Ábra:** „Heart Rate Service” attribútum-táblázat, oszlopok: Handle | UUID | Permissions | Value. Egy Service keretben két Characteristic, az elsőben egy Descriptor.
>
> | Elem | Handle | UUID | Permissions | Value |
> |---|---|---|---|---|
> | Service | 0x0021 | SERVICE | READ | HRS |
> | Characteristic 1 (deklaráció) | 0x0024 | CHAR | READ | NOT\|0x0027\|HRM |
> | Characteristic 1 (érték) | 0x0027 | HRM | NONE | bpm |
> | Descriptor (az 1. Characteristic-ben) | 0x0028 | CCCD | READ/WRITE | 0x0001 |
> | Characteristic 2 (deklaráció) | 0x002A | CHAR | READ | RD\|0x002C\|BSL |
> | Characteristic 2 (érték) | 0x002C | BSL | READ | finger |
>
> Alul felirat: „Notify Only!”

### 21. dia – Implementációs lehetőségek
> **Ábra:** Három architektúra, mindegyik rádiós jel-szimbólummal.
> - System on Chip: egy „SoC” doboz, benne felülről: Application, Host, Controller (szaggatott keretek); a Controller kapcsolódik a rádióhoz.
> - Dual IC over HCI: felül „Main CPU” (Application, Host), alul különálló „Controller” chip; a kettő között kétirányú nyíl, felirata „HCI over UART/USB”.
> - Dual IC (Connectivity Device): felül „Main CPU” (Application), alul „Connectivity Device” (Host, Controller); a kettő között kétirányú nyíl, felirata „Proprietary Protocol”.

### 22. dia – Fejlesztés támogatás (tesztelés)
- Mobil megoldások (iOS és Android is)
- BLE sniffer (+ protocol analyzer)
  - Nem éppen olcsó
  - Low-cost (pl.): BlueFruit BLE sniffer ($25) + Wireshark
  - Ehhez azért érteni kell ☹
> **Ábra:** [Kép: mobilalkalmazások (LightBlue képernyőkép, „BLE Tool”, „BLE Scanner” ikonok, appstore-találatok), USB BLE sniffer panel, Wireshark logó] – csak illusztráció.


## Üzenetsorok / Message Queues (`MQ.pdf`)

### 1. dia – (címdia) Üzenetsorok – Message Queues

### 2. dia – Probléma felvetés
- Élet a monolit alkalmazásokon túl
- Többé-kevésbé független építő kockákból épülő rendszerek
  - Eltérő technológia
  - Eltérő fejlesztők
  - Eltérő életciklus
- Laza csatolás
  - Fejlesztéskor nem is tudjuk, ki fogja igénybe venni a szolgáltatásunkat
  - A „termelő” nem tudja (nem is érdekli) ki lesz a „fogyasztó”

### 3. dia – Technológiák
- Távoli szolgáltatás elérés
  - REST API
  - gRPC
- Üzenetsorok (message queue)
  - RabbitMQ
  - Kafka
  - Redis MQ (in-memory)
  - ZeroMQ
  - IBM MQ (gyerekkori nevén: MQ Series)

### 4. dia – Távoli szolgáltatás elérés
- A szerver (szolgáltató) távolról elérhető
- szolgáltatásokat kínál - szabványos interfészen
  - REST
  - gRPC
- A kliensnek "ismernie" kell a szervert
- Alapvetően "poll" modell (a szerver szempontjából), push:
  - kiváltás rendszeres poll (Read) művelettel
  - visszirányú szolgáltatás (és ekkor lehet üzenni)

### 5. dia – Távoli szolgáltatás elérés (REST, gRPC)
- REST műveletek (metódusok)
  - Create (POST)
  - Read (GET)
  - Update (PUT)
  - Partial Update (PATCH)
  - Delete (DELETE)
- REST: van szinkron és aszinkron megoldás is, de terhelés elosztás horizontális skálázást és LB-t kíván
- gRPC: távolról hívható függvények (metódusok)
  - Bináris payload: ProtoBuf

### 6. dia – Üzenetsorok
- Klasszikus értelemben egy FIFO típusú üzenetsor
- A küldő és a fogadó teljesen függetlenek, nem is kell, hogy ismerjék egymást – de mindenkinek ismernie kell a brókert
- Tipikus megoldás a témák (topikok) használata
  - küldő ide küld (publish)
  - fogadó innen vár (subscribe)
- A küldők és a fogadók között időben is elválasztjuk a kommunikációt
  - de vannak timeout-ok
  - különböző szintű kézbesítési garanciák
- Terhelés elosztás könnyen lehetséges ("competing consumers")
- Maga az üzenetsor egy jó monitorozási pont is lehet az üzemeltetés során

### 7. dia – (fejezetcím) MQ Használati esetek (alcím: „Köszi, ChatGPT”)

### 8. dia – Mikroszervizek közötti kommunikáció
- A mikroszervizek asynchronous módon kommunikálnak MQ-n keresztül, így:
  - nem terhelik egymást közvetlenül,
  - nem függnek attól, hogy a másik épp elérhető-e.
- Példa:
  - Egy webshop „OrderService” küld egy üzenetet a orders queue-ba, amikor új rendelés érkezik.
  - A „BillingService” és „ShippingService” külön fogyasztóként figyelik ugyanazt a queue-t (vagy topicot).
  - Ha az egyik épp nem elérhető, az üzenet a sorban marad — nincs adatvesztés.

### 9. dia – Pénzügyi tranzakciók feldolgozása
- Banki vagy fintech rendszerekben az MQ-t használják:
  - tranzakciók sorrendiségének és megbízhatóságának garantálására,
  - különböző backend rendszerek közti adatátvitelre (pl. kártyaautorizáció, könyvelés).
- Példa:
  - IBM MQ / Kafka közvetíti a „Payment Gateway” és a „Ledger Service” közti üzeneteket.
  - Egy üzenet = tranzakció. Ha bármi hiba van, az MQ újra kézbesíti, vagy DLQ-ba (dead letter queue) kerül.

### 10. dia – IoT és szenzoradatok gyűjtése
- Több ezer vagy millió eszköz (IoT node) küld adatot a központi szervernek üzenetsoron keresztül.
- Példa:
  - Szenzorok MQTT-n publikálnak (/sensor/temperature topicokra).
  - A broker (pl. EMQX, Mosquitto, RabbitMQ MQTT plugin) átveszi, majd backend feldolgozó olvassa.
  - MQ biztosítja, hogy ne vesszen el adat, ha a szerver túlterhelt.

### 11. dia – Email / SMS / push értesítések kezelése
- Ha egy alkalmazásban sok üzenetet kell küldeni, az MQ pufferként működik:
  - a frontend csak „beadja” a feladatot a queue-ba,
  - a háttérben dolgozó „NotificationWorker” kiszolgálja az üzeneteket.
- Előny: nem fagy le az alkalmazás, ha pl. egy e-mail küldése 2 másodpercig tart.

### 12. dia – Adatfeldolgozó pipeline-ok, loggyűjtés
- Nagy rendszerekben a komponensek nem közvetlenül kommunikálnak, hanem MQ-n keresztül küldik az adatokat feldolgozási lépések között.
- Példa:
  - Webszerver → MQ → Log feldolgozó → Elasticsearch
- MQ biztosítja, hogy ha az ES leáll, az adatok később is beérkeznek.

### 13. dia – Batch vagy időzített feldolgozás
- Ha egyszerre sok beérkező feladat van, az MQ segít a terheléselosztásban:
  - a queue-ban állnak a feladatok,
  - a „worker” folyamatok egyenletesen dolgozzák fel őket (load balancing).
- Példa: képfeldolgozó, adatimport, e-mail kampány feldolgozás.

### 14. dia – Összefoglaló
| Felhasználás | MQ szerepe | Tipikus rendszerek |
|---|---|---|
| Mikroszervizek | Aszinkron kommunikáció | RabbitMQ, Kafka |
| Pénzügy | Megbízható tranzakcióátvitel | IBM MQ, Kafka |
| IoT | Szenzoradat-közvetítés | MQTT, EMQX, RabbitMQ |
| Értesítések | Terheléscsökkentés | RabbitMQ, SQS |
| Log / event feldolgozás | Streaming pipeline | Kafka, NATS |
| Batch / háttérmunka | Queue + load balancing | Redis Queue, RabbitMQ |

### 15. dia – MQTT
- az MQTT (Message Queuing Telemetry Transport) valóban üzenetsoron alapuló kommunikáció, de nem klasszikus MQ rendszer
  - MQTT = könnyű, IoT-eszközökhöz való, valós idejű pub/sub protokoll.
  - Klasszikus MQ = megbízható, tartós, szerveroldali feldolgozásra szánt üzenetközvetítő rendszer.

### 16. dia – (fejezetcím) MQTT vs Enterprise MQ (alcím: „Ismét köszi, ChatGPT”)

### 17. dia – Alapfilozófia
| MQTT | Klasszikus MQ |
|---|---|
| Könnyű, kis overheadű protokoll, főleg IoT eszközökhöz (kis sávszélesség, instabil kapcsolat). | Nehézsúlyú, garantált kézbesítésű üzenetközvetítő rendszerek (vállalati, szerveroldali kommunikáció). |
| Eredetileg gép–gép (M2M) kommunikációra készült. | Alkalmazás–alkalmazás kommunikációra, adatfeldolgozásra, mikroszervizekhez. |

### 18. dia – Kommunikációs modell
| Tulajdonság | MQTT | Klasszikus MQ |
|---|---|---|
| Modell | Publish–Subscribe (topic alapú) | Queue–Consumer (sor alapú) |
| Üzenet célja | Több előfizető is megkapja (broadcast) | Egy consumer dolgozza fel (load balance) |
| Tárolás | Átmeneti, opcionális (QoS, retain) | Tartós (disk, ack, DLQ st[…]) |
> **Megjegyzés (kivonatoló):** a Klasszikus MQ „Tárolás” cella vége le van vágva a dián („DLQ st…”, valószínűleg „stb.”); nem találgatom tovább.

### 19. dia – Tartósság és garanciák
| Jellemző | MQTT | Klasszikus MQ |
|---|---|---|
| QoS 0 – at most once (nem garantált) | ✓ van | (üres) |
| QoS 1 – at least once | ✓ van | (üres) |
| QoS 2 – exactly once (ritka, lassabb) | ✓ van | ✓ (pl. IBM MQ, Kafka tranzakciók) |
| Tartós tárolás | opcionális (retain, persistent session) | általában kötelező |
| Ack / retry mechanizmus | egyszerű, kliens oldali | komplex (transaction, ack, DLQ stb.) |

### 20. dia – Tipikus felhasználás
| MQTT | Klasszikus MQ |
|---|---|
| IoT, szenzoradatok, okoseszközök, mobil kliensek. | Mikroszervizek, backend rendszerek, banki és vállalati folyamatok. |
| Eszköz → szerver adatküldés (telemetria). | Szolgáltatás → szolgáltatás közti feldolgozás (üzleti logika). |

### 21. dia – MQTT legfontosabb tulajdonságai
| Szolgáltatás | Leírás |
|---|---|
| Publish/Subscribe modell | topic-alapú, laza kapcsolású kommunikáció |
| QoS szintek | üzenetkézbesítés megbízhatósági fokozatai |
| Retained üzenet | az utolsó üzenet megőrzése új klienseknek |
| Session és Last Will | állapotkezelés, automatikus lekapcsolási értesítés |
| Shared subscription (v5) | load balancing több fogyasztó között |
| Biztonság | TLS, hitelesítés, ACL |
| Wildcardok | rugalmas topic-szűrés |
| Könnyű protokoll | IoT, mobil és beágyazott rendszerekhez optimalizálva |

### 22. dia – Topic struktúra (példa)
> **Ábra:** Bal oldalon fa-lista, jobb oldalon a belőle képzett topic-ok.
> - v1/
>   - sensors/
>     - `<location>/` # garden, greenhouse, …
>       - air/
>         - `<height>/` # ground | h2m
>           - temp
>           - rh
>       - soil/
>         - `<depth>/` # d5cm, d10cm, ...
>           - temp
>           - moisture
>   - status/
>   - meta/
>
> Példa topic-ok: v1/sensors/garden/air/ground/temp; …/air/ground/rh; …/air/h2m/temp; …/air/h2m/rh; v1/sensors/garden/soil/d10cm/temp; …/soil/d10cm/moisture; …/soil/d30cm/temp; …/soil/d30cm/moisture; v1/sensors/greenhouse/air/h2m/temp; ...

### 23. dia – Topic struktúra (példa, status és meta)
- v1/
  - sensors/
  - status/
    - `<device>/_id`
  - meta/

| Cél | Példa |
|---|---|
| Eszközazonosítás | `v1/meta/device/<device_id>/info` – JSON formátumban, itt van lokáció is! |
| Mérési pont leírása | `v1/meta/<helyszin>/soil/d5cm/label` – olvasható név |
| Mérési mélység | `v1/meta/<helyszin>/soil/d5cm/depth_cm` |
| Egységek rögzítése | `v1/meta/units/<param>` – pl. °C, % |
| Szenzor kalibráció | `v1/meta/<helyszin>/soil/d5cm/calibration` – JSON (pl. {"offset": -0.3}) |
| GUI címkék | `v1/meta/<helyszin>/display_name` |

---

## HA embedded systems – Availability (kiegészítő anyag) (`HA-IoT-eng-1.pdf`)

Egyetlen dia sem támogatja a 11–15. tételek egyetlen részét sem (a pakli a rendelkezésre állásról / megbízhatóságról szól), ezért nincs átírt dia.

### Kihagyott diák
- 1. dia – HA embedded systems (címdia)
- 2. dia – Availability, CIA triad
- 3. dia – Availability értékek, leállási idők
- 4. dia – MTBF, MTTR, availability képlet
- 5. dia – Multi node system with spares
- 6. dia – Multi node system with spares (ismétlés)
- 7. dia – Classical availability categories, IDC
- 8. dia – New categorization scheme, IDC
- 9. dia – New categorization scheme, IDC (folyt.)
- 10. dia – Reliability, failure types
- 11. dia – Reliability, failure models
- 12. dia – Reliability, redundancy types
- 13. dia – Lab Session, web-based tool
- 14. dia – Lab Session, 3D designs
- 15. dia – Lab Session, circuits
- 16. dia – Lab Session, codeblocks

## HA embedded systems – Architectural Questions (kiegészítő anyag) (`HA-IoT-pres-2.pdf`)

Egyetlen dia sem támogatja a 11–15. tételek egyetlen részét sem (architekturális kompromisszumok, hibakezelés, anomália-detektálás), ezért nincs átírt dia. A 31. dia üres, a 32. dia dekoratív zárókép ("Do you speak MATLAB?").

### Kihagyott diák
- 1. dia – Architectural Questions (címdia)
- 2. dia – Balancing between requirements
- 3. dia – Availability vs Reliability
- 4. dia – Safety, liveness, fairness
- 5. dia – Accidental Systems
- 6. dia – Availability vs Reliability, safety
- 7. dia – Example cases, comparator units
- 8. dia – Usefulness vs Safety
- 9. dia – Security vs Performance vs Safety
- 10. dia – Usability, security, safety tension
- 11. dia – Performance vs Reliability
- 12. dia – Budget, time-to-market constraints
- 13. dia – Next: error detection/handling
- 14. dia – Fault, Error, Failure
- 15. dia – Fault, Error, Failure (ábra)
- 16. dia – Error detection, anomaly detection
- 17. dia – Anomaly detection, point anomaly
- 18. dia – Anomaly detection, contextual anomaly
- 19. dia – Anomaly plausibility given history
- 20. dia – History of the system
- 21. dia – Anomaly detection algorithms
- 22. dia – Markov chains, states
- 23. dia – Markov chains, probability matrix
- 24. dia – Looking for an anomaly
- 25. dia – Rejuvenation and Recovery Blocks (divider)
- 26. dia – Rejuvenation
- 27. dia – Rejuvenation, periodic replacement
- 28. dia – Recovery Blocks
- 29. dia – Recovery Block, Heisenbugs
- 30. dia – Exception handling, Safe State
- 31. dia – (üres dia)
- 32. dia – Do you speak MATLAB? (záró)
