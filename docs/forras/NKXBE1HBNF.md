# Beágyazott és érzékelőalapú rendszerek – tudásbázis az 1–5. tételhez

Ez a fájl a tárgy (`NKXBE1HBNF`) 58 oldalas jegyzetének („Bevezetés a beágyazott rendszerek világába”) rendszerezett, saját szavas kivonata. Az 1–5. tétel tananyaga ebből készül; a PDF-et nem kell újra elolvasni.

**Belső munkaanyag.** A tanulói oldalakon a forrásra, oldalszámra, ábraszámra nem hivatkozunk.

## Konvenciók

- **Hivatkozás:** `(o. 12)` = a PDF 12. oldala; `(á. 14)` = a 14. ábra.
- **Számok, képletek, táblázatok:** a jegyzet értékei. A szöveg tömörített, nem szó szerinti.
- **Ábrák:** `> **Ábra:**` sorban, újrarajzolható leírással. Minden, a tételekhez használt ábrát képen is megnéztünk.
- **`⚠ Hn`:** a jegyzet hibás vagy önellentmondó helye; a magyarázat a „Hibák és ellentmondások” részben. A tananyagba a javított változat kerül.
- **G) fejezet (K1–K78):** tankönyvi pótlás a jegyzetből hiányzó tételrészekhez.
- **`➕`:** a kivonatoló számítása vagy következtetése, nem a jegyzet állítása.

## Lefedettség az 1–5. tételhez

**teljes** = érdemben lefedi; **részleges** = érinti, de hiányos; **nincs** = nem szerepel a jegyzetben.

### 1. tétel – Szenzorok csoportosítása, hőmérsékletmérés, mérőhíd

| Tételrész | Hely | Mélység |
|---|---|---|
| passzív és aktív szenzorok | o. 33 (tulajdonságát változtatja / generátor jellegű) | részleges: az elv megvan, a két elnevezés nem szerepel |
| hagyományos és intelligens szenzorok | o. 16 (beépített átalakító), o. 29 (önálló radarmodul) | részleges: példák vannak, fogalom nincs |
| gyakorlati példák | o. 8, 16, 29, 32–33 | teljes |
| termisztorok | o. 39–41 | teljes |
| félvezetős (dióda) hőmérők | o. 41–43 | teljes |
| kontakthőmérők | o. 32 (bimetál) | részleges |
| termoelemek | o. 33–35 | teljes |
| (kiegészítő) mérőerősítő, termoellenállás | o. 35–38 | teljes |
| (kiegészítő) érintés nélküli hőmérés, hőkamera | o. 43–55 | teljes |
| mérőhíd működési elve | o. 38–39 | teljes (kiegyenlített híd) |
| hőmérséklet-kompenzáció hídkapcsolással | – | **nincs** |

### 2. tétel – Fényérzékelők, EM-spektrum, radar, Doppler

| Tételrész | Hely | Mélység |
|---|---|---|
| fotocella | – | **nincs** |
| fotoellenállás | – | **nincs** |
| félvezetős fényérzékelők | o. 8, 16 (TSL235R: fotodióda + áram-frekvencia átalakító), o. 31 (CCD), o. 47 (IR-dióda) | részleges |
| látható fény tartománya | o. 30, 46 | teljes (⚠ H15) |
| EM-spektrum felépítése, tartományai | o. 30 (á. 31) | teljes (ábra) |
| tartományok tulajdonságai | o. 27, 29, 43–48, 56 | részleges (rádió, IR, látható, röntgen, γ; a mikrohullám és az UV csak az ábrán) |
| radaros távolságmérés | o. 27–29 | teljes (elv), képlet nélkül |
| Doppler-elvű sebességmérés | o. 28–29 | teljes (elv), képlet nélkül |

### 3. tétel – Ultrahangos és lézeres távolságmérés, jelátvitel

| Tételrész | Hely | Mélység |
|---|---|---|
| ultrahangos mérés elve | o. 26–27 | teljes |
| legkisebb mérhető távolság tényezői | o. 27 | teljes |
| legnagyobb mérhető távolság tényezői | o. 27 (maximált mérési idő) | részleges |
| geometriai lézeres mérés | o. 30–31 | teljes |
| a mérési hiba távolságfüggésének indoklása | o. 31 (nemlineáris képpont-elmozdulás) | részleges: az ok le van írva, a hibára nem mondja ki |
| analóg jel | o. 3, 6–7 | teljes |
| digitális (bináris) jel | o. 4, 6 | teljes |
| kvázi digitális jel | o. 7–10, 15–16 (FM, PWM, U/f) | részleges: a tartalom megvan, az elnevezés nem |
| információt hordozó jellemzők | o. 4, 8, 15, 57 | teljes |
| előnyök, hátrányok | o. 6, 8, 15–16, 35–36 | részleges, több helyről szedhető össze |

### 4. tétel – PID-szabályozó és szervomotor

| Tételrész | Hely | Mélység |
|---|---|---|
| PID felépítése | o. 25 (három tag összege) | teljes |
| PID blokkvázlat | – | **nincs ábra**; a képletből felrajzolható |
| P, I, D szerepe és hatása | o. 22–25 | teljes (⚠ H1, H2); a D csillapító hatását nem mondja ki (➕ pótolva) |
| szervomotor működése | o. 19–21 | teljes |
| analóg és digitális megvalósítás | o. 19–20 | teljes |
| a két megvalósítás különbségei | o. 20 | teljes |

### 5. tétel – A/D-átalakítók

| Tételrész | Hely | Mélység |
|---|---|---|
| számláló típusú | o. 12–13 | teljes |
| SAR (fokozatos közelítés) | o. 13–14 | teljes |
| Flash | o. 14–15 | teljes (⚠ H5) |
| sebességet és felbontást meghatározó tényezők | o. 11–15 | teljes |
| összehasonlítás | o. 12–15 | részleges: nincs összesítő táblázat, a szövegből összerakható |
| alkalmazási lehetőségek | o. 12–14 | részleges |

---

# A) Jelek

## A1. Jeltípusok (o. 3–5)

- **Analóg jel:** időben (legalább egy tartományon belül) és amplitúdóban is folytonos. Digitális géppel közvetlenül általában nem dolgozható fel: beolvasáshoz A/D, előállításhoz D/A átalakító kell.
- **Diszkrét jel:** az analóg jel speciális eseteként is felfogható. Vagy időben diszkrét és amplitúdóban folytonos, vagy időben folytonos és amplitúdóban diszkrét.
- **Bináris jel:** a diszkrét jel speciális esete: időben folytonos, az amplitúdó csak két értéket vehet fel (1/0, IGAZ/HAMIS, IGEN/NEM). A jegyzet ábrája „digitális jel” néven mutatja.
- A valóságban a szintváltás nem pillanatszerű, hanem rövid, de nem nulla idejű.
- **Hol van az információ?** Időben, amplitúdóban vagy mindkettőben kódolva. Egy jel több információt is hordozhat.
- **Periodikus jel:** időben ismétlődő jelalak (szinusz, hangszer hangja, emberi hang). Szinuszos és koszinuszos jelek összegére bontható (Fourier-sor; ⚠ H12). Haszna: szűrés, hangszínszabályozás; a zaj általában nagyfrekvenciás, ezért a magas összetevők elhagyásával csökkenthető.
- Az általunk előállított jel „tiszta”, a fogadott jel gyakran zajos.

> **Ábra:** 1.: folytonos hullám. 2a: lépcsős jel függőleges szakaszokkal; 2b: ugyanaz teli/üres karikákkal, függőlegesek nélkül. 3.: ideális négyszögjel (kék) és valós, túllengő-hullámzó változata (piros). 4.: 0 1 0 1 1 0 0 1 0 0 bitsorozat kétszintű jele.

## A2. Jelek előállítása (o. 6–10)

**Mit válasszunk?** A fogadó eszköz dönti el. Kis áramú eszköz ki-be kapcsolásához bináris jel; jó minőségű hanghoz analóg; motor fordulatszámához, LED fényerejéhez analóg helyett hatékonyabb a digitális (PWM) megoldás.

**D/A-átalakító:**
- Részei: stabil referenciafeszültség (Eref), ellenállások (R, 2R, 4R … 128R, mindegyik az előző kétszerese), digitálisan vezérelt kapcsolók (K1–K8).
- Felbontása az ellenállások/kapcsolók számától függ: 4 kapcsoló = 4 bit; 8 bit = 256 kimeneti szint. Van 10, 12 bites és nagyobb is.
- Kimenete lépcsőzetes: időben folytonos, amplitúdóban diszkrét. A lépcsők a felbontás növelésével nem tűnnek el; **aluláteresztő szűrő** simítja ki őket.

> **Ábra:** 6.: 8 bites súlyozott ellenállásos D/A. Az a8 (MSB) az R ágat, az a1 (LSB) a 128R ágat kapcsolja; az ágak közös áramát (Ia) invertáló erősítő összegzi (visszacsatolás R/2), utána egységnyi erősítésű invertáló fokozat (R/R), kimenet vS. 7.: lépcsős szinusz, mögötte a sima jel.

**Frekvenciamodulált bináris jel (FM):**
- Az információt a ki-be kapcsolás sebessége (frekvencia) hordozza.
- Dekódolás: elég két egymást követő felfutó (vagy két lefutó) él közti időt mérni.
- Előny: a külső zajra kevésbé érzékeny, ezért nagyobb távolságra is információvesztés nélkül elvezethető.
- Példák: termisztor + LTC1799 oszcillátor (hőmérséklet → frekvencia; ➕ a kapcsolat nem lineáris); TSL235R (megvilágítás → frekvencia; ⚠ H13).

**Pulzusszélesség-modulált jel (PWM):**
- A periódusidő (T) állandó, az impulzus szélessége (t1) változik. Kitöltési tényező = t1/T ➕, 0–100 %.
- 0 %: végig alacsony; 100 %: végig magas (nincs periodikus váltás); 50 %: klasszikus órajel.
- Középértéke a kitöltéssel arányos: 5 V-nál 25 % → 1,25 V, 50 % → 2,5 V, 75 % → 3,75 V (⚠ H14).
- Motorvezérlés: 24 V-os DC motor 12 V-on fele, 6 V-on negyed fordulatszámmal forog (terhelés nélkül). A nagy áramú feszültségszabályzó körülményes, a csak ki-be kapcsoló fokozat egyszerűbb és megbízhatóbb.
- LED-hez elég lehet egy meghajtó tranzisztor, motorhoz teljesítményfokozat kell.

> **Ábra:** 9.: T periódusú, 25 %-os PWM, t1 a magas szakasz. 10.: 0/25/50/75/100 %-os jelek középértékkel. 11.: L298N meghajtó + Arduino + 12 V-os DC motor; MOSFET-es teljesítménymodul (5–36 V, PWM 0–20 kHz).

## A3. Jeltovábbítás: összevetés a 3. tételhez

A jegyzet nem ad ilyen táblázatot; az alábbi a szétszórt állítások összegyűjtése.

| | Analóg | Digitális (bináris) | Frekvenciában / impulzusszélességben kódolt bináris jel |
|---|---|---|---|
| Információ helye | amplitúdó (és időbeli lefolyás) | két szint sorozata | idő: frekvencia, periódusidő vagy impulzusszélesség |
| Értékkészlet | folytonos | két szint, n bitnél 2ⁿ érték | a szint kétértékű, az időjellemző folytonosan változhat ➕ |
| Beolvasás | A/D átalakító kell | közvetlenül | közvetlenül, időméréssel; A/D nem kell |
| Zajérzékenység | nagy, erősítés és rövid vezeték kell | kisebb ➕ | kicsi, ipari környezetben is előnyös |
| Példa | termoelem feszültsége | n bites A/D-kimenet, radarmodul soros kimenete | LTC1799, TSL235R, ultrahangos modul, szervo PWM |

A harmadik oszlop az, amit a tétel **„kvázi digitális”** jelnek nevez (➕ azonosítás; a jegyzet a szót nem használja).

---

# B) A/D-átalakítás (5. tétel)

## B1. Alapfogalmak (o. 11–12)

- **Szerep:** illesztő fokozat az analóg szenzorjel és a digitális rendszer között (ADC, Analog to Digital Converter).
- **Átalakítási sebesség:** egy érték átalakításának ideje; meghatározza a mérhető jel legnagyobb frekvenciáját. **Nyquist–Shannon:** a jel legnagyobb frekvenciájának legalább kétszeresével kell mintavételezni.
- **Felbontás:** a digitális érték bitszáma, jellemzően 8–10–12–14 bit. Példák: képpont színcsatornája 8 bit, hőkamera képpontja 14 bit.
- **Offsethiba:** nulla bemenetnél nem nulla a kimenet, ezért csökken a kihasználható felbontás. Általában automatikusan állítható.
- **Kódkiesés, kódvesztés:** főleg a gyártó által megadottnál gyorsabb üzemeltetéskor.
- **Linearitás:** egy bit változáshoz a teljes tartományban ugyanakkora analóg változás tartozik.
- **Választás:** a feladathoz szükséges sebesség és felbontás szerint, mert az ár nagyon eltér.
- Sok A/D belül D/A-t használ, hogy a köztes digitális értéket a bemenettel össze lehessen hasonlítani.

## B2. Számláló típusú (o. 12–13)

Ma már nem használják, mert nem hatékony, de jól szemlélteti az elvet.

1. A Start impulzus nullázza a számlálót, és amíg tart, tiltja az órajelet.
2. Minden órajel eggyel növeli az n bites számlálót.
3. A D/A ebből lépcsőzetesen növekvő VAX feszültséget állít elő.
4. A komparátor összeveti a mérendő VA-val. Amíg VAX < VA, az EOC̅ kimenet magas, és a számlálás folytatódik.
5. Amint VAX ≥ VA, az EOC̅ alacsony lesz: leállítja az órajelet, és jelzi, hogy az érték kiolvasható.

**Konverziós idő (órajelben):** legfeljebb 2ⁿ − 1; átlagosan (2ⁿ − 1)/2 ≈ 2ⁿ⁻¹. Függ az órajeltől, a bitszámtól **és a mért feszültségtől**. Minden további bit megduplázza.

➕ 8 bitnél legfeljebb 255, átlagosan kb. 128 órajel.

> **Ábra:** 12. bal: VA a komparátor + bemenetén, VAX a − bemeneten; a komparátor kimenete (EOC̅), az órajel és a negált Start egy ÉS kapura megy, annak kimenete a számláló órajele; Start → RESET; számláló → D/A → VAX vissza. Közép: Start, lépcső VA-ig, EOC̅ lefut, tC a konverziós idő. Jobb: változó VA három konverziója: 0,580 V → 00001111, 0,469 V → 00001100, 0,391 V → 00001010; kisebb feszültséghez rövidebb idő. ➕ Egy lépcső kb. 0,039 V.

## B3. Fokozatos közelítésű, SAR (o. 13–14)

- Állandó konverziós idő, viszonylag gyors; a mikrokontrollerek beépített A/D-je gyakran ilyen.
- A bemenetet a mérés idejére **jeltartó áramkörrel** rögzíteni kell.

1. START: minden bit törlése, majd kezdés a legmagasabb helyiértékű bittel (MSB).
2. A vezérlő logika a bitet 1-re állítja a regiszterben; a D/A előállítja VAX-ot.
3. A komparátor kimenete 1, ha VAX < VA, és 0, ha VAX > VA. Ha VAX > VA, a bit visszaáll 0-ra; egyébként 1 marad.
4. Következő, kisebb helyiértékű bit, a legalacsonyabbig.
5. Az n. ütemben az LSB is végleges: EOC jelez, az eredmény a regiszterben van.

**Konverziós idő:** n órajel (8 bit: 8, 12 bit: 12). Nem függ a bemenet nagyságától; minden további bit csak egy órajel. A felbontást a regiszter bitszáma adja.

> **Ábra:** 13. bal: komparátor (VA a +, VAX a −) → vezérlő logika (Clock, START be, EOC ki) → regiszter (MSB…LSB) → DAC → VAX vissza. Közép: folyamatábra a fenti lépésekkel. Jobb: VAX ütemenként a teljes skála (FS) arányában, kimenet 10110111. ➕ A próbaszintek: 0,5 → 0,75 (túl nagy, törlés) → 0,625 → 0,6875 → 0,71875 (törlés) → 0,7031 → 0,7109 → 0,7148 FS.

## B4. Flash (o. 14–15)

- Ultragyors: 20 ns alatt is lehet, gyors elemekkel néhány ns.
- **n bithez 2ⁿ − 1 komparátor** kell (➕ 3 bit: 7, 8 bit: 255). Mindegyik saját referenciáját egy stabil forrásról táplált ellenállásosztó adja.
- A bemenet egyszerre jut minden komparátorra. A komparátorok kimenete nem bináris kód; azt a **prioritáskódoló** (Priority encoder) állítja elő.
- Órajel és jeltartó nem kell. A konverziós időt a komparátorok és a kapuk késleltetése adja.
- Hátrány: drága, kis felbontású, nagy fogyasztású.

> **Ábra:** 14.: +10 V-ról 3 kΩ, majd hét 1 kΩ-os ellenállás a földig; leágazások 7, 6 … 1 V; C7…C1 komparátor, kimenetük negált (karikával jelölt) I7…I1 bemenetre megy, tehát a prioritáskódoló aktív alacsony bemenetű;  C (MSB), B, A kimenet; felbontás 1 V. A rajzon a referencia a +, VA a − bemenetre megy, ezért a táblázatban a kimenet fordított logikájú (⚠ H5):
>
> | VA | C1 C2 C3 C4 C5 C6 C7 | C B A |
> |---|---|---|
> | 0–1 V | 1 1 1 1 1 1 1 | 000 |
> | 1–2 V | 0 1 1 1 1 1 1 | 001 |
> | 2–3 V | 0 0 1 1 1 1 1 | 010 |
> | 3–4 V | 0 0 0 1 1 1 1 | 011 |
> | 4–5 V | 0 0 0 0 1 1 1 | 100 |
> | 5–6 V | 0 0 0 0 0 1 1 | 101 |
> | 6–7 V | 0 0 0 0 0 0 1 | 110 |
> | > 7 V | 0 0 0 0 0 0 0 | 111 |

## B5. Összehasonlítás (➕ összeállítás a jegyzet állításaiból)

| | Számláló | SAR | Flash |
|---|---|---|---|
| Konverziós idő | max. 2ⁿ − 1 órajel | n órajel | elemek késleltetése (ns) |
| Függ a bemenő jeltől? | igen | nem | nem (nincs lépésenkénti közelítés) |
| +1 bit ára | dupla idő | +1 órajel | kb. dupla annyi komparátor |
| Órajel | kell | kell | nem kell |
| Jeltartó | a jegyzet nem említi | kell | nem kell |
| Előny | egyszerű, szemléletes | állandó idő, kedvező kompromisszum | leggyorsabb |
| Hátrány | lassú, változó idejű | n lépés kell | drága, kis felbontás, nagy fogyasztás |
| Használat | ma már nem | mikrokontrollerek | ultragyors digitalizálás |

## B6. Feszültség–frekvencia átalakító (o. 15–16, kiegészítő)

- Nem klasszikus A/D: kimenete impulzussorozat, az információ a frekvenciában van. Számlálóval kiegészítve n bites kimenetet is adhat.
- Nem gyors, de egyszerű, olcsó, és kimenete zavarvédett.
- Működés: a kapcsoló Ux-et vagy −Ux-et ad az integrátorra; az integrátor 0 és −UR között fut, ezt két komparátor és egy R-S flip-flop négyszögjellé alakítja, amely a kapcsolót is vezérli. Nagyobb Ux → nagyobb frekvencia (⚠ H6).

> **Ábra:** 15.: fázisfordító (R1/R1), kapcsoló (Q=0: +Ux, Q=1: −Ux), integrátor (R, C), két komparátor (0 és −UR), R-S flip-flop. Időábra: Ux = 1 V sűrű háromszögjel (f1), 0,5 V fele olyan sűrű (f2), 0 V: f3 = 0 Hz. 16.: TSL235R: Light → Photodiode → Current-to-Frequency Converter → négyszögjel; log-log skálán egyenes karakterisztika kb. 0,001–1000 µW/cm² és kb. 0,001–1000 kHz között.

---

# C) Elmozdulás és szervomotor (4. tétel)

## C1. Enkóderek (o. 16–19)

- **Alapelv:** ha a mérést már eleve digitálisan végezzük, elhagyható az A/D, egyszerűbb és olcsóbb a rendszer, kevesebb a szoftverhiba.
- **Egyfázisú:** réselt tárcsa, egyik oldalon LED, másikon fényérzékelő. Forgáskor impulzussorozat, frekvenciája a sebességtől függ; álló tárcsánál a kimenet végig magas vagy alacsony. Sebesség mérhető, **irány nem**. Kerékméret ismeretében megtett út is számolható.
- **Kétfázisú:** két LED–érzékelő pár, a két jel (A, B) azonos frekvenciájú, 90°-kal (negyed periódussal) eltolt. Az irányt az adja, hogy B késik vagy siet A-hoz képest. Példa: hangerőszabályzó, CNC-motor.
- **Nullimpulzus:** gyakori harmadik kimenet; referenciapont kell, mert bekapcsoláskor ezek nem ismerik az abszolút helyzetet.
- **Abszolút kódtárcsa:** több réselt gyűrű, gyűrűnként egy érzékelő. 8 gyűrű = 8 bit = 256 pozíció. Bekapcsoláskor azonnal abszolút helyzetet ad, de drágább.
- **Gray-kód:** bináris kódnál a legnagyobb helyiértékű érzékelő hibája a teljes tartomány 50 %-át jelentheti; ennek kivédésére valók a speciális kódok (⚠ H7).

> **Ábra:** 17.: LED → réselt tárcsa → fotoérzékelő → négyszögesítő. 18.: tárcsa két érzékelővel, A és B negyed periódussal eltolva. 19.: 4 bites Gray-tárcsa, 16 szelet: 0000, 0001, 0011, 0010, 0110, 0111, 0101, 0100, 1100, 1101, 1111, 1110, 1010, 1011, 1001, 1000.

## C2. Szervomotor (o. 19–21)

**Fogalom:** motor + mozgás- és pozícióérzékelő + vezérlő elektronika, **zárthurkú szabályozásban**.

**Analóg megvalósítás:**
- A tengely (közvetlenül vagy áttételen át) potenciométert forgat; ennek középső kivezetésén a feszültség arányos a pozícióval.
- Egy másik, kézi potenciométer adja a célpozíciót (referenciajel).
- Műveleti erősítő komparátorként összeveti a kettőt; kimenete a vezérlőnek előre / stop / hátra értelmű.
- Egyezéskor áll. Ha bármelyik jel változik, addig forog, amíg újra egyeznek. Külső erőnek ellentart.

**Digitális megvalósítás:**
- Potenciométer helyett inkrementális jeladó; impulzusait számláló számolja, kétfázisú jeladónál irány szerint előre vagy vissza.
- A számláló bináris értéke a pozíció. Abszolút helyzethez egy (és csak egy) referenciapont kell, amely nullázza a számlálót.
- Digitális összehasonlító: A = számláló, B = célpozíció (n bit); kimenetei A>B, A=B, A<B.
- Ezeket a részeket rendszerint egyetlen mikrovezérlő valósítja meg.

**Különbség:**

| | Analóg | Digitális |
|---|---|---|
| Pozícióérzékelő | potenciométer | inkrementális jeladó + számláló |
| Pozíció alakja | feszültség | n bites szám |
| Összehasonlítás | műveleti erősítő | digitális összehasonlító |
| Bekapcsoláskor | a feszültség azonnal megadja a helyzetet ➕ | referenciapont kell |
| Előny | egyszerű ➕ | olcsóbb, megbízhatóbb, rugalmasan módosítható (⚠ H8) |

Működésük egyenértékű. A potenciométerek jelének puszta digitalizálása nem biztos, hogy jó út: a legegyszerűbb felépítésre kell törekedni.

**Kis (modellező) szervo:** potenciométer, vezérlő, motor és fogaskerekek egy tokban, pozíciótartó üzemben; analóg és digitális változatban is készül. Három vezeték: GND, +5 V, PWM. Célpozíció: **speciális PWM**, 20 ms periódus; csak egy rövid szakasz hordoz információt.
- Ábra szerint: 0,5 ms = −90° (0°), 1,5 ms = 0° (90°), 2,5 ms = +90° (180°). A szöveg mást mond (⚠ H3).

**Alkalmazás:** modellek, drónok, repülők kormányszervei, szerszámgépek, járműipar, robotok.

> **Ábra:** 20.: két potenciométeres osztó → műveleti erősítő → motorvezérlő → M; szaggatott vonal: mechanikai kapcsolat a motor és az egyik potenciométer közt; piros buborékban a kimenet: STOP, ELŐRE, HÁTRA szint. 21.: jeladótárcsa → CT számláló (külön nullázó bemenet) → A; B a célpozíció; komparátor A>B, A=B, A<B → motorvezérlő → M; piros keret: mikrovezérlő. (Az eredeti feliratok oroszok.)

## C3. PID-szabályozás (o. 21–25)

**A szervo minőségi jellemzői:** beállási pontosság, beállási sebesség, pozíciótartás ereje.

**Miért kell szabályozó?** Ha a legkisebb eltérésre is teljes feszültséget adunk, a motor túlfut, visszafordul, és ide-oda leng: ez a **gerjedés**, amely tönkreteheti a berendezést. Ha a feszültséget lecsökkentjük, megszűnik a gerjedés, de a mozgás használhatatlanul lassú.

Jelölés: hiba e = p_r − p_0 (cél − tényleges), U: beavatkozó jel. Az alábbi képletek egységes előjellel, javítva szerepelnek (⚠ H1).

**P – arányos:** U = k_p · e
- Nagy hibára nagy, kis hibára kis beavatkozás. Egyszerű.
- **Maradó (offset) hiba:** a célt nem éri el, mert kis hibánál a hatás már nem elég.
- Nagyobb k_p: gyorsabb beállás, de nagyobb túllövés és lengés; túl nagynál öngerjedés, növekvő lengés. Példa: „rángató” tempomat.

**D – differenciáló:** U = k_d · (e_most − e_előző)
- A változás sebességére reagál. Általában P-vel együtt használjuk (PD).
- PD: gyorsítja a beállást, de az offsethibát **nem** szünteti meg.
- ➕ Csillapít: a célhoz közeledve a hiba csökken, ezért a D tag a P taggal ellentétesen hat („fékez”), mérsékli a túllövést és a lengést. A mérési zajt viszont felerősíti.

**I – integráló:** U = k_i · Σe
- Az idő során összegzi a hibát, ezért **megszünteti az offsethibát**.
- PI: nincs offset, de erősen lassul a szabályozás.
- Az offset lehet pozitív és negatív is, attól függően, honnan indult a rendszer.

**PID:** U = U_p + U_i + U_d; általánosan U = k_p·e(t) + k_i·∫e(t)dt + k_d·de(t)/dt.
- Gyors és offset nélküli. Elterjedt: sok a tapasztalat, érthető, könnyen megvalósítható.
- **Hangolás:** a három erősítés beállítása. Bármelyik rossz értéke gerjedést okozhat.
- Példa: robotrepülőn külön PID a magasságra, sebességre, irányra, dőlésre; ezek egymásra is hatnak, ezért nehéz a hangolás.

➕ **Blokkvázlat a képletből:** célérték → különbségképző (−: visszacsatolt pozíció) → e → három párhuzamos ág (k_p·e; k_i·∫e; k_d·de/dt) → összegző → U → motor (szakasz) → pozíció → érzékelő → vissza a különbségképzőhöz.

> **Ábra:** 24. (P, cél = 1, 0–20 s): Ap = 1 → csúcs kb. 0,57, beáll 0,5-re; Ap = 2 → csúcs kb. 0,86, beáll kb. 0,67-re; Ap = 5 → csúcs kb. 1,36, hosszan csillapodó lengés kb. 0,83 körül. ➕ A végértékek a k_p/(1 + k_p) összefüggést követik. 25. (0–50 s): P csúcs kb. 0,9, végérték kb. 0,76; PD csúcs kb. 0,95 (leggyorsabb), végérték kb. 0,82; PI lassan áll 1-re; PID kb. 10 s alatt éri el az 1-et, kissé túllő (kb. 1,04), majd kb. 20 s-ra beáll 1-re. A PI is kissé túllő (kb. 1,04, 30 s körül).

---

# D) Távolság- és sebességmérés (2–3. tétel)

## D1. Ultrahangos (o. 26–27)

**Elv:** a hang véges sebességét használja; a kibocsátás és a visszhang közti időt méri (futásidő).

D = t · v / 2, ahol v ≈ 343 m/s (20 °C, földfelszín közelében). Osztás kettővel: a hang oda-vissza teszi meg az utat. A hangsebesség függ a hőmérséklettől, nyomástól, páratartalomtól.

**Miért ultrahang?** Nem hallható, tehát nem zavaró; és a nagyobb frekvencia miatt **jobban irányítható**, pontosabban ismert a mérés iránya. Az adó és a vevő egyetlen egység is lehet.

**Folyamat:** indító (trigger) impulzus → rövid 40 kHz-es impulzussorozat → a jel magas szintre vált → visszhangra várás → visszhangkor alacsony szint. A mérés a csomag végén indul. Az impulzus hossza arányos a távolsággal, tehát az eredmény PWM-szerű jelben, A/D nélkül olvasható.

**Határok:**
- **Legkisebb távolság:** a trigger és a kibocsátott impulzussorozat hosszától függ; ezen belül nem tud mérni.
- **Legnagyobb távolság:** a mérési idő maximált; ha addig nincs visszhang, nincs eredmény.
- Jellemző tartomány: 1–2 cm-től 10 m-ig, gyakorlatban inkább 1–2 m-ig (⚠ H9).

➕ Visszhangidők 343 m/s-mal: 2 cm ≈ 0,117 ms; 2 m ≈ 11,7 ms; 10 m ≈ 58,3 ms.

> **Ábra:** 26.: HC-SR04 modul (tápfeszültség 5 V, Trig, Echo, GND) és adó/vevő – tárgy elrendezés. 27.: egylábas (SIG) érzékelő idődiagramja: 2 µs trigger; Sonar TX 40 kHz-es csomag; SIG magas a csomag kibocsátásától a visszhangig; Sonar RX a visszavert csomag.

## D2. Radar (o. 27–29)

- Ugyanaz a futásidő-elv rádióhullámmal. Sebessége közel fénysebesség (a közegtől függ), ezért **nagyobb távolságra** való: több tíz métertől több kilométerig. Hajók, repülők; a Föld–Hold távolságot is mérték vele.
- ➕ A képlet azonos: D = t · c / 2 (a jegyzet radarra nem írja fel).
- Kapható olcsó Doppler-radarmodul: csak tápfeszültség és soros vonal kell hozzá; a jelet céláramkörök dolgozzák fel, kimenete digitális.
- Ugyanez fénnyel is működik: jobban irányítható, kis tárgy távolsága is mérhető.

## D3. Doppler-hatás (o. 28–29)

- A forrás vagy a visszaverő felület mozgása megváltoztatja az észlelt frekvenciát: **közeledéskor nagyobb, távolodáskor kisebb**. Példa: szirénázó jármű.
- **Doppler-radar:** a kisugárzott frekvencia ismert, a visszavertet méri. Különbség 0: álló tárgy; nagyobb: közeledik; kisebb: távolodik. A különbség **arányos a sebességgel**.
- Futásidőből távolságot, frekvenciakülönbségből sebességet mér, akár egyszerre. ➕ Az egyszerű, folyamatos hullámú modul csak sebességet mér; távolsághoz impulzusos vagy frekvenciamodulált radar kell.
- Alkalmazás: mozgásérzékelő riasztó, véráramlásmérő, traffipax, légiforgalmi radar.
- A jegyzetben **nincs képlet** a frekvenciakülönbségre. ➕ Δf ≈ 2·v·f₀/c, ahol v a sugárirányú sebesség.

> **Ábra:** 28.: mentőautó körül a haladás irányában sűrűbb, mögötte ritkább körhullámok; elöl „High Frequency”, hátul „Low Frequency”. 29.: kézi sebességmérő, kibocsátott és a közeledő autóról visszavert, sűrűbb radarhullám.

## D4. Lézeres (geometriai) távolságmérés (o. 30–31)

- **Miért lézer?** Közel egyetlen hullámhosszú és koherens (azonos fázisú), ezért nagyon jól irányítható: „hosszú, merev mérőrúd”.
- **Elv: háromszögelés, nem futásidő.** A lézerfoltot kamera nézi; a folt helye a képen a távolságtól függ, ebből szögfüggvényekkel számolható a távolság.
- **Feltétel:** a kamera tengelye és a lézersugár szöget zárjon be, és egymáshoz képest rögzítettek legyenek.
- Tartomány: kb. 0,1–20 m.
- **Pontosság:** a folt elmozdulása a képen **nem lineáris** függvénye a távolságnak, ezért többpontos kalibráció kell.
- ➕ Ebből következik a hiba távolságfüggése: távol ugyanakkora távolságváltozás egyre kisebb elmozdulást ad a képen, így egy képpontnyi leolvasási hiba egyre nagyobb távolsághibát jelent. (A jegyzet a nemlinearitást kimondja, ezt a következtetést nem.)
- **Strukturált megvilágítás:** pont helyett mintát (pl. csíkot) vetítünk; a csík magassága a távolságot, törése a felület alakját mutatja. Gyors térbeli felületmérés.

> **Ábra:** 32.: lézer → C és B tárgyhelyzet; a visszavert sugár lencsén át az érzékelőre jut. Geometria: x = CB elmozdulás, α a két sugár szöge, s2 tárgy–lencse, s1 lencse–érzékelő távolság, B′M a folt elmozdulása az érzékelőn. 33.: lézercsík lépcsős tárgyon, a CCD képén megtörő vonal.

---

# E) Elektromágneses spektrum és fény (2. tétel)

## E1. Spektrum (o. 30, á. 31)

Sorrend növekvő frekvencia és energia, csökkenő hullámhossz szerint: rádió → mikrohullám → infravörös → látható → ultraibolya → röntgen → gamma.

| Tartomány | Hullámhossz (ábra) | Energia (ábra) | Amit a jegyzet mond róla |
|---|---|---|---|
| rádió | 5 000 000 000 nm (= 5 m) | 0,000000248 eV | radar; nagy távolságú mérés (a radarok zöme mikrohullámú, lásd K38) |
| mikrohullám | – | – | csak az ábrán (mikrosütő) |
| infravörös | 10 000 nm | 0,124 eV | hősugárzás; 1000 nm felett piroelektromos érzékelő, hőkamera; az üveg nem ereszti át (⚠ H22), arany tükrözi, germánium lencse |
| látható | 500 nm | 2,48 eV | kb. 400–700 nm (máshol 400–750 nm, ⚠ H15); ibolya → vörös |
| ultraibolya | 250 nm | 4,96 eV | csak az ábrán (Nap) |
| röntgen | 0,5 nm | 2480 eV | 10¹⁸ Hz nagyságrend, akár 80 keV; átfed a γ-val; ➕ ionizáló, áthatoló |
| gamma | 0,0005 nm | 2 480 000 eV | 10²⁰ Hz nagyságrend, 30–50 keV felett; ionizáló, roncsoló, áthatoló; elektromos és mágneses tér nem téríti el; magreakciókban keletkezik; méréstechnika, gyógyászat, kutatás, anyagvizsgálat |

Az ábra egy-egy jellemző értéket ad, **nem tartományhatárokat**. ➕ Az értékpárok az E = h·c/λ összefüggéssel egyeznek.

## E2. Fényérzékelők (o. 8, 16, 47)

- **TSL235R:** fotodióda + áram-frekvencia átalakító egy tokban; kimenete a megvilágítással arányos frekvenciájú négyszögjel.
- **IR-dióda:** a jegyzet szerint olcsó távhőmérőkben a piroelektromos detektor helyett 700–1000 nm-re érzékeny IR-dióda van, és ilyen van a távirányítókban is (⚠ H18).
- **Kamera (CCD):** a lézeres háromszögelésben a lézerfolt vagy a csík helyét érzékeli (o. 31, á. 33).
- Fényérzékelő az enkóderben (LED-del szemben), piroelektromos detektor (lásd F8).
- **Fotocella, fotoellenállás: nem szerepel.**

---

# F) Szenzorok és hőmérsékletmérés (1. tétel)

## F1. Csoportosítás a jegyzet alapján

- **Közvetlen hatást érzékelő szenzor (o. 32):** a mérendő mennyiség a szenzorra is hat, és megváltozik valamely jellemzője. Lehet mechanikai (hőtágulás: bimetál, szelencés nyomásmérő) vagy elektromos.
- **Elektromos kimenetű szenzorok két módja (o. 33):**
  - **tulajdonsága változik** (vezetőképesség, ellenállás): termisztor, termoellenállás → ➕ ez a tétel szerinti **passzív**: méréséhez tápfeszültség kell;
  - **generátor jellegű**, maga ad áramot vagy feszültséget: termoelem, piezo szenzor → ➕ ez az **aktív**: nem igényel táplálást.
- **Kimenet szerint:** analóg, A/D-t igénylő; analóg mennyiség bináris jelben (enkóder, ultrahang, TSL235R); teljes digitális modul (radarmodul).
- **Egybeépített elektronika:** a tokban átalakító (TSL235R, o. 16) vagy teljes jelfeldolgozás és soros kommunikáció (Doppler-radarmodul, o. 29) van.
  - ➕ **Intelligens** szenzor: a jelet helyben feldolgozza, és digitálisan kommunikál (esetleg kalibrálja, ellenőrzi is magát). A példák közül ennek a radarmodul felel meg.
  - ➕ **Hagyományos** szenzor: a puszta érzékelő (pl. termisztor, termoelem). A TSL235R és az LM335 átmenet: integrált áramkör van bennük, de feldolgozás nincs.

➕ A passzív/aktív elnevezés iránya a szakirodalomban nem egységes; a jegyzet nem foglal állást.

## F2. Mechanikai és kontakthőmérők (o. 32–33)

- **Bimetál:** két eltérő hőtágulású fém; melegítve elhajlik. Lehet mutatós hőmérő (spirál) vagy **kontakthőmérő** (elhajolva kapcsolót működtet).
- Nagy hiszterézis, kis pontosság, viszont olcsó, és nem kell táplálás. Termosztát, vasaló, hűtő, fűtéscső-ellenőrzés.
- A jegyzet „valamivel pontosabb kontakt hőmérős érzékelőt” is említ, részletek nélkül.
- **Szelencés műszerek (nyomás):** magasságmérő, sebességmérő, variométer, manométer. Energiaforrás nem kell, ezért a legmodernebb repülőn is biztonsági tartalék. Precíziós mérésre nem jók, a hiszterézisük nagy.

> **Ábra:** 34.: spirál bimetál mutatóval. 35.: egyik végén befogott, αA és αB hőtágulású kettős szalag, elhajolva kapcsolót nyom. 36–37.: szelencés magasságmérő, Bourdon-manométer.

## F3. Termoelem (o. 33–35)

- **Elv:** hőelektromos hatás (Seebeck; a jegyzet a Peltier- és Thomson-hatást is említi). Két különböző fém illesztése a **melegpont**, az elvezetés a **hidegpont**; a kettő **hőmérséklet-különbsége** hozza létre a feszültséget.
- **Előny:** nem kell táplálás; kicsi, ezért kis hőkapacitású: alig zavarja a közeget, gyors, kis térfogatban is mér. Széles hőmérséklet-tartomány.
- **Hátrány:** nagyon kis jel, ezért mérőerősítő kell. Az E típus kb. 75 µV/°C.
- **Párok:** vas–konstantán, réz–konstantán, nikkel–krómnikkel, platina–platinaródium.
- **Kiválasztás:** hőmérséklet-tartomány (főleg a maximum), érzékenység, korrózióállóság, reakcióidő. A felső határ elvileg az olvadáspont, gyakorlatban kisebb (tokozás, maradó alakváltozás).

| Típus | + | − | µV/°C 100 / 500 / 1000 °C-on | Állandó használat (°C) | Rövid idejű (°C) |
|---|---|---|---|---|---|
| K | NiCr | NiAl | 42 / 43 / 39 | 0…1100 | −180…1350 |
| T | Cu | CuNi | 46 / – / – | −185…300 | −250…400 |
| J | Fe | CuNi | 54 / 56 / 59 | 20…700 | −180…750 |
| N | NiCrSi | NiSi | 30 / 38 / 39 | 0…1100 | −270…1300 |
| E | NiCr | CuNi | 68 / 81 / – | 0…800 | −40…900 |
| R | Pt13Rh | Pt | 8 / 10 / 13 | 0…1600 | −50…1700 |
| S | Pt10Rh | Pt | 8 / 9 / 11 | 0…1550 | −50…1750 |
| B | Pt30Rh | Pt6Rh | 1 / 5 / 9 | 100…1600 | 100…1820 |
| G | W | W6Re | 5 / 16 / 21 | 20…2320 | 0…2600 |
| C | W5Re | W6Re | 15 / 18 / 18 | 50…1820 | 20…2300 |
| D | W3Re | W6Re | 13 / 20 / 20 | 0…2100 | 0…2600 |

(Referenciapont 0 °C.)

> **Ábra:** 39.: feszültség (mV) a hőmérséklet függvényében; legmeredekebb E (kb. 76 mV 1000 °C-on), majd J, K, N; lent R, S, B.

## F4. Mérőerősítő (o. 35–37)

- **Miért?** A termoelem jele kicsi, zajos, nem terhelhető.
- **Tulajdonságok:** nagyon nagy bemeneti ellenállás (ideális: végtelen), kis kimeneti (ideális: nulla); szimmetrikus bemenet, ezért elnyomja a közös módusú zavart.
- **Erősítés:** A = (1 + 2·R2/R1) · R4/R3, a két bemenet különbségére. Egyetlen ellenállással (R1) állítható, nem lineárisan.
- **A = 1 is hasznos:** impedanciaillesztő nagy kimeneti ellenállású szenzorhoz.
- Offsethibája lehet: nulla bemenetre nem nulla kimenet.
- A szenzorhoz a lehető legközelebb legyen; szélsőséges hőmérsékletnél csak az érzékelő kerül a mérőtérbe.

> **Ábra:** 40–41.: A1 és A2 bemeneti erősítő, köztük R1, visszacsatolásuk R2; A3 különbségképző R3, R4 ellenállásokkal. A 41.-en R1 a tokon kívül. ➕ A rajz szerint A1 az A3 invertáló bemenetére megy, ezért a kimenet előjele fordított (Ube2 − Ube1).

## F5. Termoellenállás (o. 37–38)

- **Elv:** fém ellenállása nő a hőmérséklettel. Rt = R0·(1 + α·t); α = (R100 − R0)/(100·R0). A 0–100 °C-os szűk tartományban közelítőleg lineáris.
- **Elvárások:** kis méret és hőkapacitás (nagy fajlagos ellenállású anyag), nagy α, lineáris karakterisztika, stabil anyag.

| | Platina | Nikkel | Réz |
|---|---|---|---|
| Tartomány (°C) | −190…+600 | −100…+300 | 0…+150 |
| α (1/°C) | 4,0·10⁻³ | 6,17·10⁻³ | 4,0·10⁻³ |
| R0 (Ω) | 100, 500, 1000, 1500 | 100 | 10 |
| Előny | stabil, lineáris, széles tartomány | érzékeny, olcsó | olcsó, lineáris |
| Hátrány | drága | nem lineáris | oxidálódik, kis fajlagos ellenállás |

- ➕ A táblázat a jegyzet kerekített értékeit adja; a szabványos Pt100 α-ja 3,85·10⁻³ 1/°C, a rézé kb. 4,3·10⁻³.
- **Mérés U/I alapján:** R = U/I. **Önmelegedés:** az átfolyó áram hőt termel (az áram négyzetével arányosan), ez zavar, főleg kis hőkapacitású közegben. Nagyobb áram pontosabb mérés, de nagyobb melegedés.
- A feszültségmérő ellenállása legalább három nagyságrenddel nagyobb legyen: ekkor a hiba legfeljebb kb. 0,1 %.

## F6. Mérőhíd, Wheatstone-híd (o. 38–39)

- **Elv:** összehasonlító mérés; az ismeretlen ellenállást ismertekhez hasonlítjuk. Pontosabb, mint az U/I mérés.
- **Kapcsolás:** tápfeszültség A és C között. Egyik ág: R1 (A–D), R2 (D–C, változtatható). Másik ág: R3 (A–B), Rx (B–C, a hőmérő). D és B között galvanométer (VG).
- **Kiegyenlített:** D és B közt nem folyik áram; R2/R1 = Rx/R3, tehát **Rx = R2 · R3/R1**.
- **Mérés:** R2-t addig állítjuk, amíg a műszer nullát mutat; R2 a skáláról leolvasható.
- **Hőmérséklet-kompenzáció: a jegyzetben nincs.** (A „hőkompenzálás” szó egyszer, a mérőtérbe vitt erősítőnél szerepel, o. 36.)

## F7. Félvezetős hőmérők (o. 39–43)

**Termisztor:** félvezető alapú, az ellenállása változik, akár nagyságrendekkel jobban, mint a fémeké.
- **NTC (NTK):** melegedve **csökken**; **PTC (PTK):** melegedve **nő**. (Pontosítás: a több nagyságrendes ugrás a kapcsoló, kerámia PTC-re jellemző, a helye típusfüggő; a szilícium PTC egyenletesen nő.)
- **Előny:** olcsó, nagyon érzékeny, kevés erősítés kell, egyszerű bekötés.
- **Hátrány:** nagy gyártási szórás (egyedi kalibráció, cserénél illesztés), öregszik (átkristályosodás), nem lineáris, szűk tartomány. Precíziós mérésre nem való.
- **Alkalmazás:** tápegység, termosztát, motor/transzformátor/akkumulátor túlmelegedése, szellőztetés vezérlése.

> **Ábra:** 45.: NTC meredeken eső, Pt közel egyenes, termoelem lapos görbe; dR: NTC ≫ RTD ≫ termoelem (⚠ H20). 46. (270–480 K, log R): NTC kb. 4·10⁴ Ω-ról kb. 2·10² Ω-ra esik; PTC kb. 20–30 Ω, majd 380–400 K körül több nagyságrendet ugrik, 10⁴ Ω fölé. 47.: tápfeszültség – ellenállás – termisztor – föld osztó, a közös pont feszültségkövetőn át az A/D bemenetre.

**Dióda hőmérő:** a dióda **nyitófeszültsége** függ a hőmérséklettől (⚠ H10), állandó áram mellett. Szilícium diódánál **lineáris** és stabil.
- 1N4148, 400 µA (mérőkapcsolás: +8 V, 20 kΩ): −50 °C: kb. 700 mV; 0 °C: kb. 600 mV; +50 °C: kb. 500 mV; +100 °C: kb. 410 mV. ➕ Kb. −2 mV/°C.
- Feltétel: a soros ellenállás nagy a dióda belső ellenállásához képest (kb. 10–100 kΩ), a táp stabilizált; kalibrálni kell.
- **Gyors:** a chipre is rákerülhet. A hűtőbordán mérni nagy teljesítményű processzornál már késő.
- **LM335:** 0 °C-on 2,73 V, érzékenység 10 mV/°C, kalibrálható. ➕ Vagyis 10 mV/K, 25 °C-on kb. 2,98 V.

> **Ábra:** 48.: stabil táp – R – dióda, a diódán UD; T1, T2, T3 görbék eltolva. 50.: +5 V – 3,9 kΩ – LM335, az állító lábon 10 kΩ potenciométer.

## F8. Érintés nélküli hőmérés (o. 43–47, kiegészítő)

- **Alap:** 0 K felett minden test sugároz. Melegebb testnél a sugárzás maximuma rövidebb hullámhossz felé tolódik: **Wien-törvény**, λmax = 2,896·10⁻³/T (m, K). Példa: hevített vas: infravörös → vörös → sárga.
- **Zavaró tényezők:** emissziós tényező (fekete test: 1), környezeti hőmérséklet, a közeg elnyelése, tükröződés (pl. Nap).
- **Összsugárzási pirométer:** kb. 800 °C felett (⚠ H11); a sugárzást hőelemre vagy hőellenállásra vetíti. Hőellenállásnál a változást általában **mérőhíddal** mérik (o. 44). Az üveglencse nem ereszti át a hősugárzást.
- **Részsugárzási pirométer:** szűk hullámhossztartomány, színszűrő; az izzószál áramát addig állítjuk, amíg az izzószál „eltűnik”: ekkor a hőmérsékletük azonos.
- **Piroelektromos detektor:** hőmérséklet-**változásra** töltés keletkezik; kondenzátorként viselkedik, nagy bemeneti ellenállású erősítő kell. 1000 nm felett érzékeny, a látható fény nem zavarja. Mozgásérzékelők, távhőmérők (−50…500 °C).

## F9. Hőkamera (o. 47–55, kiegészítő, egyik tétel sem kéri)

- **Szkenneres:** egy detektor, forgó és billenő tükör. Lassú, kényes, de homogén kép. Aranytükör, germánium lencse, hűtött detektor (Peltier, régen folyékony nitrogén).
- **Detektormátrixos:** mikrobolométerek (hősugárzásra változó ellenállás), folyamatos korrekció. Jellemző felbontás 320×240, olcsó 160×120, nagyobb 640×480.
- **Radiometriás** kamera abszolút hőmérsékletet mér, az egyszerűbb csak összehasonlít.
- RGB–IR képfúzió: látszólagos felbontásnövelés; ortofotó és 3D modell készítéséhez is.

## F10. Geiger–Müller számláló (o. 56–58, kiegészítő, egyik tétel sem kéri)

- Példa arra, hogy az analóg érzékelő jele **A/D nélkül** is feldolgozható: az információ az időegységre jutó impulzusok számában van, nem az amplitúdóban.
- Kisnyomású gázzal töltött cső, 500–800 V, a plató tartományában működik.
- **Holtidő:** kb. 10⁻⁵ s, ezalatt nem észlel; erős sugárzásnál több foton kimarad. A fotonok energiáját nem méri.

---

# G) Pótlások általános tankönyvi ismeretből

Ez a fejezet **nem a jegyzetből** származik: a hivatalos tételszöveg azon részeit fedi le, amelyek a jegyzetből hiányoznak. Csak ennyi külső anyag használható az 1–5. tételhez. Minden állítás azonosítót kapott (K1, K2 …), és három független bíráló többségi döntésével került be. (K10, K34, K67, K68 a bírálat során kiesett; K76–K77 a bírálók javaslatára került be, K78 a 2. tétel bírálatakor.)

## G1. Mérőhíd: kitéréses üzem és hőmérséklet-kompenzáció (1. tétel)

Jelölések az F6 kapcsolása szerint: táp UT az A és C pont között; egyik ág R1 (A–D) és R2 (D–C), másik ág R3 (A–B) és Rx (B–C).

- **K1.** A híd két feszültségosztó; a kimenet a két osztópont feszültségének különbsége: U_BD = UT · [Rx/(R3 + Rx) − R2/(R1 + R2)].
- **K2.** Kiegyenlített (nullmódszeres) üzemben a leolvasás nem függ a tápfeszültség pontos értékétől; kitéréses üzemben a kimenet arányos a tápfeszültséggel, ezért az legyen stabil.
- **K3.** Kitéréses üzem: a hidat egy alaphelyzetben kiegyenlítjük, majd az ellenállás megváltozását a kimeneti feszültségből olvassuk le. Folyamatos mérésre alkalmas, a jel mérőerősítőn át A/D-re vihető.
- **K4.** Négy egyforma R ellenállásnál, ha egyetlen elem kis ΔR-rel változik: U ≈ UT/4 · ΔR/R. Példa: UT = 5 V, R = 100 Ω, +4 % → pontosan 49 mV (a közelítés 50 mV).
- **K5.** **Hőmérséklet-kompenzáció elve:** ha a hídban két olyan elem van, amelyet a zavaró hőmérséklet egyformán változtat, és ezek szomszédos hídágakban vannak, akkor a hatásuk kiejti egymást, mert a híd csak az arányokra érzékeny.
- **K6.** Példa nyúlásmérő bélyegre: a mérő (aktív) bélyeg nyúlik és melegszik is; mellé, azonos hőmérsékletű, de terheletlen helyre azonos típusú **kompenzáló bélyeget** teszünk a szomszédos hídágba. A melegedés mindkettőt azonos arányban változtatja, a kimenet nulla marad; csak a nyúlás ad jelet.
- **K7.** Számpélda (100 Ω-os híd, 5 V): ha csak Rx nő 4 %-kal, a kimenet 49 mV; ha R3 és Rx is 4 %-kal nő, Rx/(R3 + Rx) = 104/208 = 0,5, a kimenet 0.
- **K8.** Szemközti hídágba (R1 és Rx) téve ugyanez a két változás **összeadódna** (kb. 98 mV), ezért kompenzálni csak szomszédos ágban lehet.
- **K9.** Ugyanígy ejthető ki a mérővezeték ellenállásának hőfüggése: **háromvezetékes bekötésnél** a két egyforma vezeték szomszédos hídágakba kerül.

## G2. Szenzorok csoportosítása (1. tétel)

- **K11.** **Aktív (generátoros, energiaátalakító)** szenzor: a mért mennyiség energiájából maga állít elő villamos jelet, külső táplálás nélkül. Példa: termoelem, piezoelektromos érzékelő, fényelem (napelem).
- **K12.** **Passzív (paraméteres)** szenzor: a mért mennyiség valamely villamos jellemzőjét (ellenállás, kapacitás, induktivitás) változtatja; kiolvasásához segédenergia kell. Példa: termisztor, Pt100, fotoellenállás, nyúlásmérő bélyeg, kapacitív érzékelő.
- **K13.** A szakirodalomban fordított elnevezés is létezik (aktívnak nevezve azt, amelyik táplálást igényel), ezért vizsgán a definíciót is mondjuk ki. Más értelemben „aktív” az a mérés is, amely maga bocsát ki jelet (ultrahang, radar).
- **K14.** **Hagyományos** szenzor: csak az érzékelő elem, többnyire nyers analóg jellel; az erősítés, a linearizálás, a kalibráció és a digitalizálás a külső áramkör és a számítógép feladata.
- **K15.** **Intelligens (smart)** szenzor: egy egységben van az érzékelő, a jelkondicionálás, az A/D, a feldolgozó egység (mikrovezérlő) és a digitális interfész (pl. I²C, SPI, UART). Kész, kalibrált értéket ad; gyakran önellenőrzés, azonosító, beállítható határérték is van benne.
- **K16.** Hagyományos előnye: olcsó, egyszerű, közvetlen jel, szélsőséges környezetben is használható. Hátránya: zajérzékeny, egyedi illesztést és kalibrációt kíván.
- **K17.** Intelligens előnye: zajtűrő digitális kapcsolat, könnyű csere, kevesebb terhelés a központi egységen, több szenzor közös buszon. Hátránya: drágább, tápot igényel, az elektronika szűkebb hőmérséklet-tartományt visel el.

## G3. Kontakthőmérő (1. tétel)

- **K18.** A szó két jelentése: (1) kapcsoló kontaktust működtető hőmérő; (2) tágabban minden, a testtel érintkező hőmérő, szemben az érintésmentessel.
- **K19.** Higanyos kontakthőmérő: az üvegcsőbe két elektróda nyúlik; a felkúszó, villamosan vezető higanyszál a beállított hőmérsékleten zárja az áramkört. Pontosabb és kisebb hiszterézisű, mint a bimetál, de törékeny, kis áramot kapcsol, és a higany mérgező.
- **K20.** A kapcsolóként működő kontakthőmérő (K18 első jelentése) kétállapotú kimenetet ad (küszöb alatt vagy felett), hőmérséklet-értéket nem; ezért egyszerű termosztátba való, A/D nélkül is beolvasható.

## G4. Fényérzékelők (2. tétel)

- **K21.** **Fotocella (vákuum-fotocella)** elve a **külső fényelektromos hatás**: a fotonok elektronokat ütnek ki a fényérzékeny katódból, az elektronokat a pozitív anód gyűjti össze, így áram folyik.
- **K22.** Elektron csak akkor lép ki, ha a foton energiája eléri a katódanyag kilépési munkáját: h·f ≥ W. Emiatt van határhullámhossz; annál hosszabb hullámú fény bármilyen erős, nem ad áramot.
- **K23.** A fotocella telítési árama a fény erősségével arányos (adott hullámhosszon), és gyors. Hátránya: nagy, törékeny, az áram kicsi, külön feszültségforrás kell. Ma nagyrészt félvezetők váltották fel; erősített változata a **fotoelektron-sokszorozó**.
- **K24.** A köznyelv „fotocellának” hívja a fénysorompót és az alkonykapcsolót is, ezek azonban ma félvezetős érzékelővel működnek.
- **K25.** **Fotoellenállás (LDR)** elve a **belső fényelektromos hatás**: a fény a félvezetőben elektron–lyuk párokat kelt, nő a vezetőképesség, az ellenállás **csökken**. Tipikus anyag a kadmium-szulfid (CdS).
- **K26.** Sötétben jellemzően MΩ nagyságrendű, erős fényben néhány száz Ω – néhány kΩ. Passzív szenzor, feszültségosztóban mérjük.
- **K27.** A CdS fotoellenállás a látható tartományban, 500–600 nm körül a legérzékenyebb, ezért jól közelíti a szem érzékenységét. Olcsó, egyszerű.
- **K28.** Hátrányai: lassú (tíz–száz ms nagyságrend), nem lineáris, nagy a gyártási szórása, hőfüggő; a kadmium miatt az EU korlátozza (RoHS). Alkalmazás: alkonykapcsoló, durva megvilágításmérés.
- **K29.** **Fotodióda:** a fény a pn-átmenet környezetében elektron–lyuk párokat kelt, ezeket az átmenet belső tere szétválasztja, így fényáram folyik.
- **K30.** Két üzemmód: **záróirányú előfeszítéssel** a fényáram széles tartományban arányos a megvilágítással, és gyors; **előfeszítés nélkül** (fényelem) maga ad feszültséget, ezen alapul a napelem.
- **K31.** Válaszideje ns–µs nagyságrendű. Árama kicsi (jellemzően µA), ezért erősíteni kell.
- **K32.** Szilícium fotodióda kb. 400–1100 nm között érzékel, csúcsa 850–950 nm körüli (közeli infravörös). A felső határt a tiltott sáv adja: λ ≈ 1240 nm·eV / 1,12 eV ≈ 1107 nm.
- **K33.** **Fototranzisztor:** a fény a bázisáramot helyettesíti, a tranzisztor ezt fel is erősíti, ezért árama a fotodiódáénak sokszorosa (nagyságrendileg százszorosa), viszont lassabb (µs nagyságrend) és kevésbé lineáris. Alkalmazás: optocsatoló, fénysorompó, enkóder.

| | Fotocella | Fotoellenállás | Fotodióda | Fototranzisztor |
|---|---|---|---|---|
| Elv | külső fényelektromos hatás | belső, vezetőképesség nő | belső, pn-átmenet | belső + erősítés |
| Sebesség | gyors | lassú (ms) | leggyorsabb félvezető (ns–µs) | közepes (µs) |
| Linearitás | jó | gyenge | jó | közepes |
| Jel | kicsi áram | nagy ellenállás-változás | kicsi áram | nagyobb áram |

(K35: a fenti táblázat.)

## G5. Elektromágneses spektrum (2. tétel)

- **K36.** Összefüggések: c = λ·f és E = h·f = h·c/λ. Kisebb hullámhossz: nagyobb frekvencia, nagyobb fotonenergia. Vákuumban mindegyik fénysebességgel terjed (c ≈ 3·10⁸ m/s).
- **K37.** Kerekített tartományok (a határok megállapodás kérdései, források között kissé eltérnek):

| Tartomány | Hullámhossz | Frekvencia | Tulajdonság, alkalmazás |
|---|---|---|---|
| rádió | > 1 m | < 300 MHz | nagy hatótáv, akadályokat jól megkerüli; műsorszórás |
| mikrohullám | 1 mm – 1 m | 300 MHz – 300 GHz | jól irányítható, a vizet melegíti; radar, Wi-Fi, mobil, műhold, mikrosütő |
| infravörös | 780 nm – 1 mm | 300 GHz – 385 THz | hősugárzás; hőmérés, távirányító, optikai szál |
| látható | kb. 380 – 780 nm (kerekítve gyakran 400–700 nm) | 385 – 790 THz | a szem érzékeli |
| ultraibolya | 10 – 380 nm | 790 THz – 30 PHz | kémiai hatás, fluoreszcencia, fertőtlenítés, bőrkárosító |
| röntgen | 0,01 – 10 nm | 30 PHz – 30 EHz | áthatol a lágy szöveten, ionizáló; orvosi kép, anyagvizsgálat |
| gamma | < 0,01 nm | > 30 EHz | atommagból, legnagyobb áthatolás, ionizáló; sugárkezelés |

- A röntgen és a gamma átfed; elsősorban a keletkezés helye különbözteti meg őket: röntgen az elektronoktól (elektronhéj, fékeződés), gamma az atommagból.
- **K38.** A radarok többsége a **mikrohullámú** tartományban működik. A mikrohullám a tágabb értelemben vett rádióhullámok nagyfrekvenciás része, ezért nevezik a radart rádiófrekvenciás mérésnek is.
- **K39.** Az UV legrövidebb hullámú része, a röntgen és a gamma **ionizáló**; a rádióhullám, a mikrohullám, az infravörös és a látható fény nem.
- **K78.** Miért nem ionizáló a látható fény, ha a fotocella katódjából elektront üt ki? A fémből (vagy félvezetőből) néhány eV is elég egy elektron kiszabadításához; az ionizálás különálló atomból vagy molekulából szakít ki elektront, ehhez jellemzően 10 eV körüli vagy nagyobb energia kell. A látható fény fotonja kb. 1,6–3,3 eV.
- **K40.** A látható fény színei rövidebbtől a hosszabb hullám felé: ibolya, kék, zöld, sárga, narancs, vörös. A szem nappali látásnál kb. 555 nm-en (sárgászöld) a legérzékenyebb.

## G6. Radar és Doppler képletei (2. tétel)

- **K41.** Impulzusradar: D = c·t/2. 1 µs visszhangidő 150 m-t jelent.
- **K42.** A legkisebb távolságot az impulzus hossza (adás közben nem vesz), a legnagyobbat az adóteljesítmény, a céltárgy visszaverő felülete, a csillapítás és az impulzusok ismétlési ideje korlátozza: a visszhangnak a következő impulzus előtt meg kell érkeznie.
- **K43.** Doppler-eltolódás visszavert jelnél: Δf ≈ 2·v·f₀/c, ha v sokkal kisebb c-nél. A 2-es szorzó oka: a mozgó tárgy eltolt frekvenciát „hall”, és mozgó forrásként veri vissza.
- **K44.** Példa: f₀ = 24,125 GHz, v = 100 km/h (27,8 m/s) → Δf ≈ 4,47 kHz.
- **K45.** Csak a sugárirányú sebesség számít: Δf ≈ 2·v·cosα·f₀/c. Ezért ferdén mérve a radar a valódinál **kisebb** sebességet mutat, a sugárra merőleges mozgásnál nullát.

## G7. Ultrahang és lézer: a határok és a hiba oka (3. tétel)

- **K46.** Ultrahang legkisebb távolsága: amíg az adó sugároz és a rezgése lecseng (holtidő), a visszhang nem különíthető el. d_min ≈ v·t_holt/2. Példa: 8 periódus 40 kHz-en 200 µs, ez legalább kb. 3,4 cm; külön vevővel ennél kisebb is elérhető.
- **K47.** Legnagyobb távolsága: a hang szétterjed és a levegő elnyeli (nagyobb frekvencián jobban), ezért a visszhang a zajba vész; emellett korlát a maximált mérési idő.
- **K48.** Számít a tárgy is: a kicsi, puha (hangelnyelő) vagy ferde felület gyenge visszhangot ad, a ferde el is tereli a hangot.
- **K49.** Hőmérséklet: v ≈ 331,4 + 0,6·T m/s (T °C-ban). 20 °C eltérés kb. 3,5 % távolsághiba, ha nem korrigáljuk.
- **K50.** A frekvencia kompromisszum: nagyobb frekvencia jobb irányítás és felbontás, de kisebb hatótáv.
- **K51.** Lézeres háromszögelés egyszerűsített modellje (nem a D4 szerinti ferde elrendezés: itt a kamera tengelye párhuzamos a lézerrel, bázistávolság b, fókusztávolság f, folt helye a képen p): D = f·b/p.
- **K52.** Ebből a hiba: |ΔD| ≈ D²/(f·b) · Δp. Ugyanakkora leolvasási hiba (pl. egy képpont) a távolság **négyzetével** arányos távolsághibát okoz.
- **K53.** Példa: b = 10 cm, f = 10 mm, Δp = 5 µm → 1 m-en 5 mm, 2 m-en 20 mm, 5 m-en 125 mm.
- **K54.** Ferde (szöget bezáró) elrendezésben a képlet bonyolultabb, de távol a hiba ugyanígy nő. Csökkenthető nagyobb bázissal, nagyobb fókusszal, finomabb képérzékelővel; ez viszont szűkíti a mérhető tartományt vagy növeli a méretet.
- **K55.** A futásidős lézermérés hibája ezzel szemben nagyrészt az időmérés pontosságától függ, ezért a távolsággal alig nő.

## G8. Kvázi digitális jel és jelátvitel (3. tétel)

- **K56.** **Kvázi digitális jel:** amplitúdója kétszintű, mint a digitális jelé, de az információt **folytonosan változó időjellemző** hordozza: frekvencia, periódusidő, impulzusszélesség, kitöltési tényező, fáziskülönbség.
- **K57.** Példák: frekvenciakimenetű szenzor (pl. TSL235R), PWM-jel, ultrahangos modul visszhangimpulzusának szélessége, enkóder impulzusainak frekvenciája (sebességmérésnél; a 90°-os fáziseltolás előjele csak az irányt adja).
- **K58.** Feldolgozása számlálóval, időzítővel történik; A/D nem kell. Optocsatolóval könnyen leválasztható.
- **K59.** Hátránya: a pontos méréshez idő kell. Adott kapuidő alatt a frekvencia felbontása 1/kapuidő (1 s: 1 Hz; 0,1 s: 10 Hz).
- **K60.** **Analóg átvitel** előnye: egyszerű, folytonos, nincs kvantálási hiba, kis késleltetés. Hátránya: a zaj és a csillapítás közvetlenül a mért értéket rontja; a zaj szűréssel csökkenthető, de a jel sávjába eső része utólag nem választható le.
- **K61.** Nagyobb távolságra analóg jelet **áramként** érdemes küldeni (4–20 mA-es áramhurok): az áramot a vezeték ellenállása nem változtatja meg, a 0 mA pedig vezetékszakadást jelez.
- **K62.** **Digitális átvitel** előnye: a zaj a jelszintek tartalékáig nem okoz hibát, a jel újraformálható, hibafelismerés, hibajavítás lehetséges, közvetlenül tárolható. Hátránya: A/D kell, kvantálási hiba van, sávszélesség és szinkronizáció szükséges.

| | Analóg | Digitális | Kvázi digitális |
|---|---|---|---|
| Információhordozó | amplitúdó (feszültség, áram) | bitsorozat (kód) | frekvencia, periódusidő, impulzusszélesség, fázis |
| Jelszint | folytonos | két szint | két szint |
| Zajtűrés | gyenge | jó | jó |
| Beolvasás | A/D | közvetlen, interfésszel | számláló, időzítő |
| Fő korlát | zaj, csillapítás | kvantálás, protokoll | mérési idő |

(K63: a fenti táblázat.)

## G9. PID kiegészítés (4. tétel)

- **K64.** Blokkvázlat: célérték (alapjel) → különbségképző → hiba (hibajel, rendelkező jel) → három párhuzamos ág (P, I, D) → összegző → beavatkozó jel → beavatkozó szerv (motorvezérlő) → szakasz (motor és terhelés; itt hat a **zavarás**, pl. külső nyomaték) → szabályozott jellemző (pozíció) → érzékelő → negatív visszacsatolás (ellenőrző jel) a különbségképzőre.
- **K65.** P a **jelenlegi**, I a **múltbeli** (összegyűlt), D a várható **jövőbeli** hibára (a változás irányára) reagál.
- **K66.** Az erősítések növelésének jellemző hatása (irányelv, nem minden rendszerre érvényes szabály):

| Növeljük | Felfutás | Túllövés | Beállási idő | Maradó hiba |
|---|---|---|---|---|
| k_p | gyorsabb | nő | nem egyértelmű* | csökken |
| k_i | gyorsabb | nő | nő | megszűnik |
| k_d | alig változik | csökken | csökken | nem változik |

\* Kis k_p-ről indulva a beállás gyorsul, nagy k_p-nél a lengés miatt ismét hosszabb. A táblázat egyetlen erősítés növelését mutatja, a másik kettő változatlan. Bármelyik erősítés túl nagy értéke gerjedést okozhat.


## G10. A/D-átalakítók: felbontás, alkalmazás (5. tétel)

- **K69.** Kvantálási lépcső: U_LSB = U_ref/2ⁿ. 5 V-nál 8 bit: 19,5 mV; 12 bit: 1,22 mV. Ideális kerekítő átalakító kvantálási hibája legfeljebb ±½ LSB.
- **K70.** Példa 10 MHz-es órajellel: számláló típus 8 biten legfeljebb 25,5 µs, 12 biten 409,5 µs; SAR 8 biten 0,8 µs, 12 biten 1,2 µs; Flash kb. 20 ns vagy kevesebb, órajelütemek nélkül.
- **K71.** Komparátorszám Flashnél: 8 bit: 255; 12 bit: 4095. Ezért a Flash jellemzően legfeljebb 8 bites.
- **K72.** Flash alkalmazása: digitális oszcilloszkóp, videojel, radar, nagy sebességű adatátvitel.
- **K73.** SAR alkalmazása: mikrovezérlő beépített A/D-je, adatgyűjtő, ipari és akkumulátoros mérés; jellemzően 8–18 bit, legfeljebb néhány millió minta másodpercenként.
- **K74.** Számláló típus: ma már nem jellemző, főleg az elv szemléltetésére való; elvileg lassan változó jelhez elegendő. Követő (fel-le számláló) változata nem nulláról indul, ezért lassan változó jelnél gyorsabb.
- **K76.** Mi korlátozza az órajelet? Számlálónál és SAR-nál egy ütem nem lehet rövidebb, mint a D/A beállási ideje, a komparátor és a logika késleltetése együtt.
- **K77.** Mi korlátozza a ténylegesen használható felbontást? A bitszámon túl a D/A (Flashnél az ellenállásosztó és a komparátorok) pontossága, a referencia stabilitása és a zaj.
- **K75.** Miért kell SAR-hoz jeltartó? Ha a jel a mérés közben fél lépcsőnél többet változik, a már eldöntött felső bitek hibásak maradhatnak.

---

# Hibák és ellentmondások a jegyzetben

A tananyagba a **javított** változat kerül. A két helyen is szereplő táblázatból, blokkvázlatból (A3–K63, C3–K64) a G) fejezeté az irányadó. „Biztos” = számítással vagy a jegyzet saját ábrájával igazolt; „kérdéses” = a vizsgán érdemes a jegyzet szavával kezdeni.

| # | Hely | Mi a gond | Mit használjunk |
|---|---|---|---|
| H1 | o. 22–25, PID képletek | A P tag az o. 22-n k_p·(p_r − p_0), az o. 24–25-ön k_p·(p_0 − p_r). A D tag (p_r − p_−1) − (p_r − p_0) = régi hiba − új hiba, vagyis −Δe; az általános képlet k_d·de/dt ennek ellentettje. Az I tag előjele közben változatlan. | Biztos. e = célérték − tényleges érték mindenhol; D: új hiba − régi hiba. |
| H2 | o. 24 | „Az offsethiba hatásának növelése megoldható…” | Biztos, elírás: csökkentése. |
| H3 | o. 21, á. 23 | Szöveg: 0,5 ms fix + 0–1 ms, tehát legfeljebb 1,5 ms. Ábra: 0,5 / 1,5 / 2,5 ms, tehát 0,5 ms + 0–2 ms. | Ellentmondás biztos. Az ábra (0,5–2,5 ms, középen 1,5 ms) három értékével önmagában következetes, ezt használjuk. |
| H4 | több helyen | Rossz ábrahivatkozások: 5→6 (o. 6), 34→12 (o. 12), 36→14 (o. 14), „5. táblázat”→38 (o. 34), 7→40 (o. 35), 8→41 (o. 36), 25→57 és 26→58 (o. 49), 31→63 (o. 54). Két 54. ábra van. | Csak visszakereséshez fontos. |
| H5 | o. 14, á. 14 | Szöveg: VA > referencia → a komparátor kimenete 1. Rajz és táblázat: ekkor 0 (fordított logika). | Ellentmondás biztos, de a rajz és a táblázat egymással összhangban van (aktív alacsony kódolóbemenetek), csak a szöveg ír fordított logikát. Az elv ugyanaz; végig egyféle logikát használjunk. |
| H6 | o. 15 | „a négyszögjel periódusideje a mért feszültséggel arányos”; az ábra szerint nagyobb Ux-hez nagyobb frekvencia tartozik. A „fűrészjel” a rajzon háromszögjel; „frekvencia-feszültség” helyett feszültség–frekvencia. | Biztos. A **frekvencia** arányos Ux-szel, a periódusidő fordítottan. |
| H7 | o. 19 | „bármely egy bit hibája legfeljebb ± egy egység” Gray-kódnál. A Gray-kód azt adja, hogy szomszédos pozíciók egyetlen bitben térnek el, így az **átmenetkor** félreolvasott bit okoz legfeljebb egy egység hibát. Elromlott érzékelő nagyobb hibát is okozhat (pl. 0000 → 1000: 0. helyett 15. pozíció). | Biztos. Az átmeneti leolvasásra fogalmazzunk. |
| H8 | o. 20 | „Ennek nem oka az, hogy egy digitális egység olcsóbb, megbízhatóbb…” | Valószínű elírás: „Ennek oka az”. |
| H9 | o. 27 | A 26. ábra moduljára (HC-SR04) 10 m-es felső határ; a 27. ábra más, egylábas érzékelőé. | ➕ A modul adatlapja kb. 2 cm – 4 m-t ad, a 10 m túlzás. Válaszban: „kb. 2 cm-től néhány méterig, gyakorlatban inkább 1–2 m-ig”; a jegyzet 10 m-t ír. |
| H10 | o. 42 | „a dióda nyitóárama … változik”; az ábra nyitófeszültséget mutat állandó áram mellett. | Biztos: nyitófeszültség. |
| H11 | o. 45 | 800 °C felett „a sugárzási maxima a látható tartományba tolódik”. A jegyzet saját Wien-képletével 800 °C-on λmax ≈ 2,7 µm, ami infravörös; láthatóba csak kb. 3600 °C felett (750 nm) kerülne. | Biztos. Helyesen: elegendő **rész** esik a látható és közeli infravörös tartományba. |
| H12 | o. 5 | Fourier-sor: hiányzik a + az a0/2 után; 0…T integrálnál a szorzó 2/T, nem 1/π; f(x) helyett f(t). | Biztos. Tételhez nem kell. |
| H13 | o. 8 | A képaláírásban „TSL 2325 R”. | Biztos: TSL235R. |
| H14 | o. 10, á. 10 | „effektív feszültség” felirat, de az értékek (25 % → 1,25 V) középértékek. | Biztos: középérték. |
| H15 | o. 30, 46 | Látható fény: 700–400 nm, illetve 400–750 nm. | Kerekítési eltérés. „Kb. 400–700 nm, a vörös vége 750 nm-ig”. |
| H16 | o. 4 | A függvénynél y az időpillanat, x a feszültség, és „kölcsönösen egyértelmű”. | Biztos: minden időponthoz egyetlen feszültség; nem kell kölcsönösség. |
| H17 | o. 31 | A csík magassága „arányos” a távolsággal, ugyanott: a kapcsolat nem lineáris. | Biztos: „függ a távolságtól”. |
| H18 | o. 47 | A 700–1000 nm-es IR-diódát hőmérő-érzékelőként és távirányító-diódaként együtt említi. | Biztos. A távirányító adója kibocsátó IR LED, a vevője fotodióda; szobahőmérsékletű test sugárzását (csúcs kb. 10 µm) ilyen dióda nem méri. |
| H19 | o. 35 | Az E típus „(Cr-Ni)”. | Biztos, a 38. ábra szerint E = NiCr–CuNi. |
| H20 | o. 40, á. 45 | A termoelem ellenállás–hőmérséklet diagramon szerepel. | Biztos. A termoelem feszültséget ad; R(T) diagramra csak NTC és Pt való. |
| H21 | o. 42 | Az LM335 a „digitális eszközökhöz közvetlenül kapcsolható” szenzorok példája. | Biztos. Kimenete analóg feszültség, A/D kell hozzá. |
| H22 | o. 48 | 1000 nm felett „az üveg nem átlátszó”. | Biztos. A közönséges üveg kb. 2,5 µm-ig átereszt; a hőkamera néhány µm feletti tartományában nem átlátszó. |

# Hiányzó tételrészek

Ezeket a hivatalos tételszöveg kéri, de a jegyzetben nincsenek. **A G) fejezet pótolja őket** általános tankönyvi ismeretből:

1. **1. tétel:** hőmérséklet-kompenzáció hídkapcsolással.
2. **1. tétel:** a passzív / aktív / hagyományos / intelligens szenzor fogalma (példák vannak).
3. **2. tétel:** fotocella és fotoellenállás; a fotodióda működése.
4. **2. tétel:** a mikrohullám és az UV tulajdonságai; a Doppler-képlet.
5. **3. tétel:** a „kvázi digitális jel” elnevezés; a lézeres mérési hiba távolságfüggésének kimondott indoklása; az ultrahang felső határának további okai.
6. **4. tétel:** PID-blokkvázlat ábraként (a képletből megrajzolható).
7. **1. tétel:** a kontakthőmérőkről csak a bimetál kapcsoló szerepel; a kiegyenlítetlen (kitéréses) mérőhíd nem.
8. **5. tétel:** nincs összesítő összehasonlítás, az alkalmazási területek hiányosak.
