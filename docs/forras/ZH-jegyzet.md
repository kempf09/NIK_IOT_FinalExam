# ZH-jegyzet – hallgatói jegyzet a Szenzorhálózatok, IoT rendszerek tárgyhoz

Ez a fájl egy hallgatói jegyzet (zárthelyi dolgozatra készült összefoglaló, 2023. november, 6 oldal) szöveges átirata. A 11–15. tétel tananyagának **második forrása** a `NIXSI1IBNE.md` (hivatalos előadásdiák) mellett; a tanuló kérésére került be, mert olyan részeket is tartalmaz, amelyek a diákon nincsenek (pl. energiasűrűség, teljesítménysűrűség, a vezeték nélküli technológiák hatótáv szerinti csoportosítása).

## Konvenciók

- A szöveg a jegyzet szavaival, az eredeti nyelven (magyar, helyenként angol) szerepel; csak a PDF-kinyerés tördelése lett felsorolássá alakítva.
- Az elírások a jegyzetben is így szerepelnek; javításuk a fájl végén, az „Elírások” részben található.
- Az ábrák szöveges leírásként szerepelnek (`> **Ábra:**`).
- **Ha a jegyzet és a diák eltérnek, a diák az irányadók.** Az ismert eltérések a fájl végén, az „Eltérések a diáktól” részben vannak.

## A jegyzet szövege
### 1) Bevezetés


IoT - network of physical objects that are embedded with sensors, software, and other technologies for the purpose of connecting and exhanging data with pther devices and systems over the internet

"thing" - is any object with embedded electronics that can transfer data over a network

M2M - machine to machine
- Auton=m eszk0z0k k0z0tti kommunikáció, humán közreműködés nélkül

IoT
- Központi rendszerbe aggregált adatok

SCADA
- Ipari verzélő eszközök, PLC alapon

### 2) Használati esetek

- Ipari
  - Megelőző karbantartás
  - Igények valós idejű kezelése
  - Energia felhasználás hatékonyság növelése
  - Biztonsági rendszerek, problémák detektálása
  - Szakértői rendszerek - ami amúgy emberi beavatkozást igényelne
- Fogyasztói
  - Okos otthonok
  - Viselhető eszközök
  - Háziállat követés
- Kereskedelmi
  - Kirakati célzott reklámok
  - Vevői viselkedés figyelése
  - Árukövetés (raktár, lopás)
  - Vezetői felelősség biztosítás objektív kockázatok alapján
  - Viselkedés figyelés szórakoztató központokban
- Egészségügyi
  - Otthonápolás
  - Prediktív és preventív egészségügy
  - Demens és idős emberek felügyelete
  - Eszköz nyílvántartás
  - Telemedicina
  - Beteg elesés/rosszullét érzékelés
- Szállítás és logisztika
  - Flotta követés
  - Városgondnoksági járművek útvonal tervezése (szemét, hó, takarítás)
  - Járműkövetés
  - jármű megelőző karbantartása
- Mezőgazdaság
  - Okos öntözés/trágyázás
  - Drón területvizsgálás
  - Időjárás monitorizálás
- Energia
  - Eszköz ellenőrzés távolról
    -  Fúrótorony
    -  Napelem
    -  Szélerőmű
    -  Veszélyes üzemek (atom)
  - Okos mérőeszközök
- Okos városok
  - Légszennyezettség
  - Mikroklíma
  - Igény alapú szemétszállítás
  - Közvilágítás
  - Okos öntözés
  - Okos parkolók
- Katonaság és kormányzat
  - Terrorfenyegetés azonosítás mozgási minták alapján
  - Tömeg monitorozás drónokkal
  - Robbanóanyag érzékelő szenzorok
  - Egységek valós idejű követése
  - Veszélyes/ellenséges területek megfigyelése

### 3) IoT elemek

- Devices - dolgok
  - Kapcsolat a világ és a digitális tér között
  - Érzékelők és beavatkozók
  - Szenzorok kialakitás szerint
    -  Hagyományos, MCU-hoz kell illeszteni
    -  Okos, egyenesen a rendszerre kapcsoloódik
- Gateways
  - "dolgok" és IoT platform közötti kapcsolat megteremtése
  - IP világ és az eszköz kommunikáció (BT, BLE, LoRa)
- IoT platform
  - Eszközök nyilvántartása
  - Kommunikáció a végpontokkal
  - Nyers adatok tárolása
- Application
  - Logika megvalósítása
  - Nagyvállalatokhoz kapcsolódás
  - Felhasználói felület

### 4) IoT tervezés


Top-down vs bottom-up megközelítések
- Honnan indítjuk a fejlesztést?
  - Eszköztől
  - Vagy platformtól

Biztonság, megbízhatóság akár szó szerint élet-halál kérdése lehet

Hibalehetőségek
- Kilépek és újra próbálom út nem járható, nem lehet ezeket újraíndítani, hanem mindig működniük kell
- Adatok parancsok értelmezése
  - Legyen egységesen méter vagy yard, de ne mindkettő

Sokáig nem fektettek nagy hangúlyt a biztonságra, de 2012 óta muszáj
- Confidentiality
  - titkosítás
- Integrity
  - Elektronikus aláírás
- Availability
  - Redundancia nem elég, sokféle megoldás külön-külön megoldásra
- Nincs tökéletes biztonság
- Nincs ingyen ebéd
  - Extra biztonság korlátozhatja a
    -  Funkcionalitást
    -  Használhatóságot
  - Kockázat elemés

### 5) Mérés és adatgyűjtés

- Fizikai jelből hogyan lesz adat?
- Közvetlen mérés - analóg szenzorokkal
  - Ellenállás vagy feszültségmérés alapján
  - Impulzus szám vagy szélesség
- Digitális jel alapú szenzorok
  - RS-232
  - I2C
  - CAN bus
  - 1 Wire

Szenzor adatlap kritikus a mérésekhez. El kell dönteni, mit akarunk mérni
- 3,6 R/h - nem jó, nem tragikus
- Pontosság
- Reagálási idő
- Hőmérséklet
- Kalibráció, konfigurálhatósák

Jelek időállandói
- Lassan változó jelek, gyorsan változó jelek
- Környezeti hőmérséklet változása
- Fénymérés
  - Állandó fény vagy vakú
  - Kézremegés
- Mért adat érvényességi ideje
  - Latency
- Mérési adatok gyűjtése
- Adat tömörítés - származtatott adatok használata

### 6) Beavatkozás


Adatból fizikai jel
- Két állapotú, diszkrét folytonosnak tekinthető
- Bináris output, PWM, DAC

Hol avatkozzunk be?
- Központban vagy a végeken? Vagy a kettő közt
- Idő
- Rendelkezésre álló adatok
- Rendelkezésre álló erőforrások
- Függés

### 7) Nagy rendszerek

- Központosított szolgáltatás/adat/algoritmus
- Elvárások a decentralizált algoritmusokkal szemben
  - Nincs teljes információ a rendszer állapotáról
  - Döntések a helyi információk alapján
  - Egyetlen gép meghibásodása miatt sem állhat meg az algoritmus
  - Nincs globális óra

### 8) Hibák, meghibásodások

- Meghibásodott rendszer - specifikációját nem képes ellátni
- Hibák csoportosítása
  - Alkalmi - egyszeri hiba
  - Ismétlődő hiba - nem reprodukálható, de jelentkezik
  - Állandó hiba - reprodukálható
- Meghibásodási modellek
  - Összeomlás (crash) - megáll, de előtte jó volt
  - Kiesés - válasz kimaradása
  - Időzítési hiba
  - Válaszhiba - van válasz, de rossz
  - Váratlan hiba - látszólag jó válasz, de mégis hibás
- Nincs tökéletes rendszer
  - Két hadsereg - jó folyamatok, hibás kommunikáció
  - Bizánci tábornok - rossz folyamatok, jó kommunikáció
- De a redundancia sem old meg mindent
- Availability növelése általában csökkenti a reliability-t és fordítva
- Safety - a rendszer nem csinál semmit rosszat soha
- Liveness - a rendszer néha csinál jót
- Fairness - ha a rendszer próbálkozik, akkor azok végbe mennek
- Esetfüggő, hogy mikor kell availability és mikor relability
  - Fontos a pontos mérés, még ha tovább is tart
  - Fontos a gyors mérés, de becsúszhat néhány rossz érték
- Security vs safety
  - Security
    -  Növelt biztonság, mindig a teljesítményben csökkenést jelent
    -  A rendszer használata legyen könnyű az arra jogosultaknak és nagyon nehéz azoknak, akik nem jogosultak
  - Safety
    -  A jogosultak számára nehéz legyen kárt tenni a rendszerbe.
      - Ne legyen a nagy piros gomb könnyen, véletlenül megnyomható helyen, inkább kicsit elrejtve a balesetek megelőzése érdekében
- Fault, error, failure
  - Fault - Programozó csinálhatja, bug-nak nevezzük
  - Error - hibás működés egy fault miatt nem várt, hibás eredményt dob
  - Failure - az errorok miatt a rendszer összeomlik és nem tudja ellátni a feladatát

### 9) (cím nélkül; tartalma alapján: energiaellátás)

  - Energia tárolása
    - Méret
    - Tömeg
    - Működési körülmények
    - Töltés
    - Élettartam
    - Biztonsági kérdések
  - Energiasűrűség Wh/kg
  - Teljesítménysűrűség kW/kg
    - Ez a kettő alapján kategorizáljuk
  - Energia források
    - Üzemi betáplálás (konnektor)
    - Generátor
    - Napelemek
    - Szélturbina
    - Nukleáris??? Wtf tengeralattjárót tervezünk?

### 10) Kommunikáció

- Műszaki kérdések
  - Technológia
    -  Vezetések/vezeték mentes
    -  Működési körülmények
      - Óceán feneke
      - Levegő
      - Űr
      - Láva
    -  Méret
  - Architektúra
  - Skálázhatóság
  - Teljesítmény
    -  Hatótáv
    -  Latency
    -  Sávszélesség
  - Security
  - Energiaigény
  - Hibalehetőségek, karbantartás
  - Költséget
    -  Bővítés/módosítás
    -  Üzemeltetés
  - Kockázat és jogi kérdések
    -  Engedélyek
    -  Időtállóság 2G, 3G, 4G

> **Ábra (a jegyzet 4. oldalán, a 10. pont után):** vezeték nélküli technológiák csoportosítása hatótávolság és adatsebesség szerint (a teljes felbontású képen ellenőrizve).
> - Vízszintes tengely: hatótávolság, logaritmikus: 10cm, 1m, 10m, 100m, 1km, 10km, 100km.
> - Függőleges tengely: adatsebesség, logaritmikus: 10 bps, 100 bps, 10 Kbps, 100 Kbps, 1 Mbps, 10 Mbps, 100 Mbps, 1 Gbps, 10 Gbps, 100 Gbps.
> - Egymásba ágyazott, lekerekített tartományok, címkével:
>   - **WPAN / WHAN / WFAN** (bal alsó tartomány, kb. 10 cm – néhány száz m, kb. 1 Mbps alatt): NFC (≈10 cm, ≈100 Kbps körül), RFID (≈10 cm, ≈100 bps), RFID UHF (≈10 m, ≈10 Kbps), Zigbee és Zwave (≈100 m alatt, ≈100–300 Kbps), Thread (≈100 m, ≈300 Kbps), Bluetooth 5 (≈100 m, ≈1–2 Mbps).
>   - **WLAN** (kb. 2–3 km-ig, az alsó tengelytől kb. 10 Gbps-ig): 802.11 (≈2 Mbps), 802.11 b (≈11 Mbps), 802.11 a és 802.11 g (≈50 Mbps), 802.11 n (≈500 Mbps), 802.11ad (≈2–7 Gbps, rövid hatótáv), 802.11 ac (≈5 Gbps), 802.11p (≈100–300 m, ≈5 Mbps).
>   - **V2V** (kis tartomány a WLAN szélén, ≈1 km): 802.11ah.
>   - **WWAN** (a legnagyobb, mindent körülvevő tartomány, 100 km-ig és 100 Gbps-ig): 802.11 af (≈1 km, ≈20 Gbps), WiMAX (≈1–2 km, ≈20 Mbps), 3GPP LTE (≈10 km, ≈100 Mbps), 5G (≈20 km, ≈300 Mbps–1 Gbps), LTE Cat 1 (≈10 km, ≈5 Mbps).
>   - **LPWAN** (jobb alsó tartomány, kb. 1 km – 100 km, 1 Mbps alatt): LTE Cat M1 (≈1 Mbps alatt), LoRa és LTE Cat-NB1 (≈10 Kbps körül), Weightless és NWave (≈100 bps), Sigfox (≈100 km, ≈100 bps).
>   - **WRAN** (jobb szélen, ≈100 km, ≈10 Mbps): 802.22.
> - A tartományok határai és a pontok helye a rajzról leolvasott közelítés (≈); a rajz nem ad pontos számokat.

> **Ábrák (a jegyzet 5. oldalán):** „THE EVOLUTION TO 5G” és „5G is coming in waves…” – ugyanaz a két ábra, mint az előadásdiákon (`IoT-ea-02a.pdf` 32. és 33. dia); leírásuk a `NIXSI1IBNE.md` fájlban.

### 11) Wi-Fi

- Előnyök
  - Elterjedt
  - Szabványos IEEE802.11
    -  Folyamatosan fejlődik
  - Több frekvencia tartomány támogatott
    -  White-Fi - white space spktrumot használnak
    -  Wi-Fi HaLow - alacsonyabb energiafelhasználású IoT rendszerekhez használjuk
- IoT felhasználás előnyei
  - Nativ IP támogatás
  - 1 GHz alatti spektrum
  - Energiatakarákos
  - Wi-Fi biztonság
  - 1 km hatótáv
  - Akadályokon keresztül is terjed

### 12) MQTT

- MQ Telemetry Transport
  - Publish/subscribe
  - Egyszerű
  - Alacsony sávszélesség, nagy latency és megbízhatatlan hálózatokra lett tervezve (robosztus)
  - Nem tárolja az üzeneteket, ha nincs feliratkozva senki, akkor törli és örökre elvesződik
- Architektúra
  - Kliens
    -  Ha üzenetet küld, akkor publisher
    -  Ha üzenetet kap, akkor subscriber
  - MQTT broker van a kommunikáció közepén

### 13) BLE - Bluetooth low energy

- BLE != bluetooth light
  - 3 van
    -  Bluetooth
      - basic
    -  Bluetooth smart ready
      - Dual mode
    -  Bluetooth smart
      - Single mode vagy BLE
- Szabványos
- Fogalmak
  - Link layer
    -  Nincs aktív kapcsolat - idle állapot
      - Advertiser
      - Scanner
    -  Van aktív kapcsolat
      - Master - a kapcsolatot kezdeményező eszköz (magasabb az erőforrás igénye)
      - Slave - elérhetőséget hirdet és kapcsolási kérést elfogdó szeköz
  - Attribute protokol szint
    -  Kliens
      - Adatot kér a szervertől
    -  Szerver
      - Végrehajtja a kliens kérését
  - GAP - generic access profile
    -  Szerepek
      - Broadcaster
        -  Csak adás
      - Observer
        -  Figyeli a broadcaster üzeneteket
      - Central
        -  Masterként viselkedik
      - Peripheral
        -  Slaveként viselkedik
    -  Üzemmódok
    -  Eljárások
    -  biztonság

## Elírások (a jegyzetben így szerepel → helyesen)

- „exhanging … pther devices” → „exchanging … other devices”
- „Auton=m eszk0z0k k0z0tti” → „Autonóm eszközök közötti”
- „Ipari verzélő eszközök” → „Ipari vezérlő eszközök”
- „Szenzorok kialakitás szerint … rendszerre kapcsoloódik” → „kialakítás … kapcsolódik”
- „újraíndítani” → „újraindítani”; „hangúlyt” → „hangsúlyt”; „Kockázat elemés” → „Kockázatelemzés”
- „konfigurálhatósák” → „konfigurálhatóság”; „relability” → „reliability”
- „white space spktrumot” → „white space spektrumot”; „Energiatakarákos” → „Energiatakarékos”
- „kapcsolási kérést elfogdó szeköz” → „kapcsolódási kérést elfogadó eszköz”
- „nyílvántartás” → „nyilvántartás”; „Nativ” → „Natív”; „robosztus” → „robusztus”; „Attribute protokol” → „Attribute protokoll”
- „Vezetések/vezeték mentes” → „Vezetékes / vezeték nélküli”; „Költséget” → „Költség”

## Eltérések a diáktól

- **MQTT (12. pont):** a jegyzet szerint az MQTT „nem tárolja az üzeneteket, ha nincs feliratkozva senki, akkor törli”. A diák ennél árnyaltabbak: szerintük a broker egy üzenetet megőrizhet (retained message), és azt minden később feliratkozó kliens megkapja; a munkamenet-állapotot is tárolhatja (`IoT-ea-02a.pdf` 47–48., `MQ.pdf` 19. és 21. dia). A tananyagban a diák szerinti változat az irányadó.
