# Robottechnika alapjai – tudásbázis a 16–20. tételhez

Ez a fájl a tárgy (`NBXRT1HBNF`) 52 oldalas, 2020/2021-es **hallgatói jegyzetének** („Robottechnika alapjai”, kidolgozott tételek) rendszerezett, saját szavas kivonata, tankönyvi pótlásokkal. A 16–20. tétel tananyaga ebből készül; a PDF-et nem kell újra elolvasni.

**Belső munkaanyag.** A tanulói oldalakon a forrásra, oldalszámra nem hivatkozunk.

## Konvenciók

- **Hivatkozás:** `(o. 12)` = a PDF 12. oldala (nem a lap alján lévő szám; az 3-mal kisebb).
- **A–F fejezet:** a jegyzet tartalma, tömörítve. **G fejezet (R1, R2 …):** tankönyvi pótlás, három független bíráló többségi döntésével.
- **`⚠ Hn`:** a jegyzet hibás vagy pontatlan helye, lásd a hibatáblázatot. A tananyagba a javított változat kerül.
- **`➕`:** a kivonatoló számítása vagy következtetése.
- A jegyzet nem hivatalos diasor, hanem hallgatói munka: ahol a tankönyvi ismeretnek ellentmond, a tankönyv az irányadó.

## Lefedettség a 16–20. tételhez

| Tétel, tételrész | Hely | Mélység |
|---|---|---|
| **16** alaptípusok kinematikai felépítés szerint | o. 6–8 | teljes; Delta csak említve → R1–R6 |
| **16** tipikus alkalmazási területek típusonként | o. 7–10 | részleges → R7 |
| **16** robotválasztás szempontjai | o. 9 | teljes, felsorolásszerű → R8–R10 |
| **16** a megfelelő felépítés megválasztásának módszere | o. 9–10 | teljes |
| **17** robotcsukló egyszerűsített dinamikai modellje | o. 11, 15–17 | teljes (⚠ H1–H5) |
| **17** PD és PID elvi működése a modellen | o. 12–18 | teljes (⚠ H6, H7) |
| **17** energetikai viszonyok | o. 12–14 | teljes |
| **17** száraz súrlódás és kiküszöbölése | o. 17–18 | teljes |
| **17** motortípusok | o. 29–32 | teljes (⚠ H9–H12) |
| **17** útmérő rendszerek | o. 26–28 | teljes (⚠ H13) |
| **17** H-híd, PWM | o. 29–30 | teljes (⚠ H8) |
| **18** programozás alapvető módszerei | o. 4 (nyelvek, említés) | **nincs** → R18–R24 |
| **18** bázis-, szerszám- (TCP), felhasználói koordinátarendszer | o. 6–7, 33–38 | részleges (keretek, transzformációk) → R25–R30 |
| **18** TCP és terhelési adatok beállítása | o. 7 (egy mondat) | **nincs** → R31–R36 |
| **19** csukló-, lineáris, körinterpoláció különbségei | o. 4–5 (említés) | **nincs** → R37–R43 |
| **19** mozgásutasítások paraméterei | – | **nincs** → R44–R49 |
| **19** alkalmazási lehetőségek | – | **nincs** → R50 |
| **20** pick-and-place lépései, pozíciók, megközelítés | gyakorlati feladatlapok | teljes → **U1–U24**, kiegészítve R51–R58 |
| **20** megfogó vezérlése, biztonság | gyakorlati feladatlapok (megfogó) | megfogó: U8, U10; biztonság **nincs** → R59–R66 |

---

# A) Alapok (16. tétel)

## A1. Történet és generációk (o. 4–5, kiegészítő)

- A „robot” szó: Karel Čapek R.U.R. című drámája (1920-as évek eleje); szláv „munka” tőből.
- **Szervomechanizmus:** zárt szabályozási kör, amelyben kis energiájú irányító rendszer nagy energiájú végrehajtót vezérel.
- Első ipari robot: Unimate (Devol és Engelberger, Unimation; ⚠ H16); gömbkoordinátás.
- **Generációk:** 1. (kb. 1960–80): csak mozgat, a környezetét nem érzékeli (⚠ H22), pont–pont mozgás. 2. (1980–2000): érzékelők, folyamatos pályavezérlés, számítógép és PLC a vezérlőben. 3. (2000–2012): kamera, lézerszkenner, valós idejű beavatkozás. 4. (2012-től): mesterséges intelligencia.
- A robotok a 80-as évek végére terjedtek el; ekkorra kifejlődtek a robotprogramozási nyelvek: változók, ciklusok, elágazások; pont–pont mellett egyenes és kör menti interpoláció; PLC-funkció, ki- és bemenetek.

## A2. Fogalmak (o. 5–8)

- **Robot:** önműködő mechatronikai rendszer; újraprogramozható, legalább 3 szabadsági fok mentén mozog, és meg tudja határozni a saját pozícióját.
- **Kinematikai lánc:** csuklókkal összekötött merev tagok sora. **Nyílt** (hurokmentes, minden csukló szabadon állítható) vagy **zárt**; **soros** (minden tagnak egy őse van) vagy **párhuzamos**. A robotkarok többsége soros és nyílt; párhuzamos: Stewart-platform, Delta.
- **Csukló (joint):** egy elmozdulási lehetőséget enged, a merev test 6 szabadsági fokából 5-öt elvesz.
  - **Rotációs (R):** forog. **Transzlációs (T, máshol P):** csúszik.
- **Tag (link), bázis (base):** a környezethez rögzített tag. **Végperem, szerszámkarima (flange):** szabványos felület, erre kerül a **szerszám (tool)**: megfogó, hegesztőpisztoly, csavarozó; ez nem a robot része.
- **TCP (Tool Center Point):** a szerszám munkapontja. Szerszámcserekor újra kell konfigurálni; a végperem és a TCP nem ugyanaz.
- **Csuklóképlet:** a csuklók betűi a bázistól a szerszámig, pl. RRTR.
- **Szabadsági fok (DoF):** a helyzet egyértelmű megadásához szükséges független adatok száma (⚠ H14). Merev test a térben: 6 (3 eltolás, 3 forgatás). Az emberi kar: 7.

> **Ábra (o. 6):** szabályozási kör: q_d (elvárt) → különbségképző → Controller → u → Robot (motor … szenzor) → q, visszacsatolva. Csuklójelek: R: forgó, T: csúszó.

## A3. Robottípusok (o. 7–8)

| Típus | Csuklóképlet | Jellemzők a jegyzetből |
|---|---|---|
| **Gömbkoordinátás** (polár) | RRT | az első robotstruktúra (Unimate); munkatere gömbhéj-szerű |
| **Hengerkoordinátás** | RTT | függőleges tengely körül forog, fel-le és ki-be mozog; 70-es évek végén, 80-as évek elején terjedt el; munkatere hengergyűrű |
| **Descartes** (lineáris, portál) | TTT | többnyire 4 DoF (+ forgató csukló); olcsó, egyszerű felépítés és irányítás, a számítások lineárisak; munkatere téglatest |
| **SCARA** | RRTR vagy RRRT | 4 DoF; gyógyszer-, élelmiszeripar, elektronikai szerelés |
| **Antropomorf** (csuklós kar; ⚠ H23) | RRRRRR | az első három csukló a kézcsukló középpontját pozicionálja, a másik három a szerszám orientációját adja |

(A munkaterek alakja az ábrákról leolvasva.) A kézcsukló (wrist) opcionális: gömb- és hengerkoordinátásnál RRR, Descartes-nál R.

**SCARA irányfüggő merevsége (o. 8):** vízszintesen a hajtás és a szabályozás tart ellen, ezért ott engedékenyebb; függőlegesen a mechanika (csapágyak) veszi fel a terhelést, ezért ott merev. (⚠ H15)

## A4. Robotválasztás (o. 9–10)

**Szempontok:** gazdaságosság (TCO, teljes birtoklási költség); mozgásképesség; sebesség, termelékenység; munkatér mérete és alakja; teherbírás (payload); egyéb: ki- és bemenetek, hálózati illesztés, betanítási és programozási lehetőségek.

**A módszer – mozgásképesség elemzése:**
1. Hány tengelyű mozgás kell a feladathoz? (**feladattér DoF**)
2. Mely irányokban kell eltolás, illetve forgatás?
3. Melyik a **legegyszerűbb** robot, amely erre alkalmas? ➕ Robot DoF ≥ feladat DoF, **és** a szabadsági fokok a kívánt irányokba essenek: a 4 tengelyes SCARA nem tud dönteni.

**Redundancia:** ugyanazt a mozgást a robot többféleképpen is meg tudja valósítani.
- **Relatív:** a feladathoz képest van több szabadsági foka.
- **Abszolút:** 6-nál több szabadsági foka van (7–8 tengelyes robot).

**Példák:**

| Feladat | Szükséges DoF | Robot |
|---|---|---|
| alkatrész-beültetés nyomtatott áramkörre | 4: X, Y, Z, Θ (forgás Z körül) | Descartes + forgató, SCARA, Delta |
| karosszériafestés | legalább 6: X, Y, Z és három forgatás | antropomorf (6–7 DoF) |
| kartondobozok palettázása | 4: X, Y, Z, Θ | portál, 4 tengelyes palettázó robot |
| szerszámgép-kiszolgálás | egyszerű 3; átlagos 4–6; nehezen hozzáférhető 7 | portál; antropomorf; redundáns antropomorf |

Egyéb területek (o. 10): sebészrobot, kollaboratív robot (a motoráramot figyeli, ebből veszi észre az ütközést; ⚠ H17), ömlesztett csavar válogatása strukturált fénnyel.

---

# B) Robotcsukló dinamikája (17. tétel)

## B1. Modell (o. 11)

- A robot mozgását **egyszerűsítve** csuklónként szétválasztva vizsgáljuk (⚠ H24). ➕ A valódi kar csuklói hatnak egymásra, a tehetetlenség és a súly nyomatéka a karhelyzettől függ; nagy áttételnél ez a hatás kicsi. Csuklókoordináta: q (forgónál fok vagy radián, csúszónál hossz).
- **Forgó csukló:** J tehetetlenségi nyomaték (kg·m²), k_t torziós merevség (N·m/rad), b_t torziós csillapítás (N·m·s/rad), φ szög.
- **Csúszó csukló:** m tömeg (kg), k merevség (N/m; ⚠ H1), b csillapítás (N·s/m), x pozíció.
- A két eset matematikailag azonos.
- **Rugó:** az elmozdulással arányos, visszahúzó erő. **Csillapító:** a sebességgel arányos, vele ellentétes erő.

> **Ábra:** fal – rugó (k) és csillapító (b) párhuzamosan – m tömeg, x tengely. Forgó változat: rúd a csuklóban, torziós rugóval és csillapítóval.

## B2. A szabályozó mint rugó és csillapító (o. 12–14)

Jelölés: x_d elvárt pozíció, x tényleges, **x_e = x_d − x** hiba. Cél: x_e → 0, gyorsan, pontosan, stabilan.

- **P tag = rugó:** F = k·x_e. Egyedül **csillapítatlan lengést** ad: a tömeg lendületből túlfut a célon.
  - **Energia:** a rugó helyzeti energiája (½·k·x_e²) és a mozgási energia (½·m·ẋ²) veszteség nélkül alakul egymásba; az összegük állandó. A célponton áthaladva a helyzeti energia nulla, a mozgási a legnagyobb.
- **D tag = csillapító:** a sebességgel arányos, vele ellentétes erő (⚠ H6). **Energiát von el** (nem konzervatív erő).
  - Kis csillapítás: sokáig leng; nagy: lassan simul be; jó beállításnál gyorsan, lengés nélkül vagy alig túllendülve áll be.
- **Példa: lengőajtó** (rugó + csillapító): ne lengjen, finoman és ne túl lassan csukódjon. Ez PD-szabályozó, állandó céllal; robotnál a cél a program szerint változik.
- **A robotban** a rugó és a csillapító szerepét útmérő, számítógép, teljesítményelektronika és motor veszi át: x_e-t mérjük, F-et számoljuk.

## B3. Mozgásegyenlet és megoldása (o. 15–17)

Newton II.: m·ẍ = −k·x − b·ẋ, rendezve **m·ẍ + b·ẋ + k·x = 0** (csillapított szabad lengés; ⚠ H2). Itt x a céltól mért kitérés (x_d = 0, x = −x_e), tehát ez ugyanaz, mint a PD-törvény: F = k·x_e + b·ẋ_e. Másodrendű, lineáris, homogén, állandó együtthatós, közönséges differenciálegyenlet.

Normálalak: **ẍ + 2·D·α·ẋ + α²·x = 0**, ahol
- **α = √(k/m)**: a csillapítatlan rendszer saját körfrekvenciája (rad/s; ⚠ H3),
- **D = b/(2·m·α)**: relatív csillapítási tényező (mértékegység nélküli).

Karakterisztikus egyenlet: λ² + 2Dα·λ + α² = 0 (⚠ H4), λ₁,₂ = −Dα ± α·√(D² − 1).

| Eset | Gyökök | Viselkedés |
|---|---|---|
| D = 0 ➕ | tisztán képzetes (±iα) | állandó lengés (a tisztán P szabályozó) |
| 0 < D < 1 | komplex konjugált | csillapodó lengés, körfrekvenciája γ = α·√(1 − D²) |
| **D = 1** | két egyforma valós (−α) | **kritikus csillapítás**: lengés nélkül a leggyorsabb beállás; erre szokás hangolni |
| D > 1 | két különböző valós | túlcsillapított: nem leng, de lassabb |

➕ Példa: m = 2 kg, k = 200 N/m → α = 10 rad/s; a kritikus csillapításhoz b = 2·m·α = 40 N·s/m kell.

**Mi a baj a PD-vel?** Gyors és stabil, de súrlódásnál **nem pontos**. Elvileg bármekkora pozitív P mellett stabil, a valóságban viszont a számítógép **mintavételesen** szabályoz, ezért túl nagy P-nél instabil lehet.

## B4. Száraz súrlódás és az I tag (o. 17–18)

- F_s = −μ·m·g·sgn(ẋ): nagysága nem függ a sebességtől, iránya mindig a mozgással ellentétes; ẋ = 0-nál ugrik, ezért nem lineáris.
- **Következmény:** bármekkora (véges) P mellett maradhat hiba (⚠ H25). ➕ Ha a tömeg sebessége nullára csökken, és ott a rugóerő nem nagyobb a tapadásnál, a tömeg ott marad: |x_e| ≤ μ·m·g/k (a tapadási és a csúszási együtthatót egyenlőnek véve). Példa: μ = 0,1; m = 2 kg; k = 200 N/m → legfeljebb kb. 9,8 mm.
- P-t nem lehet minden határon túl növelni.
- **Megoldás: I tag:** F_I = I·∫x_e dt. Amíg van hiba, az erő nő, míg le nem győzi a súrlódást. Ára: „virtuális energiatároló”, növeli a lengésre való hajlamot, rosszul beállítva instabil. (I mértékegysége N/(m·s).)

**Összegzett szabályozási törvény: F(t) = P·x_e + I·∫x_e dt + D·ẋ_e**, ahol P a rugómerevségnek (k), D a csillapításnak (b) felel meg (⚠ H7).

## B5. Megvalósítás (o. 19, 25)

- Többnyire PD-t használnak, az I tagot csak szükség esetén és korlátok között.
- Korszerű csukló: **kaszkád szabályozás**, három egymásba ágyazott hurok: kívül pozíció, benne sebesség, legbelül nyomaték (áram). Kevésbé kényes feladatnál egyetlen hurok is elég.

> **Ábra (o. 17):** a rendszert nyugalmi helyzetből, kezdősebességgel (meglökve) indítjuk: x nulláról felfut egy csúcsra, majd D = 1-nél gyorsan, D > 1-nél lassabban simul vissza nullához, átlendülés nélkül. Súrlódás: sgn(ẋ) ugrófüggvény.

---

# C) Hajtás és útmérés (17. tétel)

## C1. Az aktív csukló részei (o. 25–26)

- **Aktuátor:** villany-, hidraulikus vagy pneumatikus motor (forgó vagy lineáris). **Fék:** kikapcsoláskor tartja a kart.
- **Irányító szerv:** mikrovezérlő, FPGA, SoC, PC.
- **Mérőrendszer:** pozíció (a legfontosabb), sebesség (tachogenerátorral közvetlenül vagy a pozícióból számolva), erő/nyomaték.
- **Erőátvitel:** a motor gyorsan forog, a kar lassan mozog, ezért kell áttétel: bolygómű, **hullámhajtómű** (harmonic drive, nagy áttétel, robotban gyakori), fogaskerék, szíj. Forgóból egyenes: golyósorsó. Vezetés: lineáris vezeték, csapágy.
- **Teljesítményelektronika:** FET, IGBT kapcsolók hídkapcsolásban.
- **Szervomotor** = motor + mérőrendszer + szabályozó + teljesítményvezérlő; bármely motorból lehet.

## C2. Útmérő rendszerek (o. 26–28)

| Szempont | Egyik | Másik |
|---|---|---|
| jel | **analóg**: folytonos kimenet (potenciométer, rezolver) | **digitális**: kétállapotú kimenetek (enkóder) |
| hely | **közvetlen**: magán a szabályozott csuklón mér, pontosabb (pl. szerszámgép üvegléce; ⚠ H26) | **közvetett**: a hajtáslánc más pontján, pl. a motortengelyen; a helyzetet számoljuk |
| tartalom | **abszolút**: azonnal a helyzetet adja (potenciométer, sokbites Gray-kódos tárcsa) | **inkrementális**: csak a változást adja, számolni kell |

**Inkrementális enkóder:** két optikai kapu (A, B) negyed periódussal eltolva (⚠ H13): két négyszögjel. Az **élek** a lépést, a két jel **sorrendje** az irányt adja (**kvadratúra**).
- Állapotsor: 00 → 10 → 11 → 01 → 00 egyik irányban +1, visszafelé −1. Átlós ugrás (00 ↔ 11) hibás.
- Olcsó, de kikapcsoláskor elfelejti a helyzetet: **referenciafelvétel** kell (végálláskapcsoló vagy fordulatonként egyszer jelző indexcsatorna).
- Felbontás: impulzus/fordulat, illetve impulzus/méter. ➕ 1000 impulzus/fordulat a négy él számolásával 4000 lépés, vagyis 0,09°.
- **Ökölszabály:** az útmérő egy tizedesjeggyel legyen pontosabb az elvárásnál (1 mm-hez 0,1 mm).
- Korszerű robotokon jellemző az **abszolút** enkóder (⚠ H13).

## C3. Kefés egyenáramú motor (o. 29–31)

- Mágneses térben az áramjárta vezetőre erő hat (F = B·I·l, ha merőlegesek; ⚠ H9). Állórész: a mágneses teret adja (állandó mágnes vagy gerjesztőtekercs); forgórész: tekercs. A **kommutátor** és a szénkefe fordítja az áram irányát, hogy a nyomaték iránya állandó maradjon.
- **Nyomaték:** τ = k·I. **Indukált feszültség:** U_ind = k·ω. **Áram:** I = (U_k − U_ind)/R (⚠ H10).
- Induláskor nagy az áram és a nyomaték; gyorsulva nő az ellenfeszültség, csökken az áram, és beáll az egyensúlyi fordulatszám, ahol a motor nyomatéka egyenlő a terhelésével; terheletlenül U_ind ≈ U_k (⚠ H27). Nagyobb terhelés: kisebb fordulatszám.
- Lassú robotkarhoz a motor gyorsan forog, és nagy áttétel lassítja. Több pólus egyenletesebb nyomatékot ad.
- ➕ Példa: U = 12 V, R = 1 Ω, k = 0,05 N·m/A: álló helyzetben 12 A és 0,6 N·m; terheletlenül 240 rad/s (kb. 2290 1/min).
- Jó: elterjedt, egyszerű a hajtása. Rossz: kopik a kefe, a forgó tekercset nehéz hűteni.

> **Ábra (o. 30):** nyomaték–szögsebesség egyenesek: U < U_n, U_n, U > U_n párhuzamosan eltolva, lejtenek.

## C4. H-híd (o. 30)

Négy kapcsoló: A (bal felső), B (jobb felső), C (bal alsó), D (jobb alsó); a motor a két középpont között.

| Zárt kapcsolók | Hatás |
|---|---|
| A + D | egyik irányba forog |
| B + C | másik irányba forog |
| A + B vagy C + D | a motor kapcsai rövidre zárva: álló motoron nem folyik áram, forgó motort fékez (⚠ H8) |
| egyik sem ➕ | a motor szabadon kifut |
| A + C vagy B + D | **tiltott**: a tápot rövidre zárja, védelem kell |

## C5. PWM (o. 29–30)

- Állandó periódusidejű (T) négyszögjel; az információ a **kitöltési tényező**: D = d/T (d: magas szint ideje).
- Kellően nagy frekvencián olyan, mintha a névleges feszültség D-szeresét adnánk a motorra. Azért működik, mert a tekercs induktivitása és a forgórész tehetetlensége kisimítja.
- Előny az analóg vezérléssel szemben: a kapcsolóelem kevésbé melegszik ➕.

## C6. További motorok (o. 31–32)

| Motor | Előny | Hátrány | Hol |
|---|---|---|---|
| **Kefés DC** | egyszerű hajtás (H-híd), szenzor nélkül is megy | kefe kopik, forgó tekercs rosszul hűl | kis teljesítmény: ablakemelő |
| **Léptető** | olcsó, robusztus, nyílt hurokban is pozicionál | állva is áramot vesz fel; túlterhelve lépést veszt; külön meghajtó kell | ipari szerszámgépen jellemzően nem; ➕ 3D nyomtató, kis asztali gép |
| **BLDC / PMSM** | nagy teljesítménysűrűség, nincs kefe, jól hűthető | a forgórész helyzetét ismerni kell (enkóder, Hall-szenzor), bonyolult jelfeldolgozás | **korszerű robotok, szerszámgépek** |
| **Aszinkron** | egyszerű, robusztus, szenzor nélkül is megy, nincs kommutátor (⚠ H12) | kis sebességen, pontos feladatra kevésbé jó | ipari hajtás, lift |

- **Léptetőmotor:** a tekercsek sorban gerjesztve lépésenként forgatják a rotort. Lépésszög (pl. 0,5°; ⚠ H11). **Billenőnyomaték:** a legnagyobb nyomaték, amelynél még lép; e fölött lépést veszt; a sebességgel csökken.
- **BLDC/PMSM:** állandó mágneses forgórész, háromfázisú állórész-tekercselés; az állórész forgó mezőjét a forgórész **szinkronban** követi. Háromfázisú híd hajtja. A kettőt főleg a hajtás módja és a szenzorok különböztetik meg: ➕ BLDC: hatlépéses (trapéz) kommutáció, gyakran Hall-szenzorral; PMSM: szinuszos áram, enkóderrel vagy rezolverrel, egyenletesebb nyomaték.
- **Aszinkron motor:** 120°-kal eltolt háromfázisú áram forgó mezőt kelt; a kalickás forgórész kissé lemarad (**szlip**). Fordulatszám: frekvenciaváltóval.

---

# D) Koordinátarendszerek, transzformációk (18. tétel, o. 33–38)

- Minden tárgyhoz koordináta-rendszert (**keret, frame**) rendelünk; a helyzet = **pozíció + orientáció**. A keretek viszonyát transzformáció írja le.
- Keretek a jegyzetben: világ (W), robot (R), TCP, kamera, tárgy.
- **Transzformáció a robotikában:** eltolás és forgatás. Értelmezés: **passzív** (ugyanazt a helyzetet másik keretben írjuk le) vagy **aktív** (a tárgyat mozgatjuk).
- **Eltolás:** r′ = r + d. **Forgatás:** 3×3-as mátrix; oszlopai a B keret tengelyei az A keretben. Ortogonális: inverze a transzponáltja, determinánsa +1.
- Általános eset: ᴬp = R·ᴮp + ᴬp_BO (előbb forgat, aztán eltol).
- **Elemi forgatások** ᴬ_B R alakban (⚠ H18): R_z(γ) = [cosγ −sinγ 0; sinγ cosγ 0; 0 0 1]; R_x, R_y hasonlóan. Pozitív irány: jobbkéz-szabály. Minden orientáció legfeljebb három elemi forgatásból összerakható.
- Orientáció megadása: forgatási mátrix, Euler-szögek, Roll–Pitch–Yaw, tengely és szög, kvaternió.
- **Homogén transzformáció:** 4×4-es mátrix [R d; 0 0 0 1]; az eltolás és a forgatás egyetlen szorzás, a transzformációk szorzással láncolhatók. Inverze: [Rᵀ −Rᵀd; 0 0 0 1].

> **Ábra (o. 33):** világkeret (W); robotkar talpán R, csúcsán TCP keret; tárgy (D), kamera (C), robotporszívó (V) saját kerettel; nyilak a tárgytól a többi kerethez, rajtuk a transzformációk. (Indexhibák: ⚠ H28.)

---

# E) Mobil robotok (o. 20–24, egyik tétel sem kéri)

- Kerekes (differenciális, autószerű, tricikli, omni), lánctalpas, lábas. **Holonóm:** bármely irányba indulhat (omni); **anholonóm:** nem (autó, differenciális).
- **Odometria:** a kerékelfordulásból számolt helyzet; d_c = (d_l + d_r)/2, φ = (d_r − d_l)/D, x′ ≈ x + d_c·cosΘ, y′ ≈ y + d_c·sinΘ. Szisztematikus hiba: kerékátmérő, nyomtáv; véletlen: csúszás.
- SLAM: egyidejű térképezés és helymeghatározás. Szenzorok: enkóder, ütközéskapcsoló, ultrahang, LIDAR, kamera, IMU.

# F) Mechanikai alapok (o. 39–52, egyik tétel sem kéri)

- Anyagi pont, pálya, sebesség = a helyvektor deriváltja, gyorsulás = a sebesség deriváltja. Merev test sebessége: v_B = v_A + ω × r_AB.
- Newton-törvények; lendület, perdület. **Tehetetlenségi nyomaték:** a forgatással szembeni ellenállás; a tengelytől távolabbi tömeg többet számít. **Súlypont:** ide redukálható az erőrendszer. (Ez a kettő a 18. tételben a terhelési adatoknál kell.)

---

# G) Pótlások általános tankönyvi ismeretből

A hivatalos tételszöveg azon részei, amelyek a jegyzetből hiányoznak. Csak ennyi külső anyag használható a 16–20. tételhez. (R58 a bírálat során kiesett, R67–R68 a bírálók javaslatára került be, R69–R71 a 17., R72 a 18., R73–R74 a 19., R75–R77 a 20. tétel bírálatakor. A R14, R16, R26, R33, R41, R42 részletei csak kiegészítésnek valók.)

## G1. Robottípusok kiegészítése (16. tétel)

- **R1.** **Delta robot:** párhuzamos felépítés; három kar mozgatja közösen a kis mozgólapot (3 eltolás, sokszor + 1 forgatás), a motorok az álló kereten vannak. Kevés a mozgó tömeg, ezért nagyon gyors; munkatere kicsi, teherbírása kicsi.
- **R2.** **Párhuzamos és soros összevetése:** a párhuzamos merevebb és gyorsabb lehet, a hibák nem adódnak össze úgy, mint a soros láncban; a soros munkatere nagyobb, mozgása sokoldalúbb.
- **R3.** **Munkatér (work envelope):** azoknak a pontoknak a halmaza, amelyeket a robot TCP-je el tud érni. Alakja a felépítésből adódik: Descartes: téglatest; henger: hengergyűrű; gömb: gömbhéj része; SCARA: vese alakú alap, függőleges magassággal; antropomorf: gömbszerű, a talp közelében üreggel; Delta: lapos, kupolaszerű.
- **R4.** **Descartes előnye, hátránya:** merev, pontos, nagyra építhető (portál); nagy a helyigénye a munkateréhez képest, nem nyúl be akadály mögé, és a szerszámot nem dönti meg.
- **R5.** **SCARA előnye, hátránya:** vízszintesen gyors, függőlegesen merev, ezért függőleges beillesztésre jó; a szerszám tengelye mindig függőleges, nem dönthető.
- **R6.** **Antropomorf előnye, hátránya:** hat tengellyel a munkatér nagy részében (a szélén már csak korlátozottan) sokféle irányból oda tudja vinni a szerszámot, akadály mögé is benyúl; drágább, irányítása bonyolultabb, merevsége és pontossága a karhelyzettől függ, szinguláris helyzetei vannak.
- **R7.** **Tipikus alkalmazás típusonként:**

| Típus | Jellemző feladat |
|---|---|
| Descartes, portál | anyagmozgatás nagy területen, szerszámgép-kiszolgálás, palettázás, 3D nyomtatás, adagolás |
| hengerkoordinátás | egyszerű átrakás, gépkiszolgálás; ma ritka |
| gömbkoordinátás | korai öntödei kiszolgálás, ponthegesztés; ma ritka |
| SCARA | elektronikai szerelés, csavarozás, kis alkatrészek gyors átrakása |
| Delta | élelmiszer, gyógyszer gyors válogatása, csomagolása futószalagról |
| antropomorf (6 tengely) | ív- és ponthegesztés, festés, összetett szerelés, gépkiszolgálás |
| 4 tengelyes palettázó | zsákok, dobozok rakodása |

- **R8.** **Műszaki adatok, amelyeket választáskor nézni kell:** teherbírás (a megfogóval együtt!), kinyúlás (a kar hatótávolsága, reach), szabadsági fok, ismétlési pontosság, sebesség és ciklusidő, munkatér.
- **R9.** **Ismétlési pontosság (repeatability):** mennyire ugyanoda tér vissza a robot egy betanított pontra. **Abszolút pontosság (accuracy):** mennyire oda megy, ahová koordinátával küldjük. Az első jellemzően jobb a másodiknál; betanított programnál az első, offline programnál a második is számít.
- **R10.** **További szempontok:** környezet (por, víz, hőmérséklet, tisztatér, robbanásveszély), rögzítés (padló, fal, mennyezet), biztonság (kerítés vagy kollaboratív üzem), szerviz, a kezelők képzettsége.
- **R11.** **A választás menete:** feladat elemzése (tárgy tömege, mérete, útja, ciklusidő, pontosság) → szükséges DoF → típus → munkatér és kinyúlás ellenőrzése → teherbírás a megfogóval és tartalékkal → ciklusidő, pontosság → környezet, biztonság → költség. A legegyszerűbb megfelelő robotot válasszuk.

## G2. Kiegészítés a csuklóhoz és a hajtáshoz (17. tétel)

- **R12.** **Energiamérleg csillapítással:** az összenergia változása dE/dt = −b·ẋ², (állandó célnál, külső erő nélkül), tehát a csillapító minden mozgásnál fogyasztja az energiát, hővé alakítja. (Szabályozott motornál a motor fékez.)
- **R13.** **Gravitáció:** a kar súlya tartós terhelés, ezért PD-vel lehajlás marad. Kiküszöbölhető I taggal vagy **gravitáció-kompenzációval** (a vezérlő a modellből számolt tartónyomatékot előre hozzáadja).
- **R14.** **Súrlódás kiküszöbölésének más módjai:** súrlódás-kompenzáció (a mozgás irányába előre hozzáadott erő), jobb csapágyazás, kenés, kisebb súrlódású hajtómű.
- **R15.** **Holtidő a H-hídban:** az azonos oldali felső és alsó kapcsoló közti váltáskor rövid ideig mindkettő nyitott, hogy ne legyen rövidzár.
- **R16.** **Szabadonfutó dióda:** a kapcsolókkal párhuzamos dióda vezeti tovább a tekercs áramát kikapcsoláskor, különben nagy feszültségcsúcs keletkezne.
- **R67.** **A hangolás összegzése:** P (rugó): gyorsít, de túllendít; D (csillapító): fékez, nyugtat; I: megszünteti a maradó hibát, de lengésre hajlamosít. Előbb P és D (a kritikus csillapítás közelébe), utána kevés I.
- **R68.** **Anti-windup:** az I tag összegét korlátozzák, hogy tartós hibánál (pl. megakadt kar) ne töltődjön túl.
- **R69.** **PWM a H-hídban:** az átló egyik (felső) kapcsolója jár gyorsan ki-be, a másik zárva marad. A kikapcsolt szakaszban a tekercs árama az alsó kapcsolón és a másik oldal alsó diódáján köröz, a motor kapcsain kb. 0 V van, így az átlagfeszültség a tápfeszültség d/T-szerese. (Ha mindkét átlós kapcsoló nyitna, az áram a diódákon a tápba folyna vissza, és ez az összefüggés nem állna.)
- **R70.** **Egyetlen zárt kapcsoló** a szabadonfutó diódákkal együtt a forgásiránytól függően fékezhet; biztos szabad kifutás csak négy nyitott kapcsolónál van.
- **R71.** **Hajtómű:** a fordulatszámot csökkenti, a nyomatékot (veszteség nélkül ugyanannyiszorosára) növeli.
- **R17.** **Forgásirány és sebesség együtt:** az irányt a H-híd átlója, a sebességet a PWM kitöltési tényezője adja.

## G3. Robotprogramozás módszerei (18. tétel)

- **R18.** **Online (betanításos) programozás:** magán a roboton történik, a termelés közben áll. **Offline:** számítógépen, a robot nélkül.
- **R19.** **Teach-in (betanító pultos):** a kezelő a kézi egységgel (teach pendant) a pontokhoz viszi a robotot, elmenti őket, majd mozgásutasításokat rendel hozzájuk. Előny: egyszerű, a valódi helyzetet használja. Hátrány: áll a gyártás, összetett pályánál lassú.
- **R20.** **Playback, kézi vezetés (lead-through):** a robotot vagy a szerszámot kézzel végigvezetjük a pályán, a vezérlő rögzíti. Festésnél, illetve kollaboratív robotnál gyakori.
- **R21.** **Szöveges programozás:** a gyártó nyelvén írt program (változók, elágazás, ciklus, ki- és bemenetek kezelése); a pontokat gyakran betanítással adják meg.
- **R22.** **Offline, szimulációs programozás:** a cella 3D modelljében készül és próbálható ki a program. Előny: nem áll a gyártás, ütközés és ciklusidő előre vizsgálható, összetett pálya CAD-modellből. Hátrány: pontos modell kell, a helyszínen **kalibrálni**, a pontokat igazítani kell.
- **R23.** **Vegyes (hibrid) módszer:** a program szerkezete offline készül, a pontokat a valódi roboton pontosítják. A gyakorlatban ez gyakori.
- **R24.** **Üzemmódok:** kézi, csökkentett sebességű (a TCP legfeljebb 250 mm/s, engedélyező gomb nyomva tartásával) a betanításhoz; automata üzem, amelyben a program magától fut, zárt védőtérrel, kollaboratív alkalmazásnál a kockázatértékelés szerinti más védelemmel.

## G4. Koordináta-rendszerek (18. tétel)

- **R25.** **Csuklókoordináták:** a csuklók szögei vagy elmozdulásai; egyenként mozgatja a tengelyeket. **Derékszögű (Descartes) koordináták:** a TCP helye X, Y, Z és orientációja három szöggel, valamely keretben.
- **R26.** **Világ-koordinátarendszer:** a cella közös, rögzített kerete; több robotnál ez a közös alap. Egy robotnál gyakran egybeesik a báziséval.
- **R27.** **Bázis-koordinátarendszer:** a robot talpához rögzített. Ebben számol a robot; ha a robotot áthelyezik, minden benne megadott pont elmozdul a környezethez képest. (Elnevezés gyártónként eltér: van, ahol a „bázis” a munkadarab kerete.)
- **R28.** **Szerszám-koordinátarendszer:** origója a **TCP**, a szerszámhoz rögzített, vele együtt mozog. A Z tengely szokásosan a szerszám munkairányába mutat, ezért a megközelítés és a visszahúzás egyszerű Z irányú mozgás, és a TCP körül lehet átorientálni.
- **R29.** **Felhasználói (munkadarab-) koordinátarendszer:** az asztalhoz, készülékhez, palettához rögzített, a felhasználó adja meg. Ha az asztal elmozdul, elég ezt az egy keretet újramérni, a pontokat nem kell újratanítani. Több azonos munkahelynél ugyanaz a program másik kerettel fut.
- **R30.** **Szokásos megadása három ponttal:** origó; egy pont az X tengely pozitív felén; egy pont az XY síkban, a pozitív Y oldalon. A Z tengely iránya a jobbkéz-szabályból adódik. (A pontok szerepe gyártónként eltérhet.)

## G5. TCP és terhelési adatok (18. tétel)

- **R31.** **Mi a TCP-beállítás?** A szerszám munkapontjának helye és iránya a végperemhez képest: X, Y, Z és három szög.
- **R32.** **Miért fontos?** A lineáris és a körmozgás pályája és programozott sebessége a TCP-re vonatkozik. Rossz TCP-vel a szerszám valódi csúcsa átorientáláskor elvándorol a pontról, és nem a kívánt pályán, nem a kívánt sebességgel halad. Példa: 200 mm hosszú szerszámnál 1° iránybeli hiba kb. 3,5 mm eltérést ad a csúcson.
- **R33.** **Bemérése több ponttal (gyakran négypontos módszer):** a szerszámcsúcsot egy rögzített hegyhez visszük több, jól eltérő orientációval; a vezérlő ezekből kiszámolja a TCP **helyét** (a szükséges pontszám gyártófüggő). A szerszám **irányát** külön kell megadni: számmal vagy a szerszám tengelyei mentén felvett további pontokkal. Alternatíva: megadás a szerszám rajzából.
- **R34.** **Szerszámcsere, kopás:** a TCP-t újra be kell mérni vagy másik szerszámadatot kell kiválasztani; a pontok ekkor maradhatnak.
- **R72.** **Mikor látszik a rossz TCP?** Az ugyanazzal a rossz TCP-vel betanított és visszajátszott pontot a robot pontosan eléri, mert a végperem ugyanoda tér vissza (T_perem = T_pont · T_TCP⁻¹). A hiba látszik: a pontok között lineáris és körmozgásnál, ha a szerszám átfordul (út és sebesség is eltér); számmal vagy offline megadott pontnál; ha a rossz TCP-vel betanított pontok után a TCP-t kijavítják vagy szerszámot cserélnek.
- **R35.** **Terhelési adatok:** tömeg, súlypont helye, tehetetlenségi nyomaték; a szerszámé és a megfogott munkadarabé (gyártótól függően külön vagy összevontan megadva). Megfogáskor és elengedéskor át kell váltani. **Megadás:** katalógusból vagy a CAD-modellből, méréssel, vagy sok vezérlőnél automatikus terhelésazonosító mozgással.
- **R36.** **Miért fontos?** A vezérlő ezekből számolja a szükséges nyomatékot (súly, gyorsítás). Hibás adatnál: pontatlan pálya, lengés, túlterhelés és gyorsabb kopás, hibás vagy elmaradó ütközésérzékelés; kézi vezetésnél a kar elmászhat. A súlypont távolsága is számít: 5 kg tömeg súlya a csuklótengelytől vízszintesen mérve 0,15 m-re kb. 7,4 N·m, 0,30 m-re kb. 14,7 N·m nyomatékot ad.

## G6. Mozgástípusok (19. tétel)

- **R37.** **Interpoláció:** a vezérlő a megadott pontok között kiszámolja a közbülső helyzeteket.
- **R38.** **Csuklómozgás (PTP, Joint, MoveJ):** a csuklók egyszerre indulnak és egyszerre érkeznek (szinkron PTP), a leglassabbhoz igazodva. A célpont pontos, de a TCP **pályája nem egyenes, és ránézésre nem magától értetődő**. Leggyorsabb két pont között, szingularitás nem okoz gondot.
- **R39.** **Lineáris mozgás (LIN, MoveL):** a TCP egyenes mentén halad, előírt pályasebességgel; az orientáció folyamatosan megy át az egyikből a másikba. A vezérlő közben sűrűn **inverz kinematikát** számol. Lassabb lehet, és a pálya szingularitáson vagy csuklóhatáron megakadhat.
- **R40.** **Körmozgás (CIRC, MoveC):** a TCP körív mentén halad. Három pont határozza meg: a **kezdőpont** (ahol a robot áll), egy **segédpont** az íven és a **végpont**. A három pont nem eshet egy egyenesre. Teljes kör jellemzően két ívből.
- **R41.** **Direkt kinematika:** csuklószögekből TCP-helyzet, soros karnál egyértelmű. **Inverz kinematika:** TCP-helyzetből csuklószögek; több megoldás is lehet (pl. könyök fent vagy lent), vagy egy sem.
- **R42.** **Szingularitás:** olyan karhelyzet, ahol a robot elveszít egy mozgásirányt; a közelében egyes csuklóknak elvileg végtelen gyorsan kellene fordulniuk, ha a TCP sebességét tartani akarjuk. Hattengelyes karnál: a 4. és a 6. tengely egy egyenesbe esik; a kar teljesen kinyúlik; a kézcsukló középpontja az 1. tengely fölé kerül. Elkerülés: más orientáció vagy pont, csuklómozgás.
- **R43.** **Összevetés:**

| | Csukló | Lineáris | Kör |
|---|---|---|---|
| TCP pályája | nem előírt, általában görbe | egyenes | körív |
| Interpoláció | a csuklók terében | a derékszögű térben | a derékszögű térben |
| Sebesség megadása | jellemzően a legnagyobb csuklósebesség %-a (gyártófüggő) | TCP pályasebesség, mm/s | TCP pályasebesség, mm/s |
| Pontok | cél | cél | segédpont és cél |
| Szingularitás | nem gond | gond lehet | gond lehet |

## G7. A mozgásutasítás paraméterei (19. tétel)

- **R44.** **Paraméterek:** mozgástípus, célpont (és segédpont), sebesség, gyorsulás, pontosság vagy átsimítás (zóna), szerszám (TCP), felhasználói koordinátarendszer.
- **R45.** **Sebesség:** csuklómozgásnál jellemzően a legnagyobb csuklósebesség százaléka (gyártónként eltérhet); lineáris és körmozgásnál a TCP pályasebessége, pl. mm/s-ban.
- **R46.** **Gyorsulás és sebességprofil:** a mozgás gyorsít, állandó sebességgel halad, majd lassít (trapéz alakú profil). Rövid úton a csúcssebességet el sem éri (háromszög). Példa: 500 mm út, 250 mm/s, 500 mm/s² → gyorsítás 0,5 s (62,5 mm), állandó 1,5 s, lassítás 0,5 s, összesen 2,5 s.
- **R47.** **Megállás a pontban (fine, exact stop):** a robot pontosan eléri a pontot és megáll. Megfogáskor, elengedéskor kell.
- **R48.** **Átsimítás (blending, zóna):** a robot a pont megadott környezetébe érve megállás nélkül továbbfordul a következő pont felé; a pontot nem érinti pontosan. Mértékét gyártótól függően sugárral (mm) vagy 0–100 közötti értékkel (CNT) adják meg. Rövidebb ciklusidő, egyenletesebb mozgás. Köztes, akadálykerülő pontoknál jó.
- **R49.** **Orientáció, konfiguráció:** a célpontnál a szerszám iránya és a kar állása (pl. könyök fent) is megadandó, különben a robot váratlanul átfordulhat.
- **R50.** **Alkalmazás:** csukló: gyors átállás szabad térben, a kiinduló helyzet felvétele. Lineáris: megközelítés, visszahúzás, beillesztés, hegesztés, ragasztás, vágás egyenes mentén. Kör: köríves varrat, tömítőanyag felhordása, kerek él sorjázása.
- **R78.** **A körmozgás neve gyártónként eltér:** általánosan CIRC; több rendszerben (pl. RoboDK) MoveC. Universal Robots karnál a programnyelvben movec, a betanító pulton a MoveP utasítás része (a gyártó dokumentációja szerint). A csukló- és a lineáris mozgás ott MoveJ és MoveL.
- **R79.** **Pontosítás a szingularitáshoz (R42):** a három tipikus hely gömbcsuklós karra igaz (a 4., 5. és 6. tengely egy pontban metszi egymást). Universal Robots karnál a csukló eltolt, nincs közös pont: a kézcsukló-szingularitásnál a 4. és a 6. tengely párhuzamos, nem esik egybe. A szükséges csuklósebesség a szingularitás közelében nagy, magában a helyzetben elvileg végtelen.
- **R73.** **Pontosítás a csuklómozgáshoz (R38):** a pálya *általában* nem egyenes. *Két pont között, adott csuklósebesség- és gyorsuláshatárok mellett* a leggyorsabb. A TCP tényleges útjának kell szabadnak lennie, és a kar sem ütközhet; az egyenes szabad volta se nem szükséges, se nem elég.
- **R74.** **Szóhasználat:** csuklóhatár = szöghatár; csuklósebesség- és gyorsuláshatár = külön fogalom; karállás (konfiguráció) = melyik inverz megoldás (könyök fent/lent); szinguláris *karhelyzet*. Szingularitás közelében a robot gyártótól függően lelassul vagy hibával megáll.

## G8. Pick-and-place (20. tétel)

- **R51.** **Feladat:** a robot egy tárgyat felvesz (pick), átvisz, és letesz (place) egy másik helyre.
- **R52.** **Előkészítés:** a feladat elemzése (tömeg, alak, ciklusidő), megfogó kiválasztása, TCP és terhelési adatok beállítása, felhasználói koordinátarendszer a felvételi és a lerakási helyhez.
- **R53.** **Pontok:** alaphelyzet (home); **megközelítési pont** a felvételi hely fölött; **felvételi pont**; ugyanígy a lerakásnál. Megadásuk: betanítással, számítással vagy kamerával. A megközelítési pont a felvételi pontból eltolással (offset) számolható: a felfelé mutató Z tengelyű **felhasználói** keretben pl. +100 mm, a **szerszám** keretében ugyanez −100 mm, mert ott a Z a tárgy felé mutat. A keret eltévesztése ütközést okoz.
- **R54.** **A program menete:** 1. alaphelyzet, megfogó nyitva; 2. csuklómozgás a felvétel fölé; 3. lineárisan, lassan le; 4. pontos megállás, megfogó zár; 5. várakozás, a megfogás ellenőrzése, terhelési adat: megfogó + tárgy; 6. lineárisan fel; 7. csuklómozgás a lerakás fölé; 8. lineárisan, lassan le; 9. pontos megállás, megfogó nyit; 10. várakozás, az elengedés ellenőrzése, terhelési adat: üres megfogó; 11. lineárisan fel; 12. vissza vagy ismétlés.
- **R55.** **Miért lineáris a megközelítés és az eltávolodás?** A pálya kiszámítható: a megfogó nem sodorja el a tárgyat, nem ütközik az asztalba vagy a szomszédos darabba, és a tárgy egyenesen emelhető ki a fészekből.
- **R56.** **Miért csuklómozgás a két hely között?** Szabad térben a pálya alakja mellékes, ez a leggyorsabb. A köztes pontokon átsimítás, a felvételi és lerakási ponton pontos megállás kell.
- **R57.** **Sebesség:** teher nélkül és szabad térben gyors, a tárgy közelében lassú.
- **R59.** **Megfogótípusok:** mechanikus (két- vagy hárompofás, pneumatikus vagy elektromos), vákuumos (sima, zárt felületű tárgyhoz), mágneses (ferromágneses, pl. szénacél tárgyhoz), lágy (kényes tárgyhoz).
- **R60.** **Megfogó vezérlése:** digitális kimenet kapcsolja (szelep, motor). A zárás időt vesz igénybe, ezért várni kell: fix idővel, vagy jobb, ha **érzékelő** (véghelyzet, vákuumszint, megfogott tárgy) jelzi vissza digitális bemeneten.
- **R61.** **Megfogóerő:** elég nagy a súly és a gyorsítás ellen, de ne sértse a tárgyat. Kétpofás megfogónál, ha a tárgyat csak a súrlódás tartja, a pofák függőlegesek, és a robot a gyorsulással **felfelé** indul: pofánként F ≥ m·(g + a)·S/(2·μ). A 2 azért kell, mert két felületen ébred súrlódás; μ a súrlódási tényező, S a biztonsági tényező. Példa: m = 1 kg, a = 5 m/s², μ = 0,3, S = 2 → kb. 49 N.
- **R62.** **Terhelésváltás:** megfogás után a munkadarabbal növelt terhelési adatot, elengedés után az üres megfogóét kell kiválasztani.
- **R63.** **Hibakezelés:** ha az érzékelő nem jelez tárgyat, ne menjen tovább: ismételjen, vagy álljon meg hibajelzéssel. Időkorlát kell a várakozásra. Indulás előtt a bemenet jelezze, hogy van tárgy, és szabad a lerakóhely.
- **R64.** **Biztonság – cella:** kerítés, ajtókapcsoló, fényfüggöny vagy lézerszkenner, vészleállító. Kollaboratív robotnál erő- és sebességkorlát, ütközésérzékelés; ott a megfogó és a tárgy is legyen veszélytelen.
- **R65.** **Biztonság – program:** próba kézi üzemben, csökkentett sebességgel, léptetve; először tárgy nélkül. Ütközésmentes köztes pontok, munkatér-korlátozás, biztonságos alaphelyzet.
- **R66.** **Biztonság – megfogó:** energiakimaradáskor se ejtse el a tárgyat: önzáró vagy rugóval záró megfogó, visszacsapó szelep, vákuumtartály.
- **R75.** **Mit bizonyít az érzékelő (R60)?** Véghelyzet: csak a pofák helyzetét; ha egészen összezártak, nincs köztük tárgy. Tárgyjel: a pofák tárgyra zártak, de a szorítás elégségét nem jelzi. Vákuumszint: közvetve utal a tárgyra.
- **R76.** **Bekötés (R60, R66):** hogy a kimenet melyik értéke zár, a bekötéstől függ. Biztonságos, rugóval záró megfogónál a kimenet 1 értéke nyit; 0-nál, a jel kiesésekor is, a rugó szorít. A visszacsapó szelep és a vákuumtartály csak korlátozott ideig tart. Felemelt tárgy alatt egyik megoldásnál sem tartózkodhat senki.
- **R77.** **Tárgy nélküli próba (R65):** az induló „van tárgy?” és a megfogás utáni tárgyjel hiányzik, ezért ezeket kézi üzemben szimulálni kell; a szimulációt a tárggyal végzett próba előtt ki kell kapcsolni.

## G9. Gyakorlati feladatok Universal Robots karral (20. tétel, elsődleges forrás)

A tárgy három hivatalos gyakorlati feladatlapjának (négy lap) kivonata. **A 20. tételnél ez az elsődleges**; a G8 csak kiegészíti. `➕` = számítás vagy következtetés, nem a lapról.

### Közös fogalmak
- **U1.** **Póz (Pose):** a TCP helye és iránya hat számmal: [x, y, z, rx, ry, rz], mm és rad. ➕ Az rx, ry, rz **forgásvektor**: iránya a forgástengely, hossza a szög radiánban; nem három egymás utáni forgatás. [3,142; 0; 0] = 180° az X tengely körül, [0; 3,142; 0] = 180° az Y körül: mindkettőnél a szerszám Z tengelye lefelé néz.
- **U2.** **Active Feature: Base** = a pontok a bázis keretében értendők. A Base Z+ felfelé mutat (➕ asztalra állított karnál), a szerszám Z tengelye ilyenkor lefelé: a „fel 100 mm” Base-ben Z+100, a szerszám keretében Z−100.
- **U3.** **MoveJ** = csuklóinterpoláció, ahol nincs ütközésveszély. **MoveL** = lineáris interpoláció, a megközelítési pont és a megfogás/elengedés pontja között.
- **U4.** **Waypoint** = útvonalpont. **Blend r** = átsimítási sugár. **Set Payload** = terhelésváltás. **CoG** = súlypont (a perem közepétől). **Gripper** = megfogó. **Home Pose** = alaphelyzet, **Approach** = megközelítési pont, **Exit** = eltávolodási pont.

### 1. feladat: Pick & Place
- **U5.** **Cél:** egy tárgy felvétele meghatározott helyről, lerakása a célhelyre, adott interpolációval, terhelésfrissítéssel és megfogóvezérléssel; a ciklus **ötször** ismétlődik; minden ciklus idejét mérni kell, és a javasolt sebességhatárok túllépése nélkül **6,7 s alá** kell vinni.
- **U6.** **Adatok:** TCP [0, 0, 100, 0, 0, 0]. Üres megfogó: 0,5 kg, CoG [0, 0, 50] mm. Megfogó tárggyal: 1,5 kg, CoG [0, 0, 100] mm. ➕ A tárgy tehát 1,0 kg, és a súlypontja 125 mm-re van a peremtől: (0,5 · 50 + 1,0 · 125) / 1,5 = 100.
- **U7.** **Pontok (Base, mm, rad; mindegyik iránya [3,142; 0; 0]):**

| Pont | x | y | z |
|---|---|---|---|
| Home | 420 | −190 | 278 |
| Appr Pick | 420 | −400 | 178 |
| Pick | 420 | −400 | 78 |
| Appr Place | 420 | 200 | 178 |
| Place | 420 | 200 | 78 |

  ➕ Mindkét megközelítési pont pontosan 100 mm-rel a megfogási pont fölött van, x, y és az irány közös. A két hely 600 mm-re van egymástól az y tengely mentén.
- **U8.** **Megfogó I/O (példa a lapon):** DO0 = alacsony: zárt, DO1 = magas: nyitott. A bekötéstől függ, nem általános szabály. **Várakozás:** 0,5 s megfogás és elengedés után.
- **U9.** **Javasolt beállítások:** vJ = 60°/s, aJ = 80°/s²; vL = 250 mm/s, aL = 1200 mm/s²; átsimítás r = 10 mm, **csak a megközelítési pontoknál**.
- **U10.** **Szekvencia:** 1. a megfogó nyitva van-e; 2. terhelés beállítása (üres); 3. Home, csukló; 4. Pick Approach, csukló; 5. Pick, lineáris; 6. megfogó zár; 7. várakozás, amíg bezár; 8. terhelés frissítése (tárggyal); 9. vissza a Pick Approach-ba, lineáris; 10. Place Approach, csukló; 11. Place, lineáris; 12. megfogó nyit; 13. várakozás, amíg kinyílik; 14. terhelés frissítése (üres); 15. vissza a Place Approach-ba, lineáris; 16. a ciklus ismétlése.
- **U11.** ➕ **Ciklusidő becslése** (trapéz sebességprofil, megállással minden pontban): egy 100 mm-es lineáris szakasz 100/250 + 250/1200 ≈ 0,61 s, négy szakasz ≈ 2,4 s. A két várakozás 1,0 s. A két hely közti csuklómozgásnál, ha a bázis csukló fordul a legtöbbet, kb. 69°-ot (a kar oldalirányú eltolása nélkül számolva): 69/60 + 60/80 ≈ 1,9 s, oda-vissza ≈ 3,8 s. Összesen ≈ 7,2 s (a Home pont érintése nélkül; megállással a Home-ban ≈ 7,9 s; a kar oldalirányú eltolása a karállástól függően kb. ±0,15 s eltérést ad), tehát 6,7 s fölött: hangolni kell. A csuklómozgás a legnagyobb tétel.
- **U12.** ➕ **Mivel rövidíthető a sebességhatár átlépése nélkül?** Átsimítás a megközelítési pontokon (nem kell megállni), nagyobb gyorsulás (ha a megfogó és a tárgy bírja). A várakozás és a terhelésváltás nem hagyható el; a Pick és Place pontnál nincs átsimítás.

### 2. feladat: érintésérzékelés és relatív koordináták
- **U13.** **Cél:** egy alkatrész felvétele és ismételt lerakása érintkezésérzékeléssel. HomePose (Base): x = 210, y = −600, z = −300 mm; [0; 3,142; 0] rad. ➕ A negatív z azt jelenti, hogy a pont a bázis origója alatt van.
- **U14.** **Szekvencia:** 1. MoveJ a HomePose-ba; 2. lineárisan Base Z− irányba **érintkezésig**; 3. **5 mm** az érintkezési ponttól Z+; 4. megfogó nyit; 5. **15 mm** relatív Z−; 6. megfogó zár; 7. payload módosítása; 8. 0,5 s várakozás; 9. **60 mm** relatív Z+; 10. **200 mm** relatív X−; 11. lineárisan Z− érintkezésig; 12. **2 mm** az érintkezési ponttól Z+; 13. megfogó nyit; 14. payload módosítása; 15. 0,5 s várakozás; 16. **60 mm** relatív Z+; 17. a ciklus ismétlése mindaddig, amíg az aktuális pozíció HomePose-tól mért távolsága el nem éri a **95 mm-t Base Z− irányban**.
- **U15.** ➕ **Miért így?** A tárgy teteje zárt pofákkal tapintható ki (a lap nem ír külön zárást az új kör elejére, pedig a 13. lépés után a megfogó nyitva marad); 5 mm-t fel, hogy a pofák nyitáskor ne súrlódjanak a tárgyon; 15 mm-t le, így a pofák az érintkezési magasság alatt **10 mm-rel** fognak. Lerakáskor a **vitt tárgy** ér hozzá az asztalhoz vagy az előző darabhoz; 2 mm-rel visszaemelve oldódik a nyomás, elengedéskor a tárgy legfeljebb ennyit esik.
- **U16.** ➕ **Miért jó az érintés?** Nem kell előre pontosan tudni a tárgy vagy a rakat magasságát. **Relatív mozgás:** az aktuális helyhez képest mér, nem rögzített pontba visz; ha a kiindulás eltolódik, minden utána következő relatív lépés vele tolódik. **Abszolút pont:** mindig ugyanaz a hely a keretben.
- **U17.** ➕ **Az érintés feltétele:** lassú közelítés és helyes terhelési adat, mert a robot az erőhatás változásából következtet az érintkezésre; rossz payloadnál hamis vagy késői érzékelés lehet. Kell egy legnagyobb út is, ha nem ér hozzá semmihez.
- **U18.** A lap nem írja, de a laborgyakorlat szerint **minden új ciklus előtt a robot visszatér a HomePose-ba**. ➕ Így a felvétel mindig ugyanott, a lerakás mindig ugyanabban az x, y helyzetben (HomePose-tól X− 200 mm) történik, csak az érintkezés magassága változik: a felvételi rakat fogy, a lerakási nő. A kilépési feltétel **helyzethez** kötött, nem darabszámhoz: amikor a TCP Z− irányban 95 mm-re van a HomePose alatt, a rakat elfogyott.

### 3. feladat: palettázás
- **U19.** **HomePose (Base):** [−200, −400, 400; 0; 3,142; 0]. **Pick Approach:** [375, −243, 400; 2,084; −2,329; −0,030], „csak a Base csukló változik, −10°-ra”. **Pick:** ugyanez z = 200-zal. Utána vissza a Pick Approach-ba, és indul a palettázás.
- **U20.** ➕ Ellenőrzés: csak a bázis csukló fordul, ezért a magasság (400 mm) és a tengelytől mért sugár (≈ 447 mm) változatlan; a két pont között a bázis kb. 84°-ot fordul, és a szerszám iránya is ennyit fordul a függőleges körül, továbbra is lefelé nézve. A −10° a csukló szöge, a TCP iránya felülnézetben ≈ −33°; a különbség a kar oldalirányú eltolásából adódik (UR10e: 174 mm → arcsin(174/447) ≈ 23°, pontosan ennyi).
- **U21.** **Minta:** Object Height = 100 mm; Grid Pattern: Rows = 4, Columns = 3. **Sarkok (z = 100, irány [0; 3,142; 0]):** 1: (−200, −400); 2: (−200, −800); 3: (100, −800); 4: (100, −400). **Minden darabnál (At Each Item):** Approach és Exit z = 250 mm, x, y = −200, −400 (az 1. sarok fölött megadva).
- **U22.** ➕ 4 · 3 = **12 hely** egy rétegben. A téglalap oldalai 300 mm (x) és 400 mm (y). **Osztásköz = oldalhossz / (darabszám − 1).** A laborgyakorlat szerint a **300 mm-es (x) oldalon 4**, a 400 mm-es (y) oldalon 3 darab van: az osztásköz 100, illetve 200 mm. Az Approach/Exit 150 mm-rel a hely fölött van.
- **U23.** ➕ Elég a négy sarkot és egy darabnál a megközelítést megadni: a többi helyet a vezérlő számolja, a megközelítést és az eltávolodást helyről helyre eltolja. Új rétegnél a z a tárgy magasságával (100 mm) nő.
- **U24.** ➕ **Hibás payload következménye Universal Robots karnál:** pontatlan, nyugtalan mozgás és **védelmi leállás** (protective stop). Tömeget és súlypontot minden felvételkor és lerakáskor frissíteni kell. (A gyártó dokumentációja megerősíti.)

## G10. Saját szimulációs projekt RoboDK-ban (18. és 19. tétel, példa)

Egy színválogató pick-and-place projekt (RoboDK állomásfájl) adatai, közvetlenül a fájlból kiolvasva, a futásról készült videóval ellenőrizve. `➕` = számítás. Egy független bíráló a nyers fájlból újra kiolvasta, és mindent azonosnak talált. Példaként használható; nem hivatalos tananyag.

- **V1.** **Cella:** Delta Electronics DC06 hattengelyes kar állványon, egykorongos vákuumos megfogó (Robotiq EPick), két asztal, tálca 3 × 3 hellyel, fedél, hat darab 100 mm-es kocka: két-két sárga (Y), piros (R), zöld (G); A = alsó, B = felső. (Nem Universal Robots kar.)
- **V2.** **Módszer:** offline, szimulációs programozás: a cella 3D modelljében készült, valódi robot nélkül.
- **V3.** **Keretek (mm):** World = a cella közös kerete. Base a World-ben: (0; −900; 914,4), Z körül 90°-kal elfordítva. **Part** (felhasználói keret) a World-ben: (0; −331,51; 800), elfordítás nélkül. ➕ Part a Base-ben: (568,49; 0; −114,4), −90°; a programok ugyanezt az értéket tárolják. ➕ A Part origója 800 mm-en, az asztal névleges magasságában van.
- **V4.** **TCP:** (0; 0; 130) mm a peremtől, elfordítás nélkül. Minden alprogram elején: Set Ref: Part, Set Tool: a megfogó.
- **V5.** **Pontok a Part keretben (x; y; z):** Pick: YA (150; −150), GA (0; −150), RB (−150; −150), RA (150; 0), YB (0; 0), GB (−150; 0), mind z = 110. Megközelítés: ugyanaz az x, y, z = 300. Lerakás: G (150; 150), R (0; 150), Y (−150; 150); A: z = 110, B: z = 210. Megközelítés a lerakáshoz: App_G, App_R, App_Y, z = 320, az A és a B darabhoz közös. ➕ A B darab egy kockamagassággal (100 mm) kerül följebb. A szerszám Z tengelye mindenhol lefelé néz.
- **V6.** **Fedél:** Pick_LID (0; 0; 150), App_LID (0; 0; 300), lerakás (0; −1200; 125), fölötte (0; −1200; 300). ➕ A Base-ben ez (568; 0) és (−632; 0): a robot két ellentétes oldala.
- **V7.** **Főprogram:** ReplaceObject (tárgyak visszaállítása), LID_PICK, LID_PLACE, majd Pick és Place párban: YA, RA, GA, YB, GB, RB. ➕ Előbb a három alsó, utána a három felső darab. Van HOME alprogram is (MoveJ a Half_App_Place_LID pontba, Part: (−600; −600; 300)), de a főprogram nem hívja meg.
- **V8.** **Pick alprogram:** Set Ref, Set Tool, MoveJ a megközelítési pontba, MoveL a Pick pontba, Attach (rögzítés a megfogóhoz), 500 ms szünet, MoveL vissza. **Place:** ugyanez Detach-csel. Kivétel: a LID_PICK végén MoveJ van vissza a megközelítési pontba.
- **V9.** **Mért adatok (a program írja ki):** teljes út 17 091,5 mm, idő 46,8 s. LID_PLACE 3254,0 mm; 4,1 s. Pick_RA 728,8 mm; 3,1 s. Place_YA 879,3 mm; 3,5 s.
- **V10.** ➕ **Csuklómozgás útja és az egyenes:** alprogramút − a két lineáris szakasz = a MoveJ útja.

| MoveJ | Megtett út | Egyenes távolság | Eltérés |
|---|---|---|---|
| Pick_GB | 153,4 mm | 151,3 mm | +1 % |
| Pick_RA | 348,8 mm | 336,0 mm | +4 % |
| Place_YA | 459,3 mm | 424,7 mm | +8 % |
| LID_PLACE | 2904,0 mm | 1200,0 mm | 2,4-szeres |

- **V11.** ➕ A fedélnél az egyenes út a robot saját tengelyén haladna át (a két pont a Base két ellentétes oldalán, y = 0), ezért MoveL ide nem való. **A MoveJ a robot fölött visz át, nem oldalt kerül:** a tárolt csuklószögek App_LID [0; 24,13; 76,25; 0; 79,62; −90] és Full_App_Place_LID [0; −34,22; −61,67; 0; −84,11; 90], tehát az 1. csukló végig 0°; a videón is ez látszik. Az út oldalnézetben (x a tengelytől, z a Base-től, mm; egyenletes csuklólépésekben, a tárolt szögekből, illesztett karmodellel számolva): (568; 186) (675; 389) (678; 654) (550; 921) (303; 1118) (−17; 1193) (−338; 1123) (−590; 928) (−725; 662) (−730; 394) (−632; 186). A modell útja 2904,1 mm, a kiírt 2904,0 mm. Legnagyobb magasság kb. 1193 mm, vagyis kb. 1 m-rel a két pont fölött.
- **V13.** **Laborgyakorlat:** a valódi (Universal Robots) roboton a TCP-t **számokkal megadva** állították be, nem többpontos beméréssel. A többpontos módszer (R33) ettől még vizsgaanyag. MoveC használata bizonytalan, ezért a körmozgás csak az elmélet (R40) alapján szerepel.
- **V12.** **Nincs a projektben:** MoveC, terhelési adat, külön sebesség-, gyorsulás- vagy átsimítás-utasítás, valódi megfogó-kimenet (az Attach/Detach csak szimuláció), érzékelő. Ezekről a projekt alapján **semmit nem állítunk**.

---

# Hibák és pontatlanságok a jegyzetben

| # | Hely | Mi a gond | Mit használjunk |
|---|---|---|---|
| H1 | o. 11 | A „rugóállandót” a merevség reciprokának (m/N) mondja. | Nem hiba, hanem kétféle szóhasználat (a fizikában a rugóállandó N/m, a műszaki mechanikában néha a reciproka). Félreértés ellen: „k: (rugó)merevség, N/m”. |
| H2 | o. 15 | k·x + b·ẋ = m·ẍ, majd m·ẍ + b·ẋ + k·x = 0. | Előjelhiba: m·ẍ = −k·x − b·ẋ. A végeredmény helyes. |
| H3 | o. 15–16 | [1/s = rad]. | rad/s. |
| H4 | o. 16 | Karakterisztikus egyenlet: λ² + 2Dαλ + **λ²**. | λ² + 2Dαλ + **α²**. |
| H5 | o. 16 | 0 ≤ D ≤ 1 az első eset; a képletben φ áll γ helyett. | 0 < D < 1; D = 0 csillapítatlan, D = 1 külön eset; γ = α·√(1 − D²). |
| H6 | o. 12–13 | F_k = +k·x_e, de F_b = −b·ẋ_e. | x_e = x_d − x mellett mindkettő pozitív: F = k·x_e + b·ẋ_e; állandó célnál ẋ_e = −ẋ, tehát a csillapítás a sebességgel ellentétes. |
| H7 | o. 18 | D·ẋ_e = k·ẋ. | D a csillapításnak felel meg: b. (A D betű a jegyzetben csillapítási tényező, D tag és kitöltési tényező is: a tananyagban mindig mondjuk ki, melyik.) |
| H8 | o. 30 | A+B, C+D: „nem folyik áram”. | Csak álló motornál igaz. Forgó motornál az indukált feszültség áramot hajt, ez fékez. |
| H9 | o. 29 | F = B·I·l vektornyilakkal, de vektoriális szorzás jele nélkül; „beállna az állórész”. | F = I·(l × B); merőleges esetben F = B·I·l. A **forgórész** állna be. |
| H10 | o. 30 | I = k·U/R = k·(U_k − U_ind)/R. | I = (U_k − U_ind)/R; a k a nyomatéknál szerepel: τ = k·I. |
| H11 | o. 31 | A lépésszöget ω jelöli; „reluktancia elven működik” (a mellette lévő ábra állandó mágneses forgórészt mutat). | A lépésszög szög (pl. φ), az ω szögsebesség. A reluktancia-elv csak az egyik fajta; van állandó mágneses és hibrid is (gyakori lépésszög: 1,8°). |
| H12 | o. 32 | SLIP = „szinkron fordulatszám − 1”; a kommutátor hiánya hátrányként jelölve; „névleges fordulatszáma állítható”. | s = (n₀ − n)/n₀; pl. 1500 és 1440 1/min: 4 %. A kommutátor hiánya előny. A frekvenciaváltó a tényleges fordulatszámot állítja. |
| H13 | o. 27–28 | A rajzon az A és B kapu távolsága D/2; „kivétel nélkül” abszolút enkóder a modern robotokon. | A 90°-os eltoláshoz negyed osztás (vagy annak páratlan többszöröse) kell, D/2 180°-ot adna. „Jellemzően” abszolút. |
| H14 | o. 8 | Szabadsági fok: „skaláregyenletek száma”. | A helyzet egyértelmű megadásához szükséges független **adatok** száma. |
| H15 | o. 7–8 | SCARA = „Selective Complience Articulated…”; a függőleges merevség magyarázata kusza. | Selective Compliance Assembly (vagy Articulated) Robot Arm: vízszintesen engedékeny, függőlegesen merev. |
| H16 | o. 4 | „George Engelberger”; „John Hopkins”; első alkalmazás 1960. | Joseph Engelberger, Johns Hopkins; az első ipari üzem 1961. |
| H17 | o. 10 | Kollaboratív robot: „250 mm/s → 1 m/s”. | A 250 mm/s a kézi (betanító) üzem határa. Kollaboratív üzemben a megengedett sebességet a kockázatértékelés adja. |
| H18 | o. 36 | Az elemi forgatások mátrixai ᴬ_B R jelöléssel, de a transzponáltjukkal; az o. 34 R_z-je és a 90°-os példa helyes. | R_z(γ) = [cosγ −sinγ 0; sinγ cosγ 0; 0 0 1] stb. |
| H19 | o. 9 | Θ: „Z tengely menti elfordulás”. | Z tengely **körüli**. |
| H20 | o. 24 | P_y = y − r_c·…; 4) d_r = d_l + D. | P_y = y + r_c·cosΘ; d_r = d_l + φ·D. (Tételhez nem kell.) |
| H21 | o. 6 | „Stuart” platform. | Stewart-platform. |
| H22 | o. 5 | 1. generáció: „nincs semmilyen szenzorjuk”. | A környezetét nem érzékelte; a csuklók helyzetét mérte, különben nem tudna pozicionálni. |
| H23 | o. 8 | „Antropromorf (humanoid)”. | Antropomorf (emberi karhoz hasonló), más néven csuklós kar; a humanoid emberalakú, teljes testű robot. |
| H24 | o. 5, 11 | A mozgást lineáris, csuklónként szétcsatolt egyenletek írják le. | Egyszerűsítés: a valódi kar mozgásegyenlete csatolt és nemlineáris. |
| H25 | o. 17 | Súrlódásnál a PD nem elég „az energia kivezetéséhez”. | A súrlódás maga is energiát von el; a gond a maradó hiba. |
| H26 | o. 26 | Szerszámgépen „mindig” közvetlen a mérés. | Pontos gépeken gyakori; sok gép a motortengelyen, közvetetten mér. |
| H27 | o. 30 | A gyorsítónyomaték akkor tűnik el, amikor U_ind = U_k; az üresjárati fordulatszám a terheléstől függ. | Az csak a terheletlen eset. Terhelve U_ind < U_k: marad annyi áram, hogy k·I = terhelőnyomaték. |
| H28 | o. 36, 38 | Felcserélt indexek: ᴮ_A T alatt ᴬr_B áll; ᴬ_B R = ᴬ_B R⁻¹. | ᴬ_B T = [ᴬ_B R ᴬr_B; 0 0 0 1]; ᴬ_B R = ᴮ_A Rᵀ = ᴮ_A R⁻¹. |
