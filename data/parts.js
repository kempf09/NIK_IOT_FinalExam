// Outline of every topic: subtopics in learning order, and in each the chapters from simple to deep.
// { t: subtopic title, s: [section ids] }. The answer outline (felelet-vazlat) follows on its own. Every section must be listed once.
window.PARTS = {
  "01": [
    { t: "Szenzorok csoportosítása", s: ["alap-szenzor", "aktiv-passziv", "hagyomanyos-intelligens"] },
    { t: "Hőmérsékletmérés", s: ["alap-homerok", "kontakthomero", "felvezetos", "termoelem", "osszehasonlitas", "erintesmentes"] },
    { t: "Mérőhíd és hőmérséklet-kompenzáció", s: ["alap-mero-hid", "fem-ellenallas-erosito", "hid-elv", "hid-kiteres", "hid-kompenzacio"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "02": [
    { t: "A fény és az elektromágneses spektrum", s: ["alap-feny", "lathato-feny", "em-spektrum", "ionizalo"] },
    { t: "Fényérzékelők", s: ["alap-fenyerzekelo", "fotocella-fotoellenallas", "fotodioda-fototranzisztor", "fenyerzekelok-osszevetese", "foton-kuszob"] },
    { t: "Radar és Doppler", s: ["alap-radar", "radar-elv", "radar-hatarok", "doppler-keplet"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "03": [
    { t: "Ultrahangos távolságmérés", s: ["alap-visszhang", "ultrahang-lepesek", "ultrahang-hatarok", "ultrahang-szamok"] },
    { t: "Lézeres távolságmérés", s: ["alap-lezer", "lezer-haromszogeles", "lezer-hiba"] },
    { t: "Analóg, digitális és kvázi digitális jel", s: ["alap-jelek", "jel-analog-digitalis", "jel-kvazi", "jelek-zajban", "jelek-osszevetes"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "04": [
    { t: "A PID felépítése", s: ["alap-visszacsatolas", "pid-blokkvazlat"] },
    { t: "A P, az I és a D tag", s: ["alap-harom-tag", "p-tag", "d-tag", "i-tag", "pid-osszevetes", "pid-keplet", "pid-hangolas"] },
    { t: "Szervomotor", s: ["alap-szervo", "szervo-analog", "szervo-digitalis", "szervo-kis", "szervo-kulonbseg"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "05": [
    { t: "Alapok", s: ["alap-miert", "alap-epitokockak", "alapfogalmak"] },
    { t: "Számlálóelvű átalakító", s: ["alap-szamlalo", "szamlalo-tipus"] },
    { t: "Fokozatos közelítés (SAR)", s: ["alap-sar", "sar-tipus", "sar-pelda"] },
    { t: "FLASH átalakító", s: ["alap-flash", "flash-tipus"] },
    { t: "Sebesség, felbontás, összehasonlítás", s: ["szamok", "korlatok", "osszehasonlitas"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "06": [
    { t: "Átviteli módok", s: ["soros-parhuzamos", "orajel-alap", "szinkron-aszinkron"] },
    { t: "Az UART felépítése és bekötése", s: ["osszekotes", "uart-felepites"] },
    { t: "Adatkeret, baud rate, bitidő", s: ["keret-alap", "adatkeret", "baud-bitido", "baud-eloallitas"] },
    { t: "Adás és vétel", s: ["belso-ut", "adas-vetel", "ado-egyseg", "vevo-egyseg", "hibak"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "07": [
    { t: "Működési elv és jelek", s: ["spi-alapelv", "negy-vezetek", "spi-jelek"] },
    { t: "Az adatátvitel menete", s: ["bajtcsere", "leptetoregiszter-gyuru", "kuldes-fogadas", "olvasas-kozombos-bajt", "cpol-cpha"] },
    { t: "Több slave bekötése", s: ["tobb-slave-alap", "kozvetlen-kivalasztas", "daisy-chain", "elonyok-hatranyok"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "08": [
    { t: "Felépítés és kimenetek", s: ["felepites", "kozos-vonal", "sda-scl-topologia", "open-drain"] },
    { t: "Az adatátvitel menete", s: ["beszelgetes", "start-stop", "cimzes", "bajt-ack", "tranzakciok"] },
    { t: "Több master, arbitráció, órajelnyújtás", s: ["tobb-master-alap", "multi-master-arbitracio", "orajelnyujtas"] },
    { t: "Fizikai korlátok", s: ["fizikai-korlatok", "eltero-tap"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "09": [
    { t: "Digitális kimenetek", s: ["ket-kapcsolo", "kimeneti-fokozatok", "totem-pole", "tri-state", "open-collector-drain"] },
    { t: "Logikai szintek és kompatibilitás", s: ["szintek-alap", "logikai-szintek", "zajtavolsag-kompatibilitas"] },
    { t: "Jelváltás és Schmitt-trigger", s: ["zajos-jel-alap", "schmitt-trigger"] },
    { t: "Jelszintillesztés", s: ["szintillesztes-alap", "szintillesztes-oszto", "szintillesztes-tranzisztor", "szintillesztes-zener", "ketiranyu-mosfet", "osszefoglalo-valasztas"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "10": [
    { t: "Felépítés: controller és transceiver", s: ["attekintes", "blokkvazlat"] },
    { t: "Differenciális jelátvitel", s: ["ket-vezetek-alap", "differencialis"] },
    { t: "Busztopológia, lezárás, sebesség", s: ["vonal-alap", "topologia"] },
    { t: "Adatkeret és azonosítók", s: ["keret-alap", "adatkeret", "azonositok", "bitstuffing"] },
    { t: "Buszarbitráció", s: ["verseny-alap", "arbitracio", "sebesseg-hossz"] },
    { t: "Hibakezelés", s: ["crc-ack", "hibakeret", "hibaallapotok", "tulterheles"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "11": [
    { t: "Az IoT fogalma és jellemzői", s: ["alap-mi-az-iot", "definiciok", "jellemzok"] },
    { t: "Alkalmazási területek", s: ["alap-teruletek", "alkalmazasi-teruletek"] },
    { t: "Referenciaarchitektúra", s: ["referencia-architektura", "retegek-kapcsolatai", "platform-pelda"] },
    { t: "Adatgyűjtés, feldolgozás, vezérlés", s: ["alap-lanc", "adatfolyam"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "12": [
    { t: "Energiaforrások", s: ["alap-miert-energia", "energiaforrasok"] },
    { t: "Elemek és akkumulátorok", s: ["alap-tarolas", "primer-akkumulator", "tarolas-szempontok", "energia-teljesitmenysuruseg"] },
    { t: "Energia-betakarítás", s: ["alap-betakaritas", "betakaritas-definicio", "teljesitmeny-skala", "betakaritas-lehetosegek-korlatok"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "13": [
    { t: "Tervezési szempontok", s: ["alap-miert-kommunikal", "alap-kompromisszum", "tervezesi-szempontok"] },
    { t: "Csoportosítás: PAN, LAN, WAN", s: ["alap-csoportok", "hatotav-terkep", "technologiak-csoportonkent"] },
    { t: "Wi-Fi és mobilhálózat", s: ["wifi", "mobil-evolucio"] },
    { t: "Összehasonlítás és alkalmazások", s: ["osszehasonlitas"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "14": [
    { t: "Az MQTT célja és jellemzői", s: ["alap-miert-uzenetkuldes", "halado-mqtt-jellemzok", "halado-mqtt-vs-mq"] },
    { t: "Publish/subscribe és topicok", s: ["alap-kozvetito", "alap-topic", "halado-szereplok"] },
    { t: "QoS, kapcsolat, biztonság", s: ["halado-qos", "intenziv-kapcsolatkezeles", "intenziv-megbizhatosag-biztonsag"] },
    { t: "Alkalmazások", s: ["intenziv-alkalmazasok"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "15": [
    { t: "Bluetooth és BLE", s: ["alap-mire-valo", "alap-harom-fajta", "halado-verziok", "halado-megvalositas"] },
    { t: "Protokollverem és profilok", s: ["halado-protokollverem", "halado-protokoll-profil"] },
    { t: "GAP: hirdetés és kapcsolódás", s: ["alap-hirdet-kapcsolodik", "halado-gap", "intenziv-link-layer"] },
    { t: "GATT: az adatok", s: ["intenziv-gatt", "intenziv-olvas-ir-ertesit"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "16": [
    { t: "Alapfogalmak", s: ["alap-robot", "alap-csuklok", "kinematikai-lanc", "munkater"] },
    { t: "Robottípusok", s: ["alap-tipusok-1", "alap-tipusok-2", "harom-tengelyes", "scara-antropomorf", "delta-osszehasonlitas"] },
    { t: "Robotválasztás", s: ["alap-valasztas", "szempontok", "modszer", "peldak"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "17": [
    { t: "Dinamikai modell és PD-szabályozó", s: ["alap-feladat", "alap-rugo-csillapito", "modell-pd", "mozgasegyenlet"] },
    { t: "Energia, súrlódás, I tag", s: ["alap-energia-surlodas", "energia", "surlodas-i-tag", "torveny-hangolas"] },
    { t: "Motorok és útmérés", s: ["alap-hajtas", "motorok", "utmeres"] },
    { t: "H-híd és PWM", s: ["alap-hid-pwm", "h-hid-pwm", "hajtas-keplettel"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "18": [
    { t: "Programozási módszerek", s: ["alap-tanitas", "online-modszerek", "szoveges-offline-vegyes"] },
    { t: "Koordinátarendszerek", s: ["alap-keret", "alap-harom-keret", "keretek", "kezi-mozgatas", "asztal-elmozdul", "transzformacio", "harom-pont"] },
    { t: "TCP és terhelési adatok", s: ["alap-tcp-teher", "tcp-teher-adatok", "tcp-bemeres", "tcp-hiba", "terhelesi-adatok"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "19": [
    { t: "A három mozgástípus", s: ["alap-harom-ut", "csuklomozgas", "ut-nem-egyenes", "linearis-mozgas", "kormozgas"] },
    { t: "A mozgásutasítás paraméterei", s: ["alap-parameterek", "parameterek", "sebessegprofil", "atsimitas"] },
    { t: "Kinematika és szingularitás", s: ["kinematika", "szingularitas", "palya-ellenorzes"] },
    { t: "Alkalmazás és választás", s: ["alap-mire-jo", "alkalmazasok", "osszevetes-valasztas"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ],
  "20": [
    { t: "A feladat és az előkészítés", s: ["alap-mi-ez", "elokeszites"] },
    { t: "Pontok és mozgások", s: ["alap-pontok", "robotpoziciok", "megkozelites"] },
    { t: "A megfogó vezérlése", s: ["alap-megfogo", "megfogo-vezerlese"] },
    { t: "A program", s: ["program-lepesei", "beallitasok", "ciklusido"] },
    { t: "Biztonság és hibakezelés", s: ["alap-biztonsag", "biztonsag", "hibakezeles"] },
    { t: "További feladatok", s: ["erinteses-felvetel", "palettazas"] },
    { t: "Felelet-vázlat", s: ["felelet-vazlat"] }
  ]
};
