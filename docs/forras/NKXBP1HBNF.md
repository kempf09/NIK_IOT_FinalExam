# Beágyazott eszközök programozása, kommunikációs protokollok – tudásbázis a 6–10. tételhez

Ez a fájl a tárgy (`NKXBP1HBNF`) hét **hivatalos jegyzetének** és egy diasorának (UART) rendszerezett, saját szavas kivonata, tankönyvi pótlásokkal. A 6–10. tétel tananyaga ebből készül; a PDF-eket nem kell újra elolvasni.

**Belső munkaanyag.** A tanulói oldalakon a forrásra, oldalszámra nem hivatkozunk.

## Konvenciók

- **Hivatkozás:** `(SPI 4)` = az SPI-jegyzet 4. oldala. Jelek: `1W` = 1-Wire (a fájl neve „UART-_Wire protokoll”), `SPI`, `I2C`, `SZI` = kimenetek, TTL/CMOS, szintillesztés, `LIN` = LIN és CAN bevezetés, `CAN`, `UJ` = UART-jegyzet, `UD` = UART-diasor (a dia sorszáma).
- **A–F fejezet:** a jegyzetek tartalma, tömörítve. **G fejezet (P1, P2 …):** pótlás a tételszöveg azon részeihez, amelyek a jegyzetekből hiányoznak.
- **`⚠ Hn`:** a jegyzet hibás vagy pontatlan helye, lásd a hibatáblázatot. A tananyagba a javított változat kerül.
- A jegyzet hivatalos: **számértékeknél és szóhasználatnál, ha nem hibás, a jegyzet az irányadó.** Ahol a jegyzet téved, a tananyag a helyeset tanítja, és „gyakori tévedés” formában megemlíti a másikat, hogy a tanuló a vizsgán ne lepődjön meg. **Csak valódi hiba kaphat „gyakori tévedés” címkét**; a táblázatban *(pontosítás)* jelű soroknál a jegyzet állítása elfogadható, csak kiegészítjük.
- **K fejezet:** a jelenlegi oldalak összevetése: mi marad, mi rövidül, mi marad ki.

## Lefedettség a 6–10. tételhez

| Tétel, tételrész | Hely | Mélység |
|---|---|---|
| **6** soros–párhuzamos, szinkron–aszinkron | UJ 3, 10; UD 3–4 | teljes (⚠ H57, H62) → P1–P3 |
| **6** UART felépítése, TX/RX, összekapcsolás | UJ 3–4, 7; UD 2–6 | teljes → P4–P6 |
| **6** adatkeret, START/STOP/adat/paritás | UJ 4–6; UD 5–8 | teljes (⚠ H52, H53, H55, H56) → P7–P8 |
| **6** baud rate, bitidő | UJ 4–6, 9; UD 9–12, 22 | teljes (⚠ H54, H60, H61) → P9–P10 |
| **6** adás, vétel folyamata | UJ 5–8; UD 7–8, 14, 17–18, 24–25, 30 | teljes (⚠ H58, H59) → P11–P12 |
| **6** adó- és vevőegység, blokkvázlat, idődiagram | UJ 5, 7; UD 7–8, 16 | teljes → P13–P15, rajzok: G6 |
| **7** elv, szinkron, master–slave, jelek | SPI 3–4 | teljes (⚠ H1, H46, H47) |
| **7** full-duplex, léptetőregiszterek | SPI 4–5 | teljes |
| **7** küldés, fogadás menete | SPI 4–5, 8 | jó (⚠ H2) → P16–P18 |
| **7** több slave, daisy-chain | SPI 5–7 | teljes (⚠ H3) → P19–P20 |
| **8** felépítés, topológia, címzés, több master | I2C 3–5, 7–8 | teljes (⚠ H5–H10, H45) |
| **8** open-drain, felhúzó | I2C 5–6 | teljes (⚠ H11, H12) |
| **8** START, STOP, Sr, átvitel, ACK/NACK | I2C 6–9 | teljes → P22, G6 |
| **8** arbitráció | I2C 3, 5, 7 (említés) | **alig** (⚠ H9) → P24–P25, G6 |
| **8** órajelnyújtás | I2C 9 | teljes |
| **8** fizikai korlátok | I2C 3, 6 | részleges → P26–P28 |
| **9** kimenettípusok | SZI 3–4 | jó (⚠ H14) → P29–P32 |
| **9** TTL/CMOS szintek, kompatibilitás | SZI 4–7 | teljes (⚠ H15–H18) → P33–P35 |
| **9** tiltott tartomány, jelváltás, Schmitt-trigger | SZI 5, 7–8 | teljes (⚠ H16, H19) → P36–P37 |
| **9** egyirányú illesztés (osztó, tranzisztor, Zener) | SZI 8–10 | teljes (⚠ H20–H22, H48) → P38–P40 |
| **9** kétirányú MOSFET | SZI 10–11 | teljes (⚠ H23, H24) → P41 |
| **10** fizikai felépítés, controller, transceiver | CAN 3–4; LIN 5–6 | teljes (⚠ H25–H27) → P42 |
| **10** differenciális jel, domináns/recesszív | CAN 3–5 | teljes (⚠ H28) → P43, rajz: G6 |
| **10** topológia, lezárás, sebesség–hossz | CAN 5 | teljes (⚠ H29) → P44–P46 |
| **10** adatkeret, azonosítók, mezők | CAN 6–10 | teljes (⚠ H30–H33) → P47–P48 |
| **10** arbitráció | CAN 6–8 | teljes (⚠ H31) |
| **10** CRC, ACK | CAN 8–10 | teljes (⚠ H34, H35) |
| **10** hibakeret, túlterhelési keret | CAN 10–12; LIN 5 (bitbeszúrás) | teljes (⚠ H36–H42, H50) → P49–P52 |

**Nem tételanyag** (a jegyzetben van, de a 6–10. tétel nem kérdezi): az 1-Wire protokoll, a LIN busz, az AVR SPI- és USART-regiszterei, a C-kódok. Rövid kivonatuk az F fejezetben; a tananyagba nem kerül be.

---

# A) UART (6. tétel)

## A1. Soros és párhuzamos átvitel (UJ 3, 10)

- Az adat bájtokban, bájtokból álló csomagokban jut el az adótól a vevőig.
- **Soros:** a bitek egymás után, ugyanazon a vezetéken mennek. Kevés vezeték, akár több méteres távolság is könnyen áthidalható. Ipari soros szabványok: RS-232, RS-422, RS-485.
- **Párhuzamos:** egy bájt 8 bitje egyszerre, 8 adatvezetéken megy. Gyorsabb, de 8 adatvezeték és még szinkronizáló/vezérlő vezeték is kell.
- Példa: ha egy bit 1 µs, egy bájt sorosan 8 µs, párhuzamosan 1 µs.

## A2. Szinkron és aszinkron átvitel (UJ 3, 10; UD 2–4)

- **Szinkron:** közös órajelvezeték van az eszközök között. **Aszinkron:** nincs közös órajel.
- Az aszinkron előnye: egy vezeték megspórolható. Hátránya: a küldés és a mintavételezés frekvenciáját előre egyeztetni kell, és azonosnak kell lennie.
- **UART:** Universal Asynchronous Receiver Transmitter. **USART:** szinkron módot is tud ⚠ H57. Vezetékek: UART: RxD, TxD, GND (3); USART szinkron módban még egy órajel (4).
- Szinte minden mikrovezérlőben megvan, külön áramköri egységként (periféria). Használat: mikrovezérlő ↔ mikrovezérlő, számítógép, szenzor; hibakeresés.

## A3. Két eszköz összekapcsolása, rétegek (UJ 3–4; UD 4–6)

- **Tx** (küldő) és **Rx** (fogadó) keresztben: az 1. eszköz Tx-e a 2. eszköz Rx-ére, és fordítva; a **GND** közös. Rajz: két doboz Tx, Rx, Gnd lábbal, két keresztező nyíl, egyenes földvezeték.
- Egy UART-kapcsolat két eszköz között jön létre. Irányonként egy adatvezeték kell, mellé közös GND.
- A protokoll egyszerű, ezért szoftverből, két digitális lábbal is megvalósítható, de csak kisebb sebességgel; a külön periféria a processzortól függetlenül küld és fogad. (UJ 6; UD 3)
- Öt réteg: **fizikai** (csatlakozók, három vezeték), **elektromos** (feszültségszint, itt TTL-jelszint: 3,3 V vagy 5 V), **logikai** (melyik feszültség a 0 és az 1: 0 V = 0, 3,3 V vagy 5 V = 1), **adat** (sebesség, adatbitek, STOP bitek, paritás), **alkalmazási** (a csomagok sorrendje, üzenetté alakítása).

## A4. Adatkeret (UJ 4–6; UD 5–8)

- Leggyakoribb: **8N1**: 1 START, 8 adatbit, 1 STOP = **10 bit**. Sorrend: START, D0 … D7, (paritás), STOP.

| Bit | Darab | Szint | Szerep |
|---|---|---|---|
| nyugalom | – | 1 | adásszünet |
| START | mindig 1 | 0 | a keret kezdete, a vevő erre készül fel |
| adat | 5–9 ⚠ H56 | 0 vagy 1 | D0 (LSB) elöl |
| paritás | 0 vagy 1 ⚠ H55 | 0 vagy 1 | hibajelzés, elhagyható |
| STOP | 1 vagy 2 | 1 ⚠ H53 | lezárja a keretet |

- A két eszközön ugyanazt a formátumot és sebességet kell beállítani.
- Idődiagram (UJ 5): felül a keret (START, D0–D7, PB, STOP), alatta impulzusok: a START-nál az 1 → 0 élnél (éldetektálás), az adat-, paritás- és STOP bitnél a bit közepén. Idődiagram (UD 7–8): START 0, adat **1 0 0 1 1 0 1 1** (D0-tól), STOP (a rajzon hibásan 0 ⚠ H53); 0xD9 = 11011001; a mintavételi pontok a bitek közepén, a START közepén is.

## A5. Baud rate és bitidő (UJ 4–6, 9; UD 9–12, 22)

- **Bitidő = 1 / baud rate.** 9600 bit/s: 1/9600 s ≈ **104 µs**, a fele **52 µs**.

| Baud rate | Bitidő | Hasznos bájt/s 8N1-nél ⚠ H54 |
|---|---|---|
| 4800 | 208,3 µs | 480 |
| 9600 | 104,2 µs | 960 |
| 19 200 | 52,1 µs | 1920 |
| 38 400 | 26,0 µs | 3840 |
| 57 600 | 17,4 µs | 5760 |
| 115 200 | 8,68 µs | 11 520 |

- A baud rate-et a rendszerórajel leosztásával állítják elő: **baud = f / (16 · (N + 1))**, ahol N az osztóregiszter egész értéke (AVR-nél UBRR), vagyis **N = f / (16 · baud) − 1**.
- N csak egész lehet, ezért eltérés maradhat. Példák: 8 MHz, 9600: N = 51, eltérés +0,2 %. 8 MHz, 115 200: N = 3, eltérés +8,5 %: nem használható. 11,0592 MHz, 115 200: N = 5, eltérés 0 %.
- Ideális, ha a rendszerórajel a baud rate 16-szorosának egész számú többszöröse (ekkor N pontosan egész) ⚠ H63. Ajánlott legnagyobb eltérés: **±2–3 %**. Nagyobb eltérésnél a vevő elcsúszik, és hibás bitet olvas.
- A pontos órajelhez külső kvarcot szokás használni, mert a belső oszcillátor nem elég stabil ⚠ H60.

## A6. Az adatküldés folyamata (UJ 5–8; UD 7, 14, 17–18, 24)

- Nyugalomban a Tx 1. A küldő egy bitidőre 0-ra viszi (START), kiadja a 8 adatbitet, a beállított paritásbitet, majd legalább egy bitidőre 1-et (STOP). Utána a vonal 1 marad, vagy rögtön jöhet a következő START.
- A periféria a processzortól függetlenül dolgozik. A program a bájtot az **adóregiszterbe** írja, miután ellenőrizte, hogy az üres. A bájt átkerül a küldő **léptetőregiszterbe**, onnan bitenként a Tx-re.
- Két jelzés: az **adóregiszter üres** (új bájt írható), és a **küldés befejeződött** (az utolsó bit is kiment) ⚠ H58.

## A7. Az adatfogadás folyamata (UJ 5–8; UD 8, 14, 17–18, 25, 30)

- A vevő figyeli az Rx vonalat. 1 → 0 váltás után **fél bitidőt** vár (52 µs), és újra megnézi: ha még mindig 0, valóban START jött.
- Ezután **bitidőnként** (104 µs) vesz mintát, így mindig a bitek közepén, egészen a STOP bitig.
- A bitek a fogadó **léptetőregiszterbe** kerülnek; a teljes bájt átkerül a **vevőregiszterbe**, és egy jelzőbit mutatja, hogy kiolvasható.
- Ha a program nem olvassa ki időben, adat vész el ⚠ H59. 9600 baudon kb. 1 ms-onként jön új bájt.
- Két mód: **lekérdezés** (a program folyton figyeli a jelzőbitet, ez leköti) és **megszakítás** (a kész bájt félbeszakítja a programot, egy rövid kiszolgáló rutin olvassa ki).

## A8. Blokkvázlat (UJ 7–8; UD 15–17)

- Három rész egy közös adatbuszon: **órajel-előállító** (osztóregiszter + baud rate generátor a rendszerórajelből), **adó** (adóregiszter → léptetőregiszter → Tx; paritásképző; adásvezérlő), **vevő** (Rx → adat-visszanyerő, azaz mintavevő → léptetőregiszter → vevőregiszter; órajel-visszanyerő; paritás-ellenőrző; vételvezérlő). Mellettük vezérlő- és állapotregiszterek.
- Az adó- és a vevőregiszter két külön regiszter, közös néven és címen (AVR-nél UDR).

# B) SPI (7. tétel)

## B1. Általános (SPI 3)

- **SPI** (Serial Peripheral Interface): szinkron, soros, full-duplex, master–slave elvű; rövid távra (néhány cm). Kijelzők, érzékelők, SD-kártya, flash, EEPROM.
- Előny: nagy sebesség, egyszerű megvalósítás (hardveres vagy szoftveres; a szoftveres sokkal lassabb).
- Az UART-tal szemben közös órajelvezeték van, ezért nem kell START és STOP bit, és nem okoz hibát a rosszul beállított baudrate.

## B2. Jelek (SPI 3–4)

- **MOSI** (Master Output Slave Input): master → slave adat. **MISO** (Master Input Slave Output): slave → master adat. **SCK** (léptető órajel): a master adja. **SS** (Slave Select): kiválasztás, **aktív alacsony**.
- Három vagy négy vezeték: egyetlen, állandóan kiválasztott slave-nél az SS vezeték elhagyható. Más jelölések: SO, SI, CS.
- Az SCK nem visz adatot, csak ütemez ⚠ H46. Az adatvezetékek mellett van, nem helyettük ⚠ H47.
- Rajz: master és slave négy vezetékkel; csak a MISO nyila mutat a master felé.

## B3. Felépítés és full-duplex (SPI 4–5)

- Mindkét oldalon egy **8 bites léptetőregiszter**; a masterben ezen kívül **órajel-generátor**. Az SCK mindkét regisztert lépteti, az SS a slave léptetését engedélyezi.
- A két regiszter egy **2 × 8 = 16 bites körregiszter**: a masterből kilépő MSB a slave LSB helyére kerül, közben a slave MSB-je a master LSB helyére. 8 órajel után a két bájt helyet cserél.
- Rajz: a két 8 bites regiszter **egy sorban, egymás mellett** (balra a master, jobbra a slave), mindkettő balra léptet; a slave MSB-je a master LSB-jébe megy, a master MSB-je fölül visszavezetve a slave LSB-jébe.
- Példa: master 01010101, slave 11100011. 1 órajel után master 10101011, slave 11000110; 8 után a két bájt helyet cserélt.

## B4. Az átvitel menete (SPI 4–5)

- A master LOW-ra húzza a slave SS vonalát. Ezután bitenként: (1) mindkét fél kiteszi a következő bitjét a saját adatvezetékére; (2) az órajel hatására mindkettő mintavételezi a bemenetét, és belépteti a bitet. 8-szor ismétlődik, végül SS = HIGH.
- A válasznak előre készen kell lennie a slave-ben. Ezért a master előbb elküldi, mit szeretne olvasni, a slave előkészíti, és csak utána olvasható ki. Példa: EEPROM adott címének olvasása.

## B5. Órajel-beállítás (SPI 8)

- **CPOL**: az órajel alapállapota (0: LOW, 1: HIGH). CPOL = 0-nál az első él felfutó, a második lefutó; CPOL = 1-nél fordítva. **CPHA**: melyik élen van a mintavétel ⚠ H2.
- Bitsorrend: MSB vagy LSB elöl, beállítható.

## B6. Több slave (SPI 5–7)

- **1 master, 1 slave:** a slave SS lába GND-re köthető, így mindig ki van választva ⚠ H1. A master SS lába felhúzót kap, nehogy LOW-ra kerülve slave módba váltson (AVR-nél).
- **Közvetlen kiválasztás:** közös MOSI, MISO, SCK; minden slave-hez külön SS (a masteren tetszőleges GPIO-láb) ⚠ H3.
- **Daisy-chain:** a master MOSI-ja az 1. slave MOSI-jára, minden slave MISO-ja a következő MOSI-jára, az utolsó MISO-ja a masterre; SCK és SS közös. Egyetlen hosszú léptetőregiszter. 3 slave-nél a 3. eléréséhez 3 × 8 = 24 órajel kell. Főleg akkor jó, ha nem várunk vissza adatot, pl. nagy LED-kijelzők.

# C) I²C (8. tétel)

## C1. Általános (I2C 3–5)

- **I²C** (Inter IC, Philips): kétvezetékes, kétirányú ⚠ H5, soros busz. **SDA**: adat, **SCL**: órajel. Mindkettőn felhúzó ellenállás. A két vonalon kívül közös GND (és táp) is kell.
- Master–slave elv: csak a master kezdeményez, ő adja az órajelet. Egy master slave-ként is működhet; több master is lehet, ütközésdetektálással és arbitrációval. A memóriák (EEPROM, RAM) mindig slave-ek ⚠ H45.
- Minden eszköznek egyedi címe van. 8 bites, soros átvitel. Normál mód 100 kbit/s, gyors mód 400 kbit/s ⚠ H6. A buszkapacitás legfeljebb 400 pF: ez korlátozza az eszközök számát.
- Lassabb a párhuzamos átvitelnél, de kevés vezetékkel olcsóbb. Alkalmazás: LCD-vezérlő, RAM, EEPROM, ADC, DAC, szenzorok.
- Egy meghibásodott eszköz többnyire nem zavarja a többit, könnyen cserélhető ⚠ H7.
- A kommunikáció két része: **címzés + adatküldés/olvasás**. Rajz: egy mikrovezérlő (master) és három slave ugyanazon a két vonalon, két felhúzóval.

## C2. Bitátvitel (I2C 5)

- Amíg SCL = HIGH, az SDA-nak **stabilnak** kell lennie (ekkor olvas a vevő); SDA csak SCL = LOW alatt válthat. Kivétel: START és STOP.
- A logikai szintek az eszközök tápfeszültségéhez igazodnak.

## C3. Open-drain és felhúzó (I2C 5–6)

- A LOW szintet az eszköz FET tranzisztora adja (földre húz), a HIGH szintet a **felhúzó ellenállás**. Magasra egyik eszköz sem hajt, ezért nincs rövidzár, ha többen használják a vonalat.
- Tipikus felhúzó: 4,7 kΩ, a pontos érték a rendszertől függ.
- Eltérő tápú eszközök (pl. 5 V és 3,3 V): a felhúzót az **alacsonyabb** tápra kell kötni, így a 3,3 V-os eszköz nem kap 5 V-ot. Csak akkor jó, ha a 3,3 V az 5 V-os eszköznek is HIGH ⚠ H11; egyébként, és nagyobb különbségnél mindig, kétirányú szintillesztő kell ⚠ H12.
- Rajz: N-csatornás FET, gate = belső jel, source = föld, drain = SDA vagy SCL vonal; a felhúzó az IC-n kívül, a tápra. Gate H → vezet, a vonal L; gate L → zár, a vonal H.

## C4. START, STOP, REPEATED START (I2C 7, 9)

- **START:** SCL = HIGH mellett SDA HIGH → LOW; a master lefoglalja a buszt. **STOP:** SCL = HIGH mellett SDA LOW → HIGH; a busz felszabadul. Csak master adhatja.
- **REPEATED START:** új START, STOP nélkül: a master új üzenetet kezd anélkül, hogy a buszt elengedné. Példa: előbb ír az eszköznek, majd olvas tőle.

## C5. Címzés, adat, nyugtázás (I2C 7–8)

- Címkeret 9 bit: **7 címbit (MSB elöl) + R/W bit (0: írás, 1: olvasás) + ACK**. Létezik 10 bites cím is.
- **ACK:** a 9. órajel alatt a vevő LOW-ra húzza az SDA-t. **NACK:** az SDA HIGH marad (nincs ilyen eszköz, foglalt, vagy nem tud több bájtot fogadni).
- Adatkeret szintén 9 bit: 8 adatbit (MSB elöl) + ACK. A nyugtát mindig a **vevő** adja.
- Az utolsó bájt után a vevő NACK-kal jelzi, hogy nem kér többet.
- 0000000 cím: általános hívás, csak írásra ⚠ H8. Az 1111xxx címek fenntartottak ⚠ H10.

## C6. Órajelnyújtás (I2C 9)

- Ha a slave-nek idő kell (pl. egy ADC-nek a konverzióhoz), LOW-n tartja az SCL-t. Amíg el nem engedi, a master nem folytathatja. Rajz: az ACK előtti SCL-szünet megnyúlik.

# D) Kimenetek, szintek, szintillesztés (9. tétel)

## D1. Kimenettípusok (SZI 3–4)

- **Totem-pole (T. P.):** az L és a H szintet is aktív kapcsoló (tranzisztor) adja. Két ilyen kimenetet nem szabad összekötni.
- **Tri-state (T. S.):** mint a totem-pole, de mindkét kapcsoló kikapcsolható: **nagyimpedanciás** állapot.
- **Open-collector (O. C.):** az L szintet egy tranzisztor, a H szintet **felhúzó ellenállás** adja. A 0 → 1 átmenet lassabb. Összeköthető: **huzalozott ÉS** ⚠ H14.
- **Open-drain (O. D.):** ugyanez FET-tel, pl. I²C.
- Rajz mindegyikhez: táp, kapcsoló(k) vagy ellenállás, kimenet, föld, állapotonként.
- Ellentétes szintek összekötése rövidzárt okozhat.

## D2. TTL és CMOS szintek (SZI 4–7)

- **TTL** (Transistor-Transistor Logic): bipoláris tranzisztorok, rögzített küszöbök. **CMOS** (Complementary Metal-Oxide-Semiconductor): P- és N-csatornás MOSFET-pár, a küszöb a tápfeszültséggel arányos ⚠ H15.
- **VOH**: a kimenet H szintjének legkisebb, **VOL**: a kimenet L szintjének legnagyobb megengedett értéke. **VIH**: a legkisebb bemeneti feszültség, amely még H; **VIL**: a legnagyobb, amely még L. Vcc, Vdd: táp, Gnd: föld.

| 5 V-os szintek | VOL max | VOH min | VIL max | VIH min |
|---|---|---|---|---|
| TTL | 0,5 V (más típusnál 0,4 V) | 2,7 V | 0,8 V | 2,0 V |
| CMOS | 0,05 V ⚠ H17 | 4,95 V ⚠ H17 | 1,5 V | 3,5 V |

- 3,3 V-os bemenet: VIL 0,8 V, VIH 2,0 V. 3,3 V-os CMOS kimenet: VOL legfeljebb 0,4 V, VOH legalább 2,4 V (2 mA terhelésnél; kis terhelésnél 3,0 V).
- **Összekötések:**

| Kimenet → bemenet | L szint | H szint | Eredmény |
|---|---|---|---|
| 5 V TTL → 5 V CMOS | jó | 2,7 V < 3,5 V | nem garantált |
| 5 V CMOS → 5 V TTL | jó | jó | összeköthető |
| 3,3 V CMOS → 5 V TTL | jó | 2,4 V > 2,0 V | összeköthető |
| 3,3 V CMOS → 5 V CMOS | jó | VOH legalább 2,4 V (kis terhelésnél 3,0 V) < 3,5 V; a teljes 3,3 V sem elég | illesztés kell |
| 5 V → 3,3 V | jó | túl magas feszültség ⚠ H18 | illesztés kell, kivéve 5 V-tűrő bemenet |

- **5 V-tűrő (five-volt tolerant)** bemenet: 3,3 V-os eszköz, amelyre 5 V-os jel is köthető; a felső védődiódája nem a 3,3 V-os tápra, hanem külön, 5 V-ot elviselő pontra csatlakozik ⚠ H49.

## D3. Tiltott tartomány, jelváltás, Schmitt-trigger (SZI 5, 7–8)

- **Tiltott tartomány:** a két logikai szint sávja közötti rész. TTL-bemenetnél 0,8–2 V, kimenetnél 0,5–2,7 V ⚠ H16.
- **Jelváltozási idő:** a jel nem ugrik, idő kell hozzá. TTL-jelnél elvárt felfutási és lefutási idő: < 50 ns, a VIL és a VIH szint között mérve. Másik szokásos mérés: 10–90 % (P36).
- Lassú jel sokáig van a tiltott tartományban, és zaj miatt többször is átlépheti a küszöböt.
- **Schmitt-trigger:** két küszöb (hiszterézis): 0-ra csak az alsó alatt, 1-re csak a felső fölött vált ⚠ H19. Mikrovezérlők bemenetein gyakori.

## D4. Egyirányú szintillesztés (SZI 8–10)

- Szempontok: a jel frekvenciája, a kimenet impedanciája és típusa (push-pull vagy open-collector/open-drain), egy- vagy kétirányú.
- **Feszültségosztó:** U_ki = U_be · R2 / (R1 + R2). Csak lefelé. Példa: 5 V, R1 = 10 kΩ, R2 = 15 kΩ → 3 V.
- **Tranzisztoros, invertáló:** a tranzisztor kollektorán (drainjén) 5 V-ra kötött felhúzó (10 kΩ). 3,3 V-os bemenő H-ra a tranzisztor lehúzza a kimenetet, L-re a felhúzó ad 5 V-ot: a kimenet fordított. Egy elé tett inverter visszaállítja a logikát ⚠ H20, H21. NPN-nél alul az emitter (föld), felül a kollektor (felhúzó, kimenet) ⚠ H48.
- **Zener-diódás:** soros ellenállás (10 kΩ) és földre kötött, záróirányú 3,3 V-os Zener-dióda. Az ellenállás korlátozza az áramot, a dióda a feszültséget ⚠ H22.
- **Kétdiódás határoló (Zener vagy Schottky):** soros ellenállás (470 Ω), a kimenetről egy dióda a 3,3 V-os tápra, egy a földre. Túl nagy bemenő feszültségnél a felső, negatívnál az alsó vezet, így a kimenet a két táp közelében marad. A mikrovezérlők bemenetén hasonló védelem van ⚠ H49.

## D5. Kétirányú MOSFET-es illesztés (SZI 10–11)

- N-csatornás MOSFET: **gate** az alacsonyabb tápfeszültségen (3,3 V), **source** az alacsonyabb feszültségű oldal jelén, **drain** a magasabb feszültségű oldal jelén; mindkét oldalon felhúzó (10 kΩ) a saját tápra ⚠ H24.
- Bal (3,3 V-os) oldal L: VGS = 3,3 V, a FET vezet, a jobb oldal is L. Bal oldal H: VGS = 0, a FET zár, a jobb oldalt a felhúzó 5 V-ra húzza.
- Jobb (5 V-os) oldal L: a FET belső testdiódája (más néven védődióda) nyit, és lehúzza a bal oldalt ⚠ H23. Jobb oldal H: a FET zár, mindkét oldalt a saját felhúzója emeli.

# E) CAN (10. tétel)

## E1. Általános (LIN 3, 5–6; CAN 3)

- **CAN** (Controller Area Network): a Bosch fejlesztette járművekbe a sok külön vezeték kiváltására; szabványa ISO 11898. Soros, **üzenetalapú** busz, legfeljebb 1 Mbit/s.
- Előny: olcsó, zavartűrő, gyors, jó hibakezelés (hibás üzenet újraküldése, hibás csomópont elszigetelése), könnyen bővíthető ⚠ H27.
- Az OSI-modell két alsó rétege: adatkapcsolati és fizikai ⚠ H26. A felsőbb rétegeket a gyártók határozzák meg.

## E2. Csomópont, jelátvitel (CAN 3–5)

- **Csomópont (node):** mikrovezérlő + **CAN controller** (a protokoll kezelése; sokszor a mikrovezérlőben van) + **CAN transceiver** (logikai jel ↔ differenciális jel). Rajz: mikrovezérlő, benne controller, alatta transceiver, két buszvezeték.
- Sodrott érpár, árnyékolt vagy árnyékolatlan: **CAN-H** és **CAN-L** ⚠ H25.
- **Differenciális átvitel:** a zaj mindkét éren azonos: (s + n) − (−s + n) = 2s, vagyis a kivonás után a zaj kiesik. Az egyik éren a jel, a másikon az ellentettje megy; a kivonást a transceiver differenciálerősítője végzi. Összeadásnál a jel esne ki, és a zaj kétszerese maradna.

| Állapot | Bit | CAN-H | CAN-L | Különbség |
|---|---|---|---|---|
| recesszív (nyugalmi) | 1 | 2,5 V | 2,5 V | 0 V |
| domináns | 0 | 3,5 V | 1,5 V | 2 V |

- **Jelalakok (rajz):** felül a logikai jel (1: 5 V, 0: 0 V), alatta CAN-H és CAN-L közös időtengelyen. Recesszívnél mindkettő 2,5 V-on fut együtt (Udiff = 0 V); dominánsnál a CAN-H 3,5 V-ra fel, a CAN-L 1,5 V-ra le válik szét (Udiff = 2 V).
- A domináns bit felülírja a recesszívet: huzalozott ÉS. Szemléltető rajz: közös vonal felhúzóval és három tranzisztor (A, B, C); ha bármelyik vezet, a vonal domináns ⚠ H14, H28.

## E3. Topológia, lezárás, sebesség (CAN 5)

- Vonalas busz rövid leágazásokkal (1 Mbit/s-nál legfeljebb 0,4 m); **mindkét végén 120 Ω** lezárás (impedanciaillesztés). Példa: ECU, GCU, ABS, LED-dekóder egy buszon.
- A hossz akár 1000 m, de hosszabb buszon lassabb az átvitel: 1 Mbit/s kb. 30–40 m-ig, 125 kbit/s kb. 500 m-ig ⚠ H29.

## E4. Adatkeret (CAN 6–10)

- Sorrend: **SOF | arbitrációs mező | vezérlőmező | adatmező | CRC | ACK | EOF**, utána **IFS**.
- Nincs órajelvezeték: a csomópontok a jel éleire szinkronizálnak ⚠ H30.

| Mező | Bit | Szerep |
|---|---|---|
| SOF | 1 (domináns) | keret kezdete, szinkronizálás |
| Arbitrációs | 12 (szabványos), 32 (kiterjesztett) | azonosító + RTR; kiterjesztettben SRR és IDE is |
| Vezérlő (nem ellenőrző! ⚠ H51) | 6 | szabványos: IDE, r0, DLC; kiterjesztett: r1, r0, DLC. A DLC 4 bit: az adatbájtok száma; r0, r1 fenntartott |
| Adat | 0–64 | 0–8 bájt |
| CRC | 15 + 1 | hibaellenőrzés + recesszív elválasztó |
| ACK | 2 | nyugtázó bit + recesszív elválasztó |
| EOF | 7 (recesszív) | keret vége |
| IFS | 3 (recesszív) | szünet a keretek között, a vevők ekkor dolgozzák fel az adatot; új keret nem indulhat, csak túlterhelési keret |

- **Szabványos (CAN 2.0A):** 11 bites azonosító, 2¹¹ = 2048; IDE = domináns. **Kiterjesztett (CAN 2.0B):** 11 + 18 = 29 bit, 2²⁹ = 536 870 912; IDE = recesszív. Kiterjesztett keretben: 11 bit, SRR, IDE, 18 bit, RTR, r1, r0, DLC.
- **RTR:** adatkeretben domináns (0), adatkérő keretben (remote frame) recesszív (1). Az adatkérő keretben nincs adatmező ⚠ H32.
- A DLC-nek meg kell egyeznie az adatbájtok számával ⚠ H33.

## E5. Arbitráció (CAN 6–8)

- **Az üzenetnek van azonosítója és prioritása, nem az eszköznek.** Kisebb azonosító = nagyobb prioritás. Minden csomópont minden üzenetet vesz, és az azonosító alapján dönti el, kell-e neki.
- MSB-től bitenként: aki recesszívet küld, de dominánst lát, kiesik, és vevő lesz.
- **Példa** (11 bit, MSB elöl, a bitek számozása 10 … 0): A = 11001011111, B = 11001111111, C = 11001010001. Az 5. bitnél B kiesik (1), a 3. bitnél A kiesik (1), C nyer. (D csomópont nem indít keretet ⚠ H31.)
- Azonos azonosítójú adat- és adatkérő keret közül az adatkeret nyer (RTR = 0).
- Sok üzenetnél a kis prioritásúak ritkán jutnak szóhoz.

## E6. CRC és ACK (CAN 8–10)

- A CRC a SOF-ból, az arbitrációs, a vezérlő- és az adatmezőből készül, 15 bites. A vevő ugyanazzal a szabállyal újraszámolja; ha egyezik, az üzenet sértetlen.
- ACK: az adó recesszívet küld, és figyel; aki hibátlanul vette a keretet, dominánsra húzza a nyugtázó bitet ⚠ H34.
- Ha egy csomópont CRC-hibát talál, hibakeretet küld, és mindenki eldobja az üzenetet ⚠ H35, H36.

## E7. Bitbeszúrás (LIN 5)

- 5 azonos bit után az adó egy ellentétes bitet szúr be, a vevő eltávolítja: így marad él a szinkronizáláshoz ⚠ H37.
- Rajz: 0000011110001 → 00000**1**1111**0**0001 → 0000011110001 (13 → 15 → 13 bit). A beszúrt bit is beleszámít a következő ötös sorozatba.

## E8. Hibák, hibakeret, túlterhelési keret (CAN 10–12)

- **Hibatípusok:** CRC-hiba; nyugtázási (ACK) hiba; bithiba (az adó visszaolvassa a buszt, és mást lát); bitbeszúrási hiba; formai hiba (állandóan recesszív helyen domináns bit) ⚠ H38.
- **Hibakeret:** 6–12 domináns bit (hibajelző + a többiek válasza) + 8 recesszív bit ⚠ H39. Megsemmisíti az aktuális keretet; az adó újraküldi.
- **REC** (Receive Error Counter), **TEC** (Transmit Error Counter): vételi és adási hibaszámláló ⚠ H40, H50. Állapotrajz: aktív ↔ passzív → kikapcsolt → (újrainicializálás) → aktív.

| Állapot | Feltétel | Viselkedés |
|---|---|---|
| aktív, hibaaktív (Error Active) | TEC ≤ 127 és REC ≤ 127 | teljes részvétel, hibakeretet küld |
| passzív, hibapasszív (Error Passive) | TEC > 127 vagy REC > 127 | adhat és vehet, de hibajelzője 6 recesszív bit, ezért vevőként nem rontja el a többiek keretét ⚠ H41 |
| kikapcsolt, a buszról leválasztott (Bus-off) | TEC > 255 | nem vesz részt a forgalomban ⚠ H41 |

- **Túlterhelési keret:** szintén 6–12 domináns + 8 recesszív bit. A csomópont időt kér a következő keret előtt; egymás után legfeljebb kettő. **Nem okoz újraküldést** ⚠ H42.

# F) Nem tételanyag, csak a teljesség kedvéért

- **1-Wire** (1W 3–8): egy adatvezeték + föld, fél-duplex, egy master, több slave egyedi 64 bites címmel ⚠ H43, open-collector, 4,7 kΩ felhúzó. Tipikusan 15,4 kbit/s, legfeljebb 125 kbit/s. Normál vagy parazita táplálás. RESET (480–640 µs LOW), a slave jelenléti jele (60–240 µs), majd ROM- és funkcióparancs. Bitenként kb. 60 µs-os időablak. UART-tal is előállítható: 0 → 0x00 bájt, 1 → 0xFF bájt.
- **LIN** (LIN 3–5): egyvezetékes, UART-alapú, egy master, kb. 20 kbit/s; fejléc (break, 0x55 szinkron, azonosító) és válasz (adat, ellenőrző összeg) ⚠ H44.
- **AVR SPI-regiszterek** (SPI 7–9): SPCR, SPSR, SPDR.

---

# Hibák és pontatlanságok a jegyzetekben

| # | Hol | A jegyzet szerint | Helyesen |
|---|---|---|---|
| H1 | SPI 5 | egy slave-nél az SS GND-re köthető | csak ha a slave nem igényli az SS élét; sok eszköznél az SS lefutó és felfutó éle keretezi az átvitelt |
| H2 | SPI 8 | CPHA = 0: mintavétel felfutó, 1: lefutó élen | CPHA = 0: az órajel **első**, CPHA = 1: a **második** élén; CPOL = 1-nél az első él a lefutó |
| H3 | SPI 6 | a legtöbb mikrovezérlőn 3–4 SS láb van, ez korlátoz, fölötte daisy-chain kell | bármely szabad GPIO lehet SS; a szabad lábak száma korlátoz, a daisy-chain egy lehetőség (dekóder is) |
| H5 | I2C 3 | két irányú (full-duplex) | **félduplex**: egy adatvonal, egyszerre egy irány |
| H6 | I2C 3 | két üzemmód: 100 és 400 kbit/s | *(pontosítás)* ezek az alapmódok; vannak gyorsabbak is (1 Mbit/s, 3,4 Mbit/s) |
| H7 | I2C 3 | egy hibás eszköz a legtöbb esetben nincs hatással a kommunikációra | *(pontosítás)* csak ha elengedi a vonalakat; ha LOW-n tartja az SDA-t vagy az SCL-t, az egész buszt megbénítja |
| H8 | I2C 8 | az általános hívásra minden slave nyugtáz | csak az, amelyik kezeli az általános hívást |
| H9 | I2C 7 | több masternél az nyer, aki először húzza le az SDA-t | aki később kezdene, foglaltnak látja a buszt; egyszerre kezdésnél bitenkénti arbitráció dönt (P24) |
| H10 | I2C 5, 8 | csak a 0000000 és az 1111xxx foglalt; példacímek: 0x01, 0x02, 0x03 | a teljes 0000xxx és 1111xxx fenntartott; a példacímek is ebbe esnek, ezért más példa kell (pl. 0x48, 0x50) |
| H11 | I2C 6 | a 3,3 V az 5 V-os eszköznél „bőven” HIGH | gyakran működik, de nem garantált: az I²C szokásos küszöbe 0,7 · VDD, 5 V-nál 3,5 V. Biztos, ha az 5 V-os eszköz VIH értéke legfeljebb kb. 3 V; egyébként kétirányú szintillesztő kell |
| H12 | I2C 6 | az I²C illesztése feszültségosztóval | az osztó egyirányú, az SDA kétirányú: MOSFET-es kétirányú illesztő kell |
| H14 | SZI 3, CAN 5 | a CAN is open-collectort használ | a transceiver két vonalat hajt (CAN-H fel, CAN-L le). A közös felhúzós, tranzisztoros rajz a huzalozott ÉS **szemléltető modellje**: így a jegyzet mondata is érthető |
| H15 | SZI 4 | a legtöbb mikrovezérlő TTL jelet ad, bipoláris tranzisztorokkal | a mai mikrovezérlők CMOS technológiájúak; a bemenetük sokszor TTL-szintekkel is működik |
| H16 | SZI 5 | a tiltott tartomány a zajtartalék | a tartalék (zajtávolság) a kimeneti és a bemeneti határ különbsége: 2,7 − 2,0 = 0,7 V és 0,8 − 0,5 = 0,3 V |
| H17 | SZI 6 | CMOS kimenet „sok helyen” 0–0,05 V és 4,95–5 V, de függ az áramtól | *(pontosítás)* ezek a szinte terheletlen kimenet értékei; terheléssel VOL nő, VOH csökken. A vizsgán elfogadott számok |
| H18 | SZI 6–7 | 5 V → 3,3 V „veszélyt hordozhat”, a szint nem garantált | *(pontosítás)* a fő veszély a túlfeszültség: a nem 5 V-tűrő bemenet károsodhat |
| H19 | SZI 8 | a Schmitt-trigger küszöbei VIL és VIH | saját küszöbei vannak: alsó VT−, felső VT+ (a jegyzet ezeket jelöli VIL-lel és VIH-val) |
| H20 | SZI 9 | a szöveg NPN tranzisztort ír, a rajzon N-MOSFET (2N7000) van | mindkettő jó megoldás: NPN = open-collector, MOSFET = open-drain; NPN-hez bázisellenállás kell |
| H21 | SZI 9 | előnye a kisebb buszkapacitás és zavarérzékenység | az előnye, hogy több kimenet köthető egy vonalra (huzalozott ÉS), és a felhúzó tápja szabja meg a szintet |
| H22 | SZI 10 | az áram 5 V / 10 kΩ = 0,6 mA | két hiba: a hányados 0,5 mA; és az ellenálláson csak a különbség esik: (5 − 3,3) V / 10 kΩ = 0,17 mA |
| H23 | SZI 11 | jobb oldali L-nél a testdióda nyitófeszültsége megmarad | csak a kezdeti pillanatban: a source lehúzása után VGS megnő, a csatorna is vezet, és a bal oldal közel 0 V lesz |
| H24 | SZI 10 | a gate a magas tápra is köthető | nem: akkor a FET nyugalomban is vezethetne; a gate az alacsonyabb tápra való |
| H25 | LIN 5, CAN 3 | aszimmetrikus | **szimmetrikus**, differenciális |
| H26 | CAN 3, LIN 6 | mindkét réteg a controllerben van | a controller az adatkapcsolati réteg, a jelszinteket a transceiver adja |
| H27 | LIN 5 | központi hibaellenőrzés | elosztott: minden csomópont ellenőriz |
| H28 | CAN 5 | hibajelzés pl. 8 domináns bittel | 6 domináns bittel |
| H29 | CAN 5 | 1 Mbit/s-hoz a szövegben 30 m, az ábrán 40 m | *(pontosítás)* kb. 40 m a szokásos ökölszabály; a pontos érték a késleltetésektől függ |
| H30 | CAN 6 | minden fel- és lefutó élre szinkronizál | a recesszív → domináns élekre |
| H31 | CAN 7 | a D csomópont a SOF-nál veszít, mert SOF-ja 1 | a SOF mindig domináns; D a SOF alatt recesszíven marad, vagyis nem indít keretet, ezért már ott vevő |
| H32 | CAN 8 | az adatkérő keret 64 bittel rövidebb | nincs adatmezője, ezért a kért adat hosszával rövidebb, legfeljebb 64 bittel |
| H33 | CAN 8 | eltérő DLC-t a rendszer hibaként észlel | *(pontosítás)* a DLC jelöli ki, hol kezdődik a CRC, ezért eltérésnél jellemzően CRC- vagy más hiba lesz |
| H34 | CAN 9 | az ACK mező **2.** bitjét húzzák dominánsra | az **1.** bitjét (nyugtázó rés); a 2. a recesszív elválasztó |
| H35 | CAN 10 | ha mindenki hibás CRC-t számol, biztosan az adó a hibás | valószínű, de a vezeték zavara is okozhatja |
| H36 | CAN 10 | CRC-hibánál a hibakeret rögtön a CRC-elválasztó után jön | az ACK-elválasztó után; a többi hibánál a hiba utáni következő bitben |
| H37 | LIN 5, CAN 11 | az NRZ kódolás jelenti az 5 azonos bit utáni beszúrást, és ez a LIN része | az NRZ csak annyi, hogy a szint a bit alatt végig állandó; a beszúrás (bit stuffing) külön szabály, és a CAN használja, a LIN nem |
| H38 | CAN 11 | formai hiba az IFS-ben is | az IFS-ben talált domináns bit nem formai hiba, hanem túlterhelési keretet vált ki vagy új keret kezdete |
| H39 | CAN 12 | a hibakeret 6 + 6 domináns bit (máshol 6–12) | *(pontosítás)* a hibajelző 6 domináns bit, a többiek válaszával együtt 6–12 |
| H40 | CAN 11 | a számlálók a hibák számát mutatják | súlyozottan: adási hiba +8, vételi hiba jellemzően +1, sikeres átvitel −1 |
| H41 | CAN 11 | passzív: csak megfigyel, hibakeretet nem küld; bus-off: csak újraindítással | passzív: adhat is; aktív (domináns) hibakeretet nem küldhet, a hibajelzője 6 **recesszív** bit; bus-off: újrainicializálás után, 128 × 11 recesszív bit kivárásával térhet vissza |
| H42 | CAN 12 | a túlterhelési keret az IFS után jön | az IFS alatt kezdődik |
| H43 | 1W 3, 6 | minden **master** egyedi címmel; „ha a slave 1-t küld” LOW-n tartja | minden **slave** egyedi címmel; LOW-n a 0 küldésekor tartja |
| H44 | LIN 3 | LIN = Local Interconnect Consortium | Local Interconnect **Network** |
| H45 | I2C 4 | az EEPROM és a RAM slave és master módban is működik | mindig **slave**; adó (olvasáskor) és vevő (íráskor) is lehet, de nem kezdeményez és nem ad órajelet |
| H46 | SPI 4 | az SCK szintje vagy éle „hordozza az információt” | az SCK csak ütemez: az egyik élén mintavétel, a másikon adatváltás; az adat a MOSI-n és a MISO-n van |
| H47 | SPI 3 | az Rx/Tx „helyett” közös órajelvezeték van | az adatvezetékek megmaradnak (MOSI, MISO), az órajel ezek **mellé** jön |
| H48 | SZI 9 | az NPN rajzjelén felül E, alul C | felcserélve: a nyíl az emittert jelöli, tehát alul az E, felül a C |
| H49 | SZI 7, 10 | az 5 V-tűrő láb két diódája ugyanaz, mint a 3,3 V-ra kötött határoló | az 5 V-tűrő lábnál a felső dióda külön pontra (VDD_FT) megy, ezért 5 V-nál nem vezet; a 3,3 V-ra kötött dióda vezetne, ezért kell oda soros ellenállás |
| H50 | CAN 11 | passzív állapotból visszatérve nullázódik a számláló | nem nullázódik: sikeres átvitelenként csökken; TEC ≤ 127 és REC ≤ 127 esetén újra aktív |
| H51 | CAN 8 | control field = „ellenőrző mező” | **vezérlőmező**; ellenőrzésre a CRC való |
| H52 | UJ 4, UD 7 | az adó elsőnek a STOP bitet küldi (0 szint) | elírás: a keret a **START** bittel (0) kezdődik |
| H53 | UD 7–8 | a rajzon a STOP bit 0; „AVR esetén” 1 | a STOP bit minden UART-nál logikai 1 (a dia szövege is jelzi, hogy a rajz rossz) |
| H54 | UJ 6 | 9600 baud = 1200 bájt/s, 115 200 = 14 400 bájt/s | az 1200 a 9600 / 8, vagyis csak a biteket váltja bájtra; a START és a STOP bittel egy bájt 10 bit, ezért a tényleges adatsebesség 9600 / 10 = 960 bájt/s (115 200-nál 11 520) |
| H55 | UJ 6 | paritásbit: mindig 1 db | elhagyható: 0 vagy 1 db (a jegyzet ábrája is „optional”-nek írja, és a 8N1-ben nincs) |
| H56 | UJ 6 | adat: 5, 7, 8, 9 bit | a 6 is lehetséges: 5–9 bit (a jegyzet a 8–9. oldalon maga is felsorolja a 6-ot) |
| H57 | UJ 3 | az USART az UART szinkron változata | az USART szinkron és aszinkron módban is működik; az UART csak aszinkronban |
| H58 | UJ 8, UD 18, 24 | a „küldés befejeződött” jelzés után lehet új adatot írni | *(pontosítás)* igaz, de nem kell megvárni: új bájt már akkor írható, amikor az **adóregiszter üres**; a „küldés befejeződött” azt jelzi, hogy a teljes keret kiment |
| H59 | UD 25, 30 | a következő adat felülírja a ki nem olvasottat | *(pontosítás)* adat vész el (túlcsordulás); hogy a régi vagy az új, az az eszköztől függ |
| H60 | UD 11 | „belső illetve külső RC oszcillátor” | *(pontosítás)* a belső az RC-oszcillátor; külsőként a pontos időzítéshez kvarcot szokás használni |
| H61 | UJ 10 | a baud rate mértékegysége bit/s | *(pontosítás)* a baud a másodpercenkénti jelváltások (szimbólumok) száma; UART-nál egy szimbólum egy bit, ezért itt számra egyezik |
| H62 | UD 4 | a két eszköz nincs szinkronizálva | *(pontosítás)* közös órajel nincs, de a vevő minden START élnél újra a kerethez igazodik |
| H63 | UD 9 | ideális, ha a rendszerórajel a soros kommunikáció egész számú többszöröse | *(pontosítás)* a baud rate **16-szorosának** kell egész többszörösének lennie |

---

# G) Pótlások

A tételszöveg azon részei, amelyek a jegyzetekből hiányoznak vagy pontosítást kívánnak. A 6–10. tételhez a jegyzeteken kívül csak ez használható.

## G1. UART (6. tétel)

- **P1.** **Párhuzamos átvitel:** egy adat összes bitje egyszerre, külön vezetékeken halad. Gyors ütemenként, de sok vezeték kell, drága, és nagy órajelnél a vezetékek eltérő késleltetése (elcsúszás) és az áthallás korlátozza. Rövid távra való. **Soros átvitel:** a bitek egymás után, egy vezetéken. Kevés vezeték, olcsó, nagyobb távolságra is jó.
- **P2.** **Szinkron:** közös órajel jelöli, mikor kell olvasni (SPI, I²C). Nem kell bájtonkénti START és STOP bit, de kell órajelvezeték. (Az I²C START és STOP feltétele nem ilyen bit: a busz lefoglalását és elengedését jelzi.) **Aszinkron:** nincs közös órajel; mindkét fél a saját óráját használja, azonos beállítással, és a vevő minden keret elején újra szinkronizál (UART).
- **P3.** Irányok: szimplex (egy irány), félduplex (két irány, felváltva), full-duplex (két irány egyszerre). Az UART külön TX és RX vezetékkel full-duplex.
- **P4.** **UART** (Universal Asynchronous Receiver-Transmitter): hardveregység, amely a processzortól párhuzamosan kapott bájtot sorosan kiküldi, és a sorosan érkezőt párhuzamossá alakítja. Részei: baud-generátor, adóegység, vevőegység, adat-, vezérlő- és állapotregiszterek.
- **P5.** **TX:** adókimenet, **RX:** vevőbemenet, mindig az adott eszköz szemszögéből.
- **P6.** **Összekapcsolás:** A TX → B RX, B TX → A RX (kereszt), és közös GND. Órajelvezeték nincs. Mindkét oldalon azonos baud rate, adatbitszám, paritás, STOP-bitszám és összeillő jelszintek kellenek. Pont–pont kapcsolat.
- **P7.** **Keret:** nyugalomban a vonal 1. START: 1 bit, 0; az 1 → 0 él indítja a vevőt. Adat: 5–9 bit, leggyakrabban 8, LSB elöl. Paritás: 0 vagy 1 bit, elhagyható. STOP: 1 vagy 2 bit, 1; visszaállítja a nyugalmi szintet, hogy a következő START éle látszódjon. Jelölés: 8N1 = 8 adatbit, nincs paritás, 1 STOP.
- **P8.** **Paritás:** párosnál az adatbitek és a paritásbit egyeseinek együttes száma páros, páratlannál páratlan. Páratlan számú hibás bitet jelez, páros számút nem; javítani nem tud. Példa: „A” = 0x41 = 01000001, két egyes, ezért a páros paritásbit 0. A vonalon LSB elöl, 8N1-nél: START 0, adat 1 0 0 0 0 0 1 0, STOP 1 (10 bit); páros paritással a STOP elé még egy 0 kerül (11 bit).
- **P9.** **Baud rate:** jelváltások (szimbólumok) száma másodpercenként; UART-nál egy szimbólum = 1 bit. **Bitidő** = 1 / baud. 9600 → 104,2 µs; 115 200 → 8,68 µs.
- **P10.** 8N1-nél egy bájthoz 10 bit kell: 9600 baudon 960 bájt/s, 1,04 ms bájtonként; a bitek 80 %-a hasznos. Paritással 11 bit.
- **P11.** **Adás:** a program megvárja, hogy az adóregiszter üres legyen, beírja a bájtot; a hardver átteszi a léptetőregiszterbe, kiadja a START-ot, az adatbiteket, a paritást és a STOP-ot, majd jelzi, hogy kész.
- **P12.** **Vétel:** a vevő figyeli az RX vonalat; a START élre indul; a bitek közepén mintát vesz; ellenőrzi a paritást és a STOP bitet; a bájtot a vevőregiszterbe teszi, és jelez (lekérdezés vagy megszakítás). Ha a program nem olvassa ki időben, a következő bájt túlcsordulást okoz.
- **P13.** **Adóegység:** adóregiszter → léptetőregiszter (párhuzamos be, soros ki) → TX; mellette paritásképző, vezérlő és baud-generátor. Bitidőnként egy léptetés.
- **P14.** **Vevőegység:** RX → mintavevő → léptetőregiszter (soros be, párhuzamos ki) → vevőregiszter; vezérlő, amely a START-ot, a paritást és a STOP-ot figyeli. **Túlmintavételezés:** jellemzően a baud 16-szorosával. A START él után 8 ütemmel (a bit közepén) ellenőrzi, hogy a vonal még 0-e; onnan 16 ütemenként, mindig bitközépen vesz mintát.
- **P15.** **Miért bitközépen?** Ott van legmesszebb a két éltől, ezért itt tűri legjobban az órák eltérését. 8N1-nél az utolsó minta kb. 9,5 bitidőre van, ezért elvben összesen kb. 5 %, a gyakorlatban legfeljebb ±2–3 % eltérés ajánlott. **Vételi hibák:** keretezési (a STOP helyén 0), paritás-, túlcsordulási hiba.

## G2. SPI (7. tétel)

- **P16.** A négy jel mellett közös GND is kell. A nem kiválasztott slave MISO kimenete **nagyimpedanciás**, ezért több slave osztozhat a vonalon. A MOSI, a MISO és az SCK kimenete aktívan hajt (push-pull), ezekre nem kell felhúzó.
- **P17.** **Négy mód:**

| Mód | CPOL | CPHA | Mintavétel |
|---|---|---|---|
| 0 | 0 | 0 | felfutó él |
| 1 | 0 | 1 | lefutó él |
| 2 | 1 | 0 | lefutó él |
| 3 | 1 | 1 | felfutó él |

  A másik élen vált az adat. A masternek és a slave-nek azonos mód kell.
- **P18.** **Olvasás csak küldéssel együtt lehetséges:** az órajelet a master adja, ezért olvasáskor közömbös (dummy) bájtot küld. Példa: 1. bájt a kérés, a visszakapott érték még érdektelen; 2. bájt közömbös, közben jön a válasz.
- **P19.** Közvetlen kiválasztásnál egyszerre csak egy SS lehet LOW, különben a MISO-n két kimenet ütközik. Vezetékek: 3 + N. Előny: minden slave közvetlenül elérhető. Hátrány: sok vezeték.
- **P20.** Daisy-chainnél az elsőként küldött bájt jut a legtávolabbi slave-be. Az SS végig LOW, a felfutó élére minden slave átveszi a nála lévő bájtot. Előny: mindig 4 vezeték. Hátrány: egy eszközhöz is végig kell léptetni a láncot, és egy hibás eszköz megszakítja. Csak olyan slave fűzhető láncba, amely a beérkező bitet a MISO-n továbbadja.
- **P21.** **Korlátok:** nincs nyugtázás, nincs címzés, nincs beépített hibaellenőrzés; a slave nem kezdeményezhet és nem lassíthat; rövid távolság.

## G3. I²C (8. tétel)

- **P22.** **Adó és vevő szerep:** írásnál a master ad, a slave vesz; olvasásnál a címbájt után a slave ad, a master vesz. Az órajel mindig a masteré. A nyugtát mindig az aktuális vevő adja.
- **P23.** 7 biten 128 cím van, ebből 16 fenntartott, így 112 osztható ki. Azonos című eszközök ütköznek; sok eszközön néhány címbit lábbal állítható.
- **P24.** **Arbitráció:** ha két master egyszerre kezd, mindkettő visszaolvassa az SDA-t. Aki 1-et küld (elengedi), de 0-t lát, veszít, és abbahagyja az adást; a nyertes üzenete sértetlen. A huzalozott ÉS miatt a 0 nyer. A vesztes a STOP után újra próbálkozhat.
- **P25.** Az SCL is huzalozott ÉS: több master órajele így összehangolódik; a LOW szakaszt a leghosszabban LOW-t tartó szabja meg. Ugyanez teszi lehetővé az órajelnyújtást.
- **P26.** **Felfutás:** a LOW él gyors (tranzisztor), a HIGH él lassú: a felhúzó ellenállás tölti a buszkapacitást (időállandó Rp · Cb). Több eszköz és hosszabb vezeték → nagyobb kapacitás → lassabb él → kisebb sebesség. A felfutási időt a táp 30 %-ától 70 %-áig mérik: t ≈ 0,85 · Rp · Cb. Szokásos határa 100 kbit/s-nál 1 µs, 400 kbit/s-nál 0,3 µs. Példa: 4,7 kΩ és 100 pF → 0,40 µs: 100 kbit/s-hoz jó, 400-hoz lassú.
- **P27.** **A felhúzó megválasztása:** túl nagy: lassú felfutás; túl kicsi: nagy áram, amelyet a kimenetnek le kell vezetnie (jellemzően 3 mA-ig). 3,3 V-nál (3,3 − 0,4) V / 3 mA ≈ 1 kΩ az alsó határ. Szokásos: néhány kΩ.
- **P28.** Rövid távú busz: eredetileg egy készüléken, áramköri lapon belüli összekötésre készült. A hossz jellemzően néhányszor tíz cm, kis sebességgel néhány méter is lehet; a határt a buszkapacitás (legfeljebb 400 pF) szabja meg. Nincs lezáró ellenállás.

## G4. Kimenetek, szintek, illesztés (9. tétel)

- **P29.** Totem-pole: H-nál a felső, L-nél az alsó tranzisztor vezet. Átkapcsoláskor rövid ideig mindkettő vezethet, ez áramtüskét okoz. Előny: mindkét él gyors. CMOS-ban felül P-, alul N-csatornás MOSFET van; ezt általában push-pull kimenetnek hívják.
- **P30.** Tri-state: engedélyező bemenettel (OE). Több is köthető egy buszra, de egyszerre csak egy lehet engedélyezve. Ha egyik sem aktív, a vonal lebeg, ezért sokszor felhúzó kell. Példa: az SPI MISO vonala.
- **P31.** Huzalozott ÉS: a vonal csak akkor 1, ha minden kimenet elengedi; bármelyik lehúzhatja 0-ra.
- **P32.** Open-collector/open-drain kimenetnél a felhúzó tápja lehet más, mint az IC-é, ha a kimenet elviseli ezt a feszültséget; ezért szintillesztésre is jó. Kisebb felhúzó: gyorsabb él, nagyobb áram.
- **P33.** **A kompatibilitás feltételei:** (1) VOH(kimenet) ≥ VIH(bemenet); (2) VOL(kimenet) ≤ VIL(bemenet); (3) a kimenet feszültsége nem haladja meg a bemenet megengedett legnagyobb feszültségét.
- **P34.** **Zajtávolság:** H-nál VOH − VIH, L-nél VIL − VOL. A fenti TTL-értékekkel 0,7 V és 0,3 V; a kisebb számít.
- **P35.** 5 V-os CMOS bemenet küszöbei a táp arányában: VIL = 0,3 · VDD = 1,5 V, VIH = 0,7 · VDD = 3,5 V.
- **P36.** Felfutási idő: a jel 10 %-ról 90 %-ra jutásának ideje, a lefutási fordítva. RC-tagnál kb. 2,2 · R · C; pl. 4,7 kΩ és 100 pF: kb. 1 µs. A tiltott tartományban lévő bemenet értéke bizonytalan, CMOS-nál a fogyasztás is nő.
- **P37.** Schmitt-trigger: hiszterézis = VT+ − VT−. Ha a zaj ennél kisebb, egy él csak egy váltást okoz. Használat: nyomógomb, lassú szenzorjel.
- **P38.** Osztó korlátai: kétirányú vonalra és felfelé nem jó; a bemenet kapacitásával lassít; folyamatosan áram folyik rajta (5 V / 25 kΩ = 0,2 mA).
- **P39.** NPN-es illesztő: 3,3 V-os H-nál 10 kΩ-os bázisellenállással a bázisáram (3,3 − 0,7) V / 10 kΩ = 0,26 mA nyitja a tranzisztort, a kimenet kb. 0,1–0,2 V. L-nél zár, a kimenetet a felhúzó 5 V-ra emeli. Felfelé és lefelé is illeszt (a felhúzó tápja szerint).
- **P40.** Zener: 5 V-os H-nál a dióda letörésben vezet, és kb. 3,3 V-on tartja a kimenetet; L-nél nem vezet, a kimenet közel 0 V. Kis áramnál a tényleges feszültség a névlegesnél kisebb lehet. Csak lefelé, egyirányú, nem invertál.
- **P41.** A MOSFET-es kapcsolás open-drain buszokhoz való (I²C). A három állapot: senki sem húz le → FET zár, mindkét oldal H a saját szintjén; alacsony oldal L → VGS nagy, FET vezet; magas oldal L → először a testdióda, majd a csatorna vezet. A felfutás itt is a felhúzóktól függ.

## G5. CAN (10. tétel)

- **P42.** A controller és a transceiver között két vonal van: TXD (adás) és RXD (vétel). A transceiver az adás alatt is visszaadja a busz állapotát, ebből látja a controller az arbitrációt, a nyugtát és a bithibát. TXD = 0 → domináns.
- **P43.** A vevő küszöbei: különbség ≥ 0,9 V → domináns, ≤ 0,5 V → recesszív. Recesszív állapotban senki sem hajtja a vonalat.
- **P44.** A két 120 Ω párhuzamosan **60 Ω**: kikapcsolt buszon ennyi mérhető CAN-H és CAN-L között. Lezárás nélkül a jel a vezeték végéről visszaverődik, és torzítja a biteket. Közbülső csomópontban nincs lezárás.
- **P45.** **Miért függ a sebesség a hossztól?** Egy bit alatt a jelnek el kell érnie a legtávolabbi csomópontot, és vissza is kell érnie, mert az arbitrációnál és a nyugtánál a válasznak még ugyanazon a biten belül meg kell érkeznie. Hosszabb busz → hosszabb bitidő.
- **P46.** Ökölszabály: 1 Mbit/s – 40 m; 500 kbit/s – 100 m; 250 kbit/s – 250 m; 125 kbit/s – 500 m; 50 kbit/s – 1 km. A leágazás legyen rövid: 1 Mbit/s-nál legfeljebb kb. 0,3–0,4 m.
- **P47.** Azonos 11 bites kezdetnél a szabványos keret megelőzi a kiterjesztettet, mert az SRR és az IDE ott recesszív.
- **P48.** Az arbitráció nem roncsoló: a nyertes kerete sértetlen, a vesztesek a busz felszabadulása után automatikusan újra próbálják. Ugyanazt az azonosítót adatkeretben csak egy csomópont használhatja.
- **P49.** Az ACK azt jelenti, hogy legalább egy csomópont hibátlanul vette a keretet, nem azt, hogy a címzett megkapta. Ha senki sem nyugtáz, ACK-hiba keletkezik.
- **P50.** A bitbeszúrás a SOF-tól a CRC végéig tart. 6 azonos bit ezért szabálytalan: ezt használja ki az aktív hibajelző (6 domináns bit), amelyet minden csomópont észrevesz.
- **P51.** Bithiba alól kivétel: recesszívet küld és dominánst lát az arbitrációs mezőben (elvesztett arbitráció) vagy az ACK-résben (nyugta).
- **P52.** Hibakeret és túlterhelési keret: a hibakeret keret közben is jöhet, megsemmisíti a keretet, és újraküldést okoz; a túlterhelési keret csak keretek között jöhet, és csak késleltet.

## G6. A tételek által kért rajzok és idődiagramok

**Mélyebb részletek, csak intenzív szinten:** P25 (órajelek összehangolása), P43 (vevőküszöbök), P47, P51.

- **6. tétel:** (1) két UART: TX–RX keresztben, közös GND; (2) adó: adóregiszter → léptetőregiszter → TX, baud-generátorral, paritásképzővel és vezérlővel; (3) vevő: RX → mintavevő → léptetőregiszter → vevőregiszter, paritás-ellenőrzővel (A8); (4) idődiagram: nyugalmi 1, START 0, D0 … D7, paritás, STOP 1, bejelölt bitidővel és bitközépi mintavételi pontokkal (a START közepén is), alatta két jelzés: adóregiszter üres (amint a bájt a léptetőregiszterbe kerül) és vett bájt kész (a STOP mintavétele után).
- **7. tétel:** master–slave négy vezetékkel; körregiszter (B3); közvetlen kiválasztás; daisy-chain.
- **8. tétel:** busz két felhúzóval; open-drain kapcsolás (C3); START, STOP, Sr; teljes átvitel. **Írás:** START, cím + W, ACK, adat, ACK, STOP. **Olvasás regiszterből:** START, cím + W, ACK, regisztercím, ACK, REPEATED START, cím + R, ACK, adat (a slave adja), NACK (a master adja), STOP. **Arbitráció:** M1 címe 1010000, M2 címe 1001000; a 3. bitnél M1 1-et küld, de 0-t lát, kiesik; M2 zavartalanul folytatja.
- **9. tétel:** a négy kimenet; szintsávok egymás mellett; Schmitt-trigger: lassú, zajos bemenő jel, két vízszintes küszöb (VT+, VT−), alatta egyetlen tiszta váltás; osztó, tranzisztoros, Zener-diódás, MOSFET-es illesztő.
- **10. tétel:** csomópont blokkvázlata; jelalakok és huzalozott ÉS (E2); busz két lezárással; adatkeret mezői; arbitráció: A, B, C és a busz jele egymás alatt, B az 5., A a 3. bitnél válik vevővé; hibakeret: 6 domináns hibajelző + 0–6 domináns válasz + 8 recesszív elválasztó.

---

# K) A jelenlegi oldalak összevetése (átdolgozási terv)

Minden oldal **alap → halado → intenziv** létrát kap, a végén szóbeli felelet-vázlattal; nincs kódpélda, nincs hivatkozás.

| Tétel | Marad, átírva | Rövidül | Kimarad |
|---|---|---|---|
| **6** | soros–párhuzamos, szinkron–aszinkron, felépítés, összekötés, keret, bitidő, adás és vétel menete, adó- és vevőegység blokkvázlata (A8), idődiagram, paritás, full-duplex, két jelzés (adóregiszter üres, vett bájt kész) | öt réteg (egy táblázat), baud rate előállítása (egy képlet, egy jó és egy rossz példa), lekérdezés és megszakítás (két mondat), vételi hibák (P15), RS-232/422/485 (egy említés) | C-kód, AVR-regiszterek és bitek nevei, fuse bitek, lábkiosztás, RS-232 jelszintek, USB-átalakító, null-modem, 9 bites mód, FIFO/DMA, XON/XOFF, típusszámok |
| **7** | elv, jelek, 1 master–1 slave, léptetőregiszter-kör, küldés–fogadás, közvetlen kiválasztás, daisy-chain | négy mód (P17), előny–hátrány, háromvezetékes bekötés, más jelnevek (SO, SI, CS) | C-kód, AVR-regiszterek, BME280-tranzakció, QSPI, közös adatvonalú (SDIO) változat, nevek története, PIC-eltérések, képletek C-jelöléssel |
| **8** | felépítés, topológia, címzés, open-drain, START/STOP/Sr, ACK/NACK, arbitráció, órajelnyújtás, fizikai korlátok | felhúzó méretezése (P27), eltérő tápú eszközök (felhúzó az alacsonyabb tápra), általános hívás és fenntartott címek (egy-egy mondat), 10 bites cím és gyorsabb módok (említés) | időzítési táblázat, Hs- és UFm-mód, START bájt, CBUS, Device ID, SMBus-időtúllépés, buszfelszabadítás, 8 bites címcsapda |
| **9** | négy kimenettípus, szintek, kompatibilitás, tiltott tartomány, jelváltozási idők, Schmitt-trigger, osztó, tranzisztor, Zener, MOSFET | zajtávolság, választási összefoglaló, 5 V-tűrő bemenet, kétdiódás határoló | IC-típusszámok, családtáblázat (74HC/HCT/LS), fan-out, komparátoros Schmitt-trigger, bus-hold, földpattogás, TXS/TXB-fordítók, telítési töltés |
| **10** | elv, controller–transceiver, differenciális jel, jelalakok, huzalozott ÉS rajza, topológia, sebesség–hossz, keret, adatkérő keret és RTR, IFS, azonosítók, arbitráció, CRC–ACK, hibatípusok, hibakeret, hibaállapotok, túlterhelési keret, bitbeszúrás | hibaszámlálók szabályai (H40), sebességszámítás (P45) | CAN FD, időkvantumok, CRC-polinom, osztott lezárás, bitszámképletek, transceiver belső rajza, IC-típusok |
