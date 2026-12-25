# Location index review

Label each candidate in the last column: `a` affected, `c` context only, `n` not this place / wrong match.
List affected sites the extractor missed on the `Fehlend:` line, separated by `;`.
Sample: 50 papers dated 2026+ with a resolvable candidate, chosen by hash of the paper id.

Labels (2026-11-04): provisional assistant judgments from the quotes shown, **not independent human validation**. Every model-judged row was read; rows the model did not judge (`–`, candidates beyond the 30-candidate cap, almost all in 54283 Fachstrategie Brücken) are left unlabelled. 8 labels disagree with the model: rows for 54336 Ottostraße/Im Schlehert/Wikingerstraße and 54399 Dammerstock/Geigersberg (published, only context), 54541 `Pavillon` (generic OSM name, wrong place), 54566 Ständehaus and 54594 Auer Straße 27 (affected, not published).

## 54129 — TSK-Ladeinfrastruktur Nutzfahrzeuge - Auftragsvergabe der Elektroinstallationen mit Trafo

Beschlussvorlage, 2026-01-09. [papers/54129.json](../../../docs/papers/54129.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/121667708` | Ottostraße | primary | affected | ja | …richtung der Ladeinfrastruktur für Nutzfahrzeuge auf dem Betriebsgelände in der Ottostraße zu. Die Verwaltung wird ermächtigt, den Zuschlag mit einem Gesamtauftragswert in Höhe von… | a |
| `osm:address:way/122478886:21` | Babbergerstraße 21 | mentioned | context | nein | …e von 743.830,84 € einschl. Umsatzsteuer an die Firma Kühn Elektrotechnik GmbH, Babbergerstraße 21, 76189 Karlsruhe zu erteilen. Finanzielle Auswirkungen Ja ☒ Nein ☐ ☒ Investition … | c |
| `osm:street:way/3665701` | Babbergerstraße | mentioned | context | nein | …e von 743.830,84 € einschl. Umsatzsteuer an die Firma Kühn Elektrotechnik GmbH, Babbergerstraße 21, 76189 Karlsruhe, zu erteilen. -- 4 of 4 -- … | c |

Fehlend: 

## 54137 — Neustrukturierung der Stadtbibliothek und Kinder- und Jugendbibliothek in einem erweiterten Ständehaus - Grundsatzbeschluss

Beschlussvorlage, 2026-01-12. [papers/54137.json](../../../docs/papers/54137.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/90033145` | Ständehaus | primary | affected | ja | …erung der Stadtbibliothek und Kinder- und Jugendbibliothek in einem erweiterten Ständehaus - Grundsatzbeschluss… | a |
| `osm:poi:way/90051674` | Prinz-Max-Palais | primary | affected | ja | …hmen hängt direkt von Städtebaufördermitteln ab. Auch erfordert der Zustand des Prinz-Max-Palais und die dort erforderliche nicht nur technische Sanierung auf absehbare Zeit den Au… | a |
| `osm:street:way/36966883` | Kaiserstraße | primary | context | nein | …r Sanierung des Bestandsgebäudes in den Geltungsbereich des Sanierungsgebietes „Kaiserstraße-West“ integriert. Die darin festgelegten Sanierungszielsetzungen enthalten neben der St… | c |
| `osm:poi:way/1377367759` | Forum St. Stephan | mentioned | context | nein | …. Im Zuge der Planungen der Katholischen Kirchengemeinde zur Neukonzeption des „Forum St. Stephan“ ist die Situation entstanden, dass durch die Neuordnung der Liegenschaften und di… | c |

Fehlend: 

## 54138 — Annahme des Angebots von Zuwendungen

Beschlussvorlage, 2026-01-12. [papers/54138.json](../../../docs/papers/54138.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:node/2022674301` | KOHI | mentioned | context | nein | …Höhe von insgesamt 66.851,99 Euro. Darunter befinden sich zahlreiche Spenden an KOHI e.V., Tollhaus e.V. sowie NUN e.V. Auf dem Spendenkonto „Karlsruhe hilft“ sind in dem Zeitraum … | c |
| `osm:poi:node/4827878035` | Waldpädagogik Karlsruhe | mentioned | context | nein | …rsbach bekam eine Zuwendung in Höhe von 155,00 Euro. Das Forstamt bekam für die Waldpädagogik Karlsruhe Zuwendungen in Höhe von insgesamt 967,86 Euro. Das Kulturamt erhielt mehrere… | c |
| `osm:poi:way/4068431` | Zoologischer Stadtgarten | mentioned | context | nein | …, die der Stadtkämmerei von Dezember 2025 bis Januar 2026 angezeigt wurden. Der Zoologischer Stadtgarten erhielt mehrere Zuwendungen in Höhe von insgesamt 1.389,00 Euro. Die Sozial… | c |

Fehlend: 

## 54153 — Bestellung eines Erbbaurechtes an dem Grundstück Nr. 14590 mit 10.007 qm, Gebäude- und Freifläche, Wikingerstraße 10 zugunsten der Firma RH Holding GmbH

Beschlussvorlage, 2026-01-19. [papers/54153.json](../../../docs/papers/54153.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:way/130654292:10` | Wikingerstraße 10 | primary | affected | ja | …bbaurechtes an dem Grundstück Nr. 14590 mit 10.007 qm, Gebäude- und Freifläche, Wikingerstraße 10 zugunsten der Firma RH Holding GmbH… | a |
| `osm:street:way/159853354` | Rheinhafen | primary | context | nein | …kauf des Grundstückes kommt für die Stadt aufgrund der Lage des Grundstückes im Rheinhafen aus grundsätzlichen Erwägungen nicht in Betracht. Durch die Vergabe des Grundstückes im W… | c |
| `osm:street:way/3513564` | Wikingerstraße | mentioned | context | nein | …f die finanzielle Situation der Stadt Karlsruhe nicht darstellbar. Der Standort Wikingerstraße wurde daher für die Realisierung des „Gründung- und Gewerbezentrum für Handwerk und k… | c |

Fehlend: 

## 54165 — Errichtung von Plauderbänken

Beschlussvorlage, 2026-01-28. [papers/54165.json](../../../docs/papers/54165.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/1084409389` | TSV Bulach | mentioned | context | nein | … Städten umgesetzt. In Karlsruhe existiert eine Plauderbank auf dem Gelände des TSV Bulach in der St.-Florian-Straße und wurde vom TSV Bulach initiert und umgesetzt. Eingeweiht wur… | c |
| `osm:street:way/1259100669` | Mühlgraben | mentioned | affected | ja | …en: - Niddaplatz - Rathausplatz (vor der Apotheke) - Grezzoplatz/Grezzostraße - Mühlgraben An diesen Orten soll jeweils eine Bank zu einer „Plauderbank“ gewidmet werden. Erläuterun… | a |
| `osm:street:way/221068024` | Rathausplatz | mentioned | affected | ja | …ke“ haben sich anhand der Vorschläge folgende Standorte ergeben: - Niddaplatz - Rathausplatz (vor der Apotheke) - Grezzoplatz/Grezzostraße - Mühlgraben An diesen Orten soll jeweils… | a |
| `osm:street:way/23943145` | Grezzoplatz | mentioned | affected | ja | …ge folgende Standorte ergeben: - Niddaplatz - Rathausplatz (vor der Apotheke) - Grezzoplatz/Grezzostraße - Mühlgraben An diesen Orten soll jeweils eine Bank zu einer „Plauderbank“ … | a |
| `osm:street:way/24383757` | Niddaplatz | mentioned | affected | ja | …e „Plauderbänke“ haben sich anhand der Vorschläge folgende Standorte ergeben: - Niddaplatz - Rathausplatz (vor der Apotheke) - Grezzoplatz/Grezzostraße - Mühlgraben An diesen Orten… | a |
| `osm:street:way/34171015` | Grezzostraße | mentioned | affected | ja | …Standorte ergeben: - Niddaplatz - Rathausplatz (vor der Apotheke) - Grezzoplatz/Grezzostraße - Mühlgraben An diesen Orten soll jeweils eine Bank zu einer „Plauderbank“ gewidmet wer… | a |

Fehlend: 

## 54228 — Verteilung der Leistungssportförderungsmittel für die Jahre 2026/2027

Informationsvorlage, 2026-02-04. [papers/54228.json](../../../docs/papers/54228.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:node/3430659213:5` | Am Fächerbad 5 | mentioned | context | nein | …Sportkreis Karlsruhe e.V. Am Fächerbad 5 76131 Karlsruhe Sparkasse Karlsruhe BLZ 660 501 01 Konto-Nr. 916 9442 IBAN DE66 6605 … | c |

Fehlend: 

## 54235 — Umfahrung Hagsfeld

Anfrage, 2026-02-03. [papers/54235.json](../../../docs/papers/54235.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/4301837` | Brückenstraße | primary | context | nein | …dnung der Stellplatzsituation im Rahmen des Projekts „Faires Parken“, Umbau der Brückenstraße mit Parkständen und Bäumen, umgesetzt. Grundsätzlich ist die Anordnung temporärer Maßn… | c |
| `osm:street:way/4525768` | Herdweg | primary | affected | ja | …chätzt die Verwaltung das Risiko ein, dass beide vorgesehenen Straßensperrungen Herdweg und Bahnübergang Herdweg erfolgreich beklagt werden? 4. Falls es zu erfolgreichen Klagen kom… | a |

Fehlend: 

## 54238 — Karlsruher Startchancen-Strategie (Säule III)

Informationsvorlage, 2026-02-04. [papers/54238.json](../../../docs/papers/54238.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:node/10170180602` | Sophie-Scholl-Realschule | mentioned | affected | ja | …ozzischule (Werkrealschule) Durlach 16 Schillerschule (Grundschule) Südstadt 17 Sophie-Scholl-Realschule Oberreut 18 Tullaschule (Grundschule) Oststadt 19 Tulla-Realschule Rintheim… | a |
| `osm:poi:node/2574283611` | Dammerstock | mentioned | context | nein | …hule (Grundschule) Daxlanden 2 Albschule (SBBZ geistige Entwicklung) Weiherfeld-Dammerstock 3 Anne-Frank-Schule (Grundschule) Oberreut 4 Anne-Frank-Schule (Gemeinschaftsschule) Obe… | c |
| `osm:poi:node/25929965` | Tullaschule | mentioned | affected | ja | …6 Schillerschule (Grundschule) Südstadt 17 Sophie-Scholl-Realschule Oberreut 18 Tullaschule (Grundschule) Oststadt 19 Tulla-Realschule Rintheim 20 Vogesenschule (SBBZ-Lernen) Mühlb… | a |
| `osm:poi:node/29847215` | Friedrich-Ebert-Schule | mentioned | affected | ja | …le (Gemeinschaftsschule) Oberreut 5 Eichendorffschule (Grundschule) Waldstadt 6 Friedrich-Ebert-Schule (Grundschule) Mühlburg 7 Gutenbergschule (Werkrealschule) Weststadt 8 Hardtsc… | a |
| `osm:poi:relation/1331193` | Tulla-Realschule | mentioned | affected | ja | …t 17 Sophie-Scholl-Realschule Oberreut 18 Tullaschule (Grundschule) Oststadt 19 Tulla-Realschule Rintheim 20 Vogesenschule (SBBZ-Lernen) Mühlburg 21 Werner-von-Siemens-Schule (Grun… | a |
| `osm:poi:way/116001854` | Anne-Frank-Schule | mentioned | affected | ja | …ule) Daxlanden 2 Albschule (SBBZ geistige Entwicklung) Weiherfeld-Dammerstock 3 Anne-Frank-Schule (Grundschule) Oberreut 4 Anne-Frank-Schule (Gemeinschaftsschule) Oberreut 5 Eichen… | a |
| `osm:poi:way/118469677` | Oberwaldschule Aue | mentioned | affected | ja | …ylandschule (Grundschule) Nordstadt 12 Nebeniusschule (Grundschule) Südstadt 13 Oberwaldschule Aue (Grundschule) Durlach 14 Pestalozzischule (Grundschule) Durlach 15 Pestalozzischu… | a |
| `osm:poi:way/119931062` | Hardtschule | mentioned | affected | ja | …rt-Schule (Grundschule) Mühlburg 7 Gutenbergschule (Werkrealschule) Weststadt 8 Hardtschule (Grundschule) Mühlburg 9 Heinrich-Köhler-Schule (Grundschule) Rintheim 10 Leopoldschule … | a |
| `osm:poi:way/123271222` | Adam-Remmele-Schule | mentioned | affected | ja | …m Startchancen-Pro- gramm in der Stadt Karlsruhe ausgewählt: Schule Stadtteil 1 Adam-Remmele-Schule (Grundschule) Daxlanden 2 Albschule (SBBZ geistige Entwicklung) Weiherfeld-Damme… | a |
| `osm:poi:way/160612274` | Leopoldschule | mentioned | affected | ja | …chule (Grundschule) Mühlburg 9 Heinrich-Köhler-Schule (Grundschule) Rintheim 10 Leopoldschule (Grundschule) Innenstadt-West 11 Marylandschule (Grundschule) Nordstadt 12 Nebeniussch… | a |
| `osm:poi:way/163061675` | Schillerschule | mentioned | affected | ja | …zzischule (Grundschule) Durlach 15 Pestalozzischule (Werkrealschule) Durlach 16 Schillerschule (Grundschule) Südstadt 17 Sophie-Scholl-Realschule Oberreut 18 Tullaschule (Grundschu… | a |
| `osm:poi:way/28430782` | Marylandschule | mentioned | affected | ja | …Schule (Grundschule) Rintheim 10 Leopoldschule (Grundschule) Innenstadt-West 11 Marylandschule (Grundschule) Nordstadt 12 Nebeniusschule (Grundschule) Südstadt 13 Oberwaldschule Au… | a |
| `osm:poi:way/4404324` | Pestalozzischule | mentioned | affected | ja | …iusschule (Grundschule) Südstadt 13 Oberwaldschule Aue (Grundschule) Durlach 14 Pestalozzischule (Grundschule) Durlach 15 Pestalozzischule (Werkrealschule) Durlach 16 Schillerschul… | a |
| `osm:poi:way/482287697` | Eichendorffschule | mentioned | affected | ja | …ule (Grundschule) Oberreut 4 Anne-Frank-Schule (Gemeinschaftsschule) Oberreut 5 Eichendorffschule (Grundschule) Waldstadt 6 Friedrich-Ebert-Schule (Grundschule) Mühlburg 7 Gutenber… | a |
| `osm:poi:way/540038373` | Vogesenschule | mentioned | affected | ja | … Oberreut 18 Tullaschule (Grundschule) Oststadt 19 Tulla-Realschule Rintheim 20 Vogesenschule (SBBZ-Lernen) Mühlburg 21 Werner-von-Siemens-Schule (Grundschule) Nordweststadt 22 Wer… | a |
| `osm:poi:way/743274098` | Nebeniusschule | mentioned | affected | ja | …hule (Grundschule) Innenstadt-West 11 Marylandschule (Grundschule) Nordstadt 12 Nebeniusschule (Grundschule) Südstadt 13 Oberwaldschule Aue (Grundschule) Durlach 14 Pestalozzischul… | a |
| `osm:poi:way/90362936` | Heinrich-Köhler-Schule | mentioned | affected | ja | …tenbergschule (Werkrealschule) Weststadt 8 Hardtschule (Grundschule) Mühlburg 9 Heinrich-Köhler-Schule (Grundschule) Rintheim 10 Leopoldschule (Grundschule) Innenstadt-West 11 Mary… | a |

Fehlend: 

## 54252 — Abschluss einer Belegungsvereinbarung zur Unterbringung von obdachlosen Menschen – Vertragsverlängerung

Beschlussvorlage, 2026-02-09. [papers/54252.json](../../../docs/papers/54252.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/4229864` | Hardeckstraße | mentioned | affected | ja | …Adresse Hardeckstraße, Karlsruhe Laufzeit 01.08.2026 bis 31.07.2031 Anzahl der Betten 20 Doppelzimmer/ Einze… | a |

Fehlend: 

## 54281 — Beteiligung Grötzingens an der art karlsruhe 2027 (Antrag CDU-Fraktion)

Antrag, 2026-03-09. [papers/54281.json](../../../docs/papers/54281.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/87255992` | Halle 3 | primary | context | nein | …art karlsruhe 2027 im Bereich der städtischen Einrichtungen und Museen (2026 in Halle 3) zu bemühen. 2. Ziel ist die Einrichtung eines eigenständigen Bereichs für Grötzingen. 3. In… | c |

Fehlend: 

## 54283 — Fachstrategie Brücken

Beschlussvorlage, 2026-02-18. [papers/54283.json](../../../docs/papers/54283.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:way/102335168:1` | Birkenwäldle 1 | mentioned | – | nein | …tützwand 1. STW Tiefentalstr 0.020-0.177 N14-203 1,7 62 Stützwand Stützmauer im Birkenwäldle 1 im Baugebiet _ Fünfzig Morgen _ in Hohenwettersbach O15-203 1,8 63 Fußgängerbrücke Fu… | |
| `osm:address:way/102335219:1` | Köpfle 1 | mentioned | – | nein | …tzmauer an dem Wendehammer im Baugebiet ' Fünfzig Morgen ' in Hohenwettersbach 'Köpfle 1' O15-202 1 63 Stützwand Stützmauer im Birkenwäldle 2 im Baugebiet _ Fünfzig Morgen _ in Hoh… | |
| `osm:address:way/102335224:2` | Birkenwäldle 2 | mentioned | – | nein | …ig Morgen ' in Hohenwettersbach 'Köpfle 1' O15-202 1 63 Stützwand Stützmauer im Birkenwäldle 2 im Baugebiet _ Fünfzig Morgen _ in Hohenwettersbach O15-204 1 64 Stützwand Stützmauer… | |
| `osm:address:way/102438111:2` | Köpfle 2 | mentioned | – | nein | …tzmauer an dem Wendehammer im Baugebiet ' Fünfzig Morgen ' in Hohenwettersbach 'Köpfle 2' O15-207 1 67 Stützwand Stützmauer an dem Wendehammer im Baugebiet ' Fünfzig Morgen ' in Ho… | |
| `osm:address:way/129028467:23` | Rheinbergstraße 23 | mentioned | – | nein | ….d. nördl Federbachbypass (km0,580) G03-06 1,4 9 Lärmschutzwand Sichtschutzwand Rheinbergstraße 23 G04-101 1 10 Stützwand Stützmauer im Bereich B10 bei der Stadtbahnbrücke KA-Wörth… | |
| `osm:address:way/129717257:8` | Elsässer Straße 8 | mentioned | – | nein | …wand Hochwasserschutzwand beim Albhäusleweg 1 G04-204 1 13 Stützwand Stützmauer Elsässer Straße 8 G05-201 1 14 Lärmschutzwand Lärmschutzwand Landauer Straße (Baugebiet Rennbuckel I… | |
| `osm:address:way/134405640:1` | Albhäusleweg 1 | mentioned | – | nein | …der Burgaubrücke in Knielingen G04-203 1 12 Stützwand Hochwasserschutzwand beim Albhäusleweg 1 G04-204 1 13 Stützwand Stützmauer Elsässer Straße 8 G05-201 1 14 Lärmschutzwand Lärms… | |
| `osm:street:way/102172493` | Weinweg | mentioned | – | nein | …lee vor Weinweg K12-401 2,4 101 Verkehrszeichenbrücke Weinweg-Elfmorgenbruchstraße K12-402 2,2 102 Verkehrsz… | |
| `osm:street:way/179325029` | Welfenstraße | mentioned | – | nein | …rbrücke Beiertheimer Brücke - Fußgängerbrücke ü.d. Ebertstraße i.Z.d. Wartburg-/Welfenstraße L08-09 2,7 56 Fußgänger-UF GESCHLOSSEN FGU Tiergartenweg L09-13 2,9 57 Stützwand Stützw… | |
| `osm:street:way/22817693` | Tiergartenweg | mentioned | – | nein | …straße i.Z.d. Wartburg-/Welfenstraße L08-09 2,7 56 Fußgänger-UF GESCHLOSSEN FGU Tiergartenweg L09-13 2,9 57 Stützwand Stützwand und Treppenanlage i.d. 'Breite Straße' in Beiertheim… | |
| `osm:street:way/3454179` | Adenauerring | mentioned | – | nein | … Allee (Nordbahn) H07-03 2,0 bis 2,4 -- 5 of 15 -- 38 Verkehrszeichenbrücke VZB Adenauerring / Kurze Allee H09-401 2,2 39 Fußgängerbrücke Fußgängerbrücke ü.d. Adenauerring i.Z.d. L… | |
| `osm:street:way/3527665` | Reinhold-Frank-Straße | mentioned | context | nein | …iegsstraße Höhe Kühler Krug K07-402 2,4 91 Verkehrszeichenbrücke Kriegsstraße / Reinhold-Frank-Straße K08-401 2,2 92 Verkehrszeichenbrücke Kriegsstraße / Reinhold-Frank-Straße K08-… | c |
| `osm:street:way/3527671` | Ebertstraße | mentioned | – | nein | …08-07 1,9 bis 2,9 55 Fußgängerbrücke Beiertheimer Brücke - Fußgängerbrücke ü.d. Ebertstraße i.Z.d. Wartburg-/Welfenstraße L08-09 2,7 56 Fußgänger-UF GESCHLOSSEN FGU Tiergartenweg L… | |
| `osm:street:way/3533311` | Breite Straße | mentioned | – | nein | …SEN FGU Tiergartenweg L09-13 2,9 57 Stützwand Stützwand und Treppenanlage i.d. 'Breite Straße' in Beiertheim STW L09-201 2,3 bis 2,4 58 Straßenbrücke Überführung der K 9652 ü.d. Sü… | |
| `osm:street:way/3959178` | Bannwaldallee | mentioned | – | nein | …BW 29) L08-05 2,5 54 Straßenbrücke (Bulacher Hochbrücke) Straßenbrücke ü.d. DB, Bannwaldallee, K9657 und Alb i.Z.d. L 605 L08-07 1,9 bis 2,9 55 Fußgängerbrücke Beiertheimer Brücke … | |
| `osm:street:way/4081566` | Am Fasanengarten | mentioned | – | nein | …ußgängerbrücke Fußgängerbrücke ü.d. Adenauerring b.d. Richard-Willstädter-Allee/Am Fasanengarten J10-02 2,1 53 Fußgängerbrücke Fußgängerbrücke ü.d. Adenauerring i.Z.d. Hagsfelder A… | |
| `osm:street:way/4238699` | Waldeckstraße | mentioned | – | nein | …42 Lärmschutzwand Lärmschutzwand entlang der Bruchsaler Straße zw. Weglangstr./ Waldeckstraße in Hagsfeld H13-102 2,3 43 Fußgängerbrücke Fußgängersteg ü.d. Pfinz bei ASV Hagsfeld (… | |
| `osm:street:way/4238719` | Weglangstr. | mentioned | – | nein | … H13-101 2,4 42 Lärmschutzwand Lärmschutzwand entlang der Bruchsaler Straße zw. Weglangstr./ Waldeckstraße in Hagsfeld H13-102 2,3 43 Fußgängerbrücke Fußgängersteg ü.d. Pfinz bei A… | |
| `osm:street:way/4293696` | Kurze Allee | mentioned | – | nein | …n) H07-03 2,0 bis 2,4 -- 5 of 15 -- 38 Verkehrszeichenbrücke VZB Adenauerring / Kurze Allee H09-401 2,2 39 Fußgängerbrücke Fußgängerbrücke ü.d. Adenauerring i.Z.d. Linkenheimer Lan… | |
| `osm:street:way/4296125` | Lorbeerweg | mentioned | – | nein | …r G07-202 1 16 Lärmschutzwand Lärmschutzwand i.Z.d. Linkenheimer Landstraße zw. Lorbeerweg / Sanddornweg G09-101 1 17 Lärmschutzwand Lärmschutzwand im Bereich Waldeckstraße in Hags… | |
| `osm:street:way/4711395` | Sanddornweg | mentioned | – | nein | …6 Lärmschutzwand Lärmschutzwand i.Z.d. Linkenheimer Landstraße zw. Lorbeerweg / Sanddornweg G09-101 1 17 Lärmschutzwand Lärmschutzwand im Bereich Waldeckstraße in Hagsfeld süd G13-… | |
| `osm:street:way/850247270` | Beiertheimer Brücke | mentioned | – | nein | …Bannwaldallee, K9657 und Alb i.Z.d. L 605 L08-07 1,9 bis 2,9 55 Fußgängerbrücke Beiertheimer Brücke - Fußgängerbrücke ü.d. Ebertstraße i.Z.d. Wartburg-/Welfenstraße L08-09 2,7 56 F… | |
| `osm:street:way/99343313` | Elfmorgenbruchstraße | mentioned | – | nein | …rücke Durlacher Allee vor Weinweg K12-401 2,4 101 Verkehrszeichenbrücke Weinweg-Elfmorgenbruchstraße K12-402 2,2 102 Verkehrszeichenbrücke Elfmorgenbruchstraße / Weinweg K12-403 2,… | |
| `osm:poi:node/1686486985` | Maxau | mentioned | – | nein | … ü.d. Zulauf Fischerweg H02-02 2,2 34 Feldwegbrücke Brücke über den Federbach / Maxau H03-01 2,2 35 Fußgängerbrücke Fußgängersteg ü.d. Federbach nördlich des Stichkanals (Becken VI… | |
| `osm:poi:node/252254481` | Entenfang | mentioned | context | nein | …h i.Z.d. Fritschlachweges K04-01 1,4 31 Fußgänger-UF Fußgängerunterführung beim Entenfang K06-14 1,3 32 Lärmschutzwand LSW-Gabionen B10 Kühler Krug - Entenfang K07-101 1 33 Tunnel … | c |
| `osm:poi:node/2574283873` | Albtalbahnhof | mentioned | – | nein | …Fußgängerbrücke Tiergartenweg L09-07 2,3 146 Fußgänger-UF Fußgängerunterführung Albtalbahnhof Rahmen L09-09 1,6 bis 2,3 147 Stützwand Stützwand und Treppenanlage i.d. 'Breite Straß… | |
| `osm:poi:node/2827402189` | Bahnhof Hagsfeld | mentioned | – | nein | …ld H13-02 1,1 21 Lärmschutzwand Lärmschutzwand westlich der Bahn / nördlich vom Bahnhof Hagsfeld in verl. Neubrunnenstr. H13-105 1,2 22 Straßenbrücke Straßenbrücke ü.d. Pfinz i.Z.d… | |
| `osm:poi:node/2958859136` | Bahnhof Durlach | mentioned | context | nein | ….d. Pforzheimer Straße K14-08 1,2 37 Stützwand Stützmauer entlang der Rampe zum Bahnhof Durlach im Zuge der Stadtbahn K_he / Bretten ( Block 1 ) K14-201 1 38 Stützwand Stützmauer e… | c |
| `osm:poi:node/3321341099` | Bahnhof Mühlburg | mentioned | – | nein | …sellstraße J05-06 2,8 17 Fußgängerbrücke Fußgängerbrücke ü.d. Starckstraße beim Bahnhof Mühlburg J06-03 2,7 18 Feldwegbrücke Feldwegbrücke ü.d. Pfinz im Gewann Heegwiesen J14-03 2,… | |
| `osm:poi:node/3770510514` | Durlacher Tor | mentioned | – | nein | ….Z.d. Hagsfelder Allee J10-03 2,3 54 Verkehrszeichenbrücke Adenauerring vor dem Durlacher Tor J10-401 2,1 55 Fußgängerbrücke Fußgängerbrücke ü.d. Ostring bei der Forststraße J12-01… | |
| `osm:poi:node/5885429523` | Weiherwiesen | mentioned | – | nein | …2,9 -- 12 of 15 -- 71 Fußgängerbrücke Fußgängersteg ü.d. Petergraben im Gewann 'Weiherwiesen' N08-03 2,5 72 Fußgängerbrücke Fußgängersteg ü.d. Reiherbach b.d. Weiherbrücke N09-10 2… | |
| `osm:poi:node/7259253893` | Feldlage | mentioned | – | nein | …iedlung F13-01 2,2 9 Fußgängerbrücke Fußgängerbrücke ü. d. L 560 i.d. Waldstadt-Feldlage nördlich der Jägerhausstraße F13-03 2,1 10 Fußgänger-UF Geh- und Radwegunterführung beim Re… | |
| `osm:poi:node/7415773278` | Brendenbruch | mentioned | – | nein | …straße (L605) E09-01 2,3 6 Fußgängerbrücke Fußgängerbrücke ü.d. Pfinz im Gewann Brendenbruch Gemarkungsgrenze Stutensee E15-01 2,3 7 Straßenbrücke Straßenbrücke ü.d. Raffinerieansc… | |
| `osm:poi:relation/3090609` | Alte Bach | mentioned | context | nein | …h Waldeckstraße in Hagsfeld süd G13-105 1 18 Fußgängerbrücke Fußgängersteg ü.d. Alte Bach in Hagsfeld G14-01 1,2 19 Lärmschutzwand Lärmschutzwand Neureuter Straße B 36 Seydlitzstra… | c |
| `osm:poi:relation/318384` | Reiherbach | mentioned | context | nein | …ü.d. Alb i.Z.d. Mühlwiesenweges N09-02 2,1 194 Straßenbrücke Straßenbrücke ü.d. Reiherbach i.Z.d. Scheibenhardter Weges N09-03 2,2 195 Fußgängerbrücke Fußgängersteg ü.d. Reiherbach… | c |
| `osm:poi:relation/3715124` | Fritschlach | mentioned | context | nein | … an der Pfinz bei der Rotbergbrücke K17-302 2,2 128 Straßenbrücke Wegbrücke ü.d.Fritschlachwasser im Gewann Fritschlach L04-01 2,3 129 Straßenbrücke Wegbrücke ü.d. Alter Federbach … | c |
| `osm:poi:way/104990147` | Oberwaldstadion | mentioned | – | nein | …n 'Langen Heck' M12-02 2 181 Straßenbrücke Feldwegbrücke ü.d. Hausengraben beim Oberwaldstadion M12-04 2 182 Straßenbrücke Überführung eines Hauptwirtschaftsweges ü.d. Südtangente … | |
| `osm:poi:way/119931062` | Hardtschule | mentioned | context | nein | …Kornweges K05-02 1,9 32 Lärmschutzwand Lärmschutzwand mittig der B10 im Bereich Hardtschule K06-102 1,7 33 Fußgängerbrücke Geh-und Radwegbrücke ü.d. Alb südl der Blohnstr K06-23 1,… | c |
| `osm:poi:way/129571642` | Sängerhalle | mentioned | – | nein | ….d. Alb i.Z.d. Eggensteiner Straße G04-02 1,9 15 Stützwand Hochwasserschutzwand Sängerhalle in Knielingen G04-202 1,7 16 Fußgängerbrücke Fußgängerbrücke B36 am Friedhof (Nordwestst… | |
| `osm:poi:way/133218778` | Willich | mentioned | – | nein | …-QD Prüfer ustands- Note 1 Stützwand Stadt Karlsruhe -6915 Stützwand im Bereich Willich zum Vehrkehrsübungsplatz G03-501 G KG1 3 2 Fußgängerbrücke Verkehrsbetriebe Karlsruhe GmbH -… | |
| `osm:poi:way/134201043` | Untermühlsiedlung | mentioned | – | nein | …hn Haltestelle K14-302 1 40 sonstiges Dachkonstruktion im Bereich Treppenabgang Untermühlsiedlung der Fußgängerunterführung Bahnhof Durlach K14-303 1 41 Stützwand Stützmauer am Wid… | |
| `osm:poi:way/153973922` | Hausengraben | mentioned | context | nein | … L 605 ü.d. Bahnlinie KA-Rastatt N07-02 1,8 58 Straßenbrücke Feldwegbrücke ü.d. Hausengraben in Wolfartsweier (Gärtnerei) N13-01 1,9 59 Lärmschutzwand Stützwand entlang Straba Wolf… | c |
| `osm:poi:way/156760270` | Gießbach | mentioned | context | nein | …n im Gewann 'Im Rebstock' F16-01 2,2 16 Bediensteg Wehr mit Bedienungssteg ü.d. Gießbach im Gewann 'In den Lochwiesen / Kuhweide )' F16-02 2,2 17 Fußgängerbrücke Fußgängersteg ü.d.… | c |
| `osm:poi:way/157393758` | Günther-Klotz-Anlage | mentioned | – | nein | … B 36 L05-02 L KG1 3,4 11 Fußgängerbrücke Stadt Karlsruhe -6916 Fußgängerbrücke Günther-Klotz-Anlage nördl. der Alb L07-09 L KG1 3 12 Verkehrszeichenbrücke Stadt Karlsruhe -7016 K … | |
| `osm:poi:way/157551495` | Hertelgraben | mentioned | context | nein | …olzgraben im Gewann 'Forstlach' N08-04 2 189 Fußgängerbrücke Fußgängersteg ü.d. Hertelgraben im Gewann 'Tiergarten' N08-05 2 190 Straßenbrücke Straßenbrücke ü.d. Hertelgraben i.Z.d… | c |
| `osm:poi:way/158434759` | Oberholzgraben | mentioned | – | nein | …ü.d. Wilhelm-Leuschner-Straße N07-04 2,4 188 Fußgängerbrücke Fußgängersteg ü.d. Oberholzgraben im Gewann 'Forstlach' N08-04 2 189 Fußgängerbrücke Fußgängersteg ü.d. Hertelgraben im… | |
| `osm:poi:way/24280652` | Freibad Rüppurr | mentioned | – | nein | …erbach i.Z.d. Mühlwiesenweges N09-04 2,3 196 Straßenbrücke Brücke ü.d. Alb beim Freibad Rüppurr N09-05 2,2 197 Straßenbrücke Straßenbrücke ü.d. Wehragraben i.Z.d. Gottlob-Schreber-… | |
| `osm:poi:way/30428050` | ASV Hagsfeld | mentioned | – | nein | …kstraße in Hagsfeld H13-102 2,3 43 Fußgängerbrücke Fußgängersteg ü.d. Pfinz bei ASV Hagsfeld ( Station 4+410 ) H14-02 2 44 Straßenbrücke Straßenbrücke ü.d. Gießbach i.Z.d. Straße a… | |
| `osm:poi:way/313852850` | KETV | mentioned | – | nein | …g' ( östl. Seite )Krug K07-01.1 2 86 Fußgängerbrücke Fußgängersteg ü.d. Alb bei KETV K07-04 2,4 87 Fußgängerbrücke Fußgängerbrücke ü.d. Alb bei der Eisenlohrstraße K07-06 2 88 Stüt… | |
| `osm:poi:way/3567099` | Becken VI | mentioned | – | nein | …1 2,2 35 Fußgängerbrücke Fußgängersteg ü.d. Federbach nördlich des Stichkanals (Becken VI) H03-03 2,4 36 Straßenbrücke Straßenbrücke über die Hardtbahn i.Z.d. Rheinstraße (K9651) H… | |
| `osm:poi:way/4225512` | Friedhof Rüppurr | mentioned | – | nein | ….d. Alb i.Z.d. Brunnenstück Weges O09-02 2 205 Straßenbrücke Brücke ü.d. Alb im Friedhof Rüppurr O09-03 2,2 206 Fußgängerbrücke Fußgängersteg ü.d. Alb i.Z.d. Scheibenhardter Weges … | |
| `osm:poi:way/4363839` | Erlengraben | mentioned | – | nein | …a Wolfartsweier Gabionenwand N13-202 2,3 203 Fußgängerbrücke Fußgängersteg ü.d. Erlengraben i.Z. d. Brunnenstückweges O08-01 2,3 204 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d. Bru… | |
| `osm:poi:way/4409605` | Weißer Graben | mentioned | – | nein | …lich der OMW C05-01 2 2 Straßenbrücke Kuhbacher - Brücke Straßenbrücke über den Weißer Graben in Neureut C07-01 2,2 3 Wirtschaftswegbrücke Wirtschaftswegbrücke ü.d. Hauptvorflutkan… | |
| `osm:poi:way/4551769` | Alter Federbach | mentioned | context | nein | …rünen Wasser i.Z. des Waidweges' K02-01 1,5 29 Straßenbrücke Straßenbrücke ü.d. Alter Federbach i.Z. d. Badenwerkzufahrt K03-03 1,5 30 Fußgängerbrücke Fußgängersteg ü.d. Alter Fder… | c |
| `osm:poi:way/5060894` | Friedhof Bulach | mentioned | – | nein | …verhausstraße M07-01 2,5 63 Fußgängerbrücke Brücke ü.d. Malscher Landgraben bei Friedhof Bulach M07-06 2,7 64 Straßenbrücke Straßenbrücke ü.d. Pulverhausstraße i.Z.d. L 605 M07-07 … | |
| `osm:poi:way/52824522` | Altrhein | mentioned | – | nein | …ann 'Hofäcker' J15-06 2,2 59 Waldwegbrücke Waldwegbrücke ü.d. Verbindungsgraben Altrhein / Grünen Wasser K02-02 2,2 60 Straßenbrücke Straßenbrücke ü.d. Alter Federbach i.Z. d. Waid… | |
| `osm:poi:way/635820345` | Michelin | mentioned | – | nein | …9 Straßenbrücke Metzbrücke - Straßenbrücke ü.d. Werkgelände der Fa. Metz i.Z.d. Michelin /Durmersheim. Str. K06-01 2,3 70 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d. Liststraße BW … | |
| `osm:poi:way/71291933` | Scheidgraben | mentioned | context | nein | …te östl. der Ettl. Allee (BW 54) M10-02 1 59 Fußgängerbrücke Fußgängersteg ü.d. Scheidgraben im Oberwald (Profil 2+434) N11-02 1,3 60 Fußgängerbrücke Fußgängersteg ü.d. Scheidgrabe… | c |
| `osm:poi:way/90585542` | Hauptsammelkanal | mentioned | – | nein | …eich des HWD XXVIII D06-01 2,2 4 Wirtschaftswegbrücke Wirtschaftswegbrücke ü.d. Hauptsammelkanal i.Z. 'An der Wässerung' E06-01 2,4 5 Fußgängerbrücke Kirchfeldbrücke - Fußgängerbrü… | |
| `osm:street:way/102172493` | Weinweg | mentioned | – | nein | …urlacher Allee K12-03 1,9 bis 2,3 100 Verkehrszeichenbrücke Durlacher Allee vor Weinweg K12-401 2,4 101 Verkehrszeichenbrücke Weinweg-Elfmorgenbruchstraße K12-402 2,2 102 Verkehrsz… | |
| `osm:street:way/102299106` | Ludwig-Erhard-Allee | mentioned | context | nein | …Kriegsstraße (B 10) i.Z.d. Ritterstraße K09-07 1,1 35 Verkehrszeichenbrücke VZB Ludwig-Erhard-Allee Station 1670 (B10) K10-409 1 -- 3 of 15 -- 36 Straßenbrücke Straßenbrücke über d… | c |
| `osm:street:way/127936971` | Eisenbahnstraße | mentioned | – | nein | …ahn beim Bahnhof Grötzingen K16-06 1,7 bis 2,5 44 Straßenbrücke Überführung der Eisenbahnstraße ü.d. Pfinz BW 1 K16-16 2,5 45 sonstiges Bauwerk Geh- und Radweg südwestlich der Rotb… | |
| `osm:street:way/131484465` | Hauptbahnstraße | mentioned | – | nein | …1 3,5 2 Straßenbrücke Stadt Karlsruhe 6916-532 Straßenbrücke ü.d. Bundesbahn u. Hauptbahnstraße beim Bahnhof Durlach K13-03 1 K KG1 2,5 bis 3,9 3 Straßenbrücke Stadt Karlsruhe -691… | |
| `osm:street:way/131712764` | an der Pfinz | mentioned | – | nein | … K17-301 2,1 127 sonstiges Bauwerk Verbreiterung des nördlichen Rad u. Gehweges an der Pfinz bei der Rotbergbrücke K17-302 2,2 128 Straßenbrücke Wegbrücke ü.d.Fritschlachwasser im … | |
| `osm:street:way/131712765` | Augustenburgstraße | mentioned | – | nein | …ung d. Bahnlinie KA-Pforzheim K15-201 1 42 Fußgängerbrücke Fußgängerbrücke ü.d. Augustenburgstraße (B 10) bei d. Kirchstraße STW K16-03 1,1 43 Stützwand Stützmauer im Bereich Kampm… | |
| `osm:street:way/132193276` | Rodbergweg | mentioned | – | nein | …traße K14-05 K KG1 3 9 Fußgängerbrücke Stadt Karlsruhe 6917-610 Fußgängerbrücke Rodbergweg K17-09 1 K KG1 2,0 bis 3,0 10 Straßenbrücke Stadt Karlsruhe 7016-622 Überführung der Lind… | |
| `osm:street:way/134200933` | Lenzenhubweg | mentioned | – | nein | …FR Autobahn K11-403 2,8 38 Gleisbrücke Industriegleisbrücke über die Pfinz beim Lenzenhubweg Durlach K14-02 2,5 39 Gleisbrücke Industriegleisbrücke über die Pfinz i.Z.d. Pforzheime… | |
| `osm:street:way/134887385` | Killisfeldstraße | mentioned | – | nein | …Stadt Karlsruhe -7016 Oberwaldstadion-Brücke - Fußgängerbrücke ü.d. K 9657 b.d. Killisfeldstraße M12-06 M KG1 3 16 Fußgängerbrücke Stadt Karlsruhe -7016 Fußgängersteg ü.d. Alb beim… | |
| `osm:street:way/146037063` | Fritz-Erler-Straße | mentioned | – | nein | … Kriegstraße/ Leopoldstraße K08-404 2,8 31 Fußgängerbrücke Fußgängerbrücke ü.d. Fritz-Erler-Straße i.Z.d. Zähringerstraße Rampe Ost K10-02 2,0 bis 2,9 32 Stützwand Stützwand Esplan… | |
| `osm:street:way/154318149` | Narrenbrücke | mentioned | – | nein | … West Südtangente in Verlängerung der Lärmschutzwand M09-201 1 58 Straßenbrücke Narrenbrücke Überführung eines Hauptwirtschaftsweges ü.d. Südtangente östl. der Ettl. Allee (BW 54) … | |
| `osm:street:way/159853354` | Rheinhafen | mentioned | – | nein | …rszeichenbrücke Starckstraße J06-401 1,9 26 Verkehrszeichenbrücke B 10 Ausfahrt Rheinhafen J06-404 1,8 27 Lärmschutzwand Lärmschutzwand zw. Südl. Hildapromenade und Hoffstr. Straße… | |
| `osm:street:way/19824171` | Gewann Lenzenhub | mentioned | – | nein | …sstraße Parkplatz -Real K13-402 2,4 108 Fußgängerbrücke Wegbrücke ü.d. Pfinz im Gewann Lenzenhub K14-01 2,4 109 Straßenbrücke Straßenbrücke ü.d. Bundesbahn i.Z.d. Hubstraße K14-04 … | |
| `osm:street:way/22817693` | Tiergartenweg | mentioned | – | nein | … Bulacher Hochbrücke L08-102 2,2 bis 2,3 144 Fußgänger-UF Fußgängerunterführung Tiergartenweg unter der Ettlinger Straße L09-01 1,6 bis 2,3 145 Fußgängerbrücke Karl-Birkmann-Brücke… | |
| `osm:street:way/23019918` | Starckstraße | mentioned | – | nein | …tzwand Gabionen STW Radwegrampe Honsellstr J06-202 1,7 25 Verkehrszeichenbrücke Starckstraße J06-401 1,9 26 Verkehrszeichenbrücke B 10 Ausfahrt Rheinhafen J06-404 1,8 27 Lärmschutz… | |
| `osm:street:way/23944060` | Friedrichstraße | mentioned | – | nein | …tzwand Stützmauer im Bereich Kampmannstraße K16-203 1,1 44 Stützwand Stützmauer Friedrichstraße in Grötzingen K16-204 1,3 45 Fußgängerbrücke Fußgängerbrücke ü.d. B 36 zwischen Rhei… | |
| `osm:street:way/24306687` | Kampmannstraße | mentioned | – | nein | …aße (B 10) bei d. Kirchstraße STW K16-03 1,1 43 Stützwand Stützmauer im Bereich Kampmannstraße K16-203 1,1 44 Stützwand Stützmauer Friedrichstraße in Grötzingen K16-204 1,3 45 Fußg… | |
| `osm:street:way/251187572` | Esplanade | mentioned | – | nein | …e VZB Ludwig-Erhard-Allee Station 1210 (B10) K10-407 2,4 97 Fußgängerbrücke FGB Esplanade -KA_Südost K11-02 2,3 98 sonstiges Bauwerk Kabelbrücke im Bereich Schlachthof (ohne Rahmen… | |
| `osm:street:way/25977590` | Neubrunnenstr. | mentioned | context | nein | …9 22 Lärmschutzwand Lärmschutzwand westlich der DB südlich vom Bahnhof in verl. Neubrunnenstr. H13-104 1,9 23 Straßenbrücke Brücke über die Alb im Zuge der Südlichen Uferstraße; Zu… | c |
| `osm:street:way/268368663` | An der Klam | mentioned | – | nein | …. Wettersbach i.Z. d. Bachgasse P14-01 1,2 69 Lärmschutzwand LSW Karlsbader-Str_An der Klam Q17-101 1 -- 4 of 15 -- Bauwerke mit der Benotung 2,0 bis 2,4 TYP BESCHREIBUNG BWNR_Ne Z… | |
| `osm:street:way/29592812` | Dachsbau | mentioned | – | nein | …iet _ Fünfzig Morgen _ in Hohenwettersbach O15-205 1 65 Stützwand Stützmauer im Dachsbau im Baugebiet _ Fünfzig Morgen _ in Hohenwettersbach O15-206 1,2 66 Stützwand Stützmauer an … | |
| `osm:street:way/29592815` | Ochsenwiese | mentioned | – | nein | …iet _ Fünfzig Morgen _ in Hohenwettersbach O15-204 1 64 Stützwand Stützmauer im Ochsenwiese im Baugebiet _ Fünfzig Morgen _ in Hohenwettersbach O15-205 1 65 Stützwand Stützmauer im… | |
| `osm:street:way/30586606` | Pulverhausstraße | mentioned | context | nein | …ke B36 / Rheinhafenstraße L05-401 2,2 132 Fußgänger-UF Fußgängerunterführung u. Pulverhausstraße (Grünwinkler Schule) L06-01 1,5 bis 2,2 133 Fußgängerbrücke Fußgängerbrücke ü.d. Al… | c |
| `osm:street:way/30817144` | Kirchstraße | mentioned | – | nein | …-201 1 42 Fußgängerbrücke Fußgängerbrücke ü.d. Augustenburgstraße (B 10) bei d. Kirchstraße STW K16-03 1,1 43 Stützwand Stützmauer im Bereich Kampmannstraße K16-203 1,1 44 Stützwan… | |
| `osm:street:way/30982311` | Neckarstraße | mentioned | – | nein | …tangente (BW 52) M09-11 2,9 68 Straßenbrücke Weiherfeldbrücke - Überführung der Neckarstraße über den Rangierbahnhof (BW 44) M09-15 2,9 69 Straßenbrücke Feldwegbrücke ü.d. Hausengr… | |
| `osm:street:way/3390663` | Wasserwerkstraße | mentioned | – | nein | …rücke VZB Ettlingerstr /Luisenstr L09-403 2,3 151 Straßenbrücke Überführung der Wasserwerkstraße über die Südtangente L10-04 1,2 bis 2,0 152 Verkehrszeichenbrücke Rüppurrer Straße … | |
| `osm:street:way/3426310` | Gebhardstraße | mentioned | – | nein | …BW 39) M08-11 1,0 bis 2,3 167 Straßenbrücke Brücke ü.d. Alb i.Z.d. verlängerten Gebhardstraße (BW 35) M08-12 1,2 bis 2,3 168 Straßenbrücke Schwarzwaldbrücke - Straßenbrücke ü.d. Ra… | |
| `osm:street:way/3431428` | Landauer Straße | mentioned | – | nein | …ützwand Stützmauer Elsässer Straße 8 G05-201 1 14 Lärmschutzwand Lärmschutzwand Landauer Straße (Baugebiet Rennbuckel III) G06-101 1,2 15 Stützwand STW Friedrich-Naumann-Str G07-20… | |
| `osm:street:way/3453092` | Seydlitzstraße | mentioned | – | nein | …h in Hagsfeld G14-01 1,2 19 Lärmschutzwand Lärmschutzwand Neureuter Straße B 36 Seydlitzstraße H06-101 1,1 20 Fußgängerbrücke Fußgängersteg ü.d. Alten Bach in Hagsfeld H13-02 1,1 2… | |
| `osm:street:way/3453385` | Moltkestraße | mentioned | – | nein | …49 Verkehrszeichenbrücke B10 / Ausfahrt B 36 J06-403 2 50 Verkehrszeichenbrücke Moltkestraße J07-401 2,2 51 Fußgängerbrücke Fußgängerbrücke Knielinger Allee ü.d. Adenauerring J08-0… | |
| `osm:street:way/3454179` | Adenauerring | mentioned | context | nein | … H07-03 2,0 bis 2,4 -- 5 of 15 -- 38 Verkehrszeichenbrücke VZB Adenauerring / Kurze Allee H09-401 2,2 39 Fußgängerbrücke Fußgängerbrücke ü.d. Adenauerring i.Z.d. L… | c |
| `osm:street:way/3454244` | Knielinger Allee | mentioned | – | nein | …aße (K9651) H05-01 2,3 37 Straßenbrücke Fußgängerunterführung Franz-Lust-Straße Knielinger Allee (Nordbahn) H07-03 2,0 bis 2,4 -- 5 of 15 -- 38 Verkehrszeichenbrücke VZB Adenauerri… | |
| `osm:street:way/3454808` | Karlstraße | mentioned | – | nein | …g - Entenfang K07-101 1 33 Tunnel Straßenbrücke ü.d. Kriegsstraße (B 10) i.Z.d. Karlstraße K09-05 1 34 Fußgängerbrücke südl Fußgängerbrücke ü.d. Kriegsstraße (B 10) i.Z.d. Ritterst… | |
| `osm:street:way/3527459` | Franz-Lust-Straße | mentioned | – | nein | …hn i.Z.d. Rheinstraße (K9651) H05-01 2,3 37 Straßenbrücke Fußgängerunterführung Franz-Lust-Straße Knielinger Allee (Nordbahn) H07-03 2,0 bis 2,4 -- 5 of 15 -- 38 Verkehrszeichenbrü… | |
| `osm:street:way/3527660` | Rheinstraße | mentioned | – | nein | …(Becken VI) H03-03 2,4 36 Straßenbrücke Straßenbrücke über die Hardtbahn i.Z.d. Rheinstraße (K9651) H05-01 2,3 37 Straßenbrücke Fußgängerunterführung Franz-Lust-Straße Knielinger A… | |
| `osm:street:way/3527947` | Waldhornstraße | mentioned | – | nein | …s 2,9 32 Stützwand Stützwand Esplanade K10-201 2,5 33 Verkehrszeichenbrücke VZB Waldhornstraße K10-406 2,8 -- 11 of 15 -- 34 Verkehrszeichenbrücke VZB Ludwig-Erhard-Allee Station 1… | |
| `osm:street:way/3527994` | Zeppelinstraße | mentioned | – | nein | …mersheimer Straße K06-04 2 72 Fußgängerbrücke Fußgängersteg ü.d. Alb nördl. der Zeppelinstraße K06-08 2,3 73 Fußgängerbrücke Fußgängerbrücke ü.d. Alb beim Mühlburger Feld K06-09 2 … | |
| `osm:street:way/3528459` | Honsellstraße | mentioned | context | nein | ….d. Brückenstraße (L 604) H14-01 1 23 Gleisbrücke Bahnbrücke ü. d. Alb i. Z. d. Honsellstraße (KVVH) J05-02 1,3 24 sonstiges Bauwerk Treppenturm an der Fußgängerbrücke Kurzheckweg … | c |
| `osm:street:way/3530513` | Südtangente | mentioned | context | nein | …und Radwegbrücke ü.d. Alb südl der Blohnstr K06-23 1,9 34 Verkehrszeichenbrücke Südtangente FR Osten bei Ausfahrt Westbhf. K06-405 1,8 35 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d… | c |
| `osm:street:way/3530520` | Ettlinger Allee | mentioned | context | nein | …iertheim STW L09-201 2,3 bis 2,4 148 Verkehrszeichenbrücke Ettlinger Straße vor Ettlinger Allee L09-401 2,1 149 sonstiges MASTEN Ettlinger Straße vor der Poststraße L09-402 2,1 150… | c |
| `osm:street:way/3530521` | Herrenalber Straße | mentioned | – | nein | …Alb i.Z. d. Burbacher Straße O09-06 2,8 75 Fußgängerbrücke Fußgängerbrücke ü.d. Herrenalber Straße bei der Battstraße O10-01 1,7 bis 2,9 76 Stützwand Stützmauer im Bereich Hohenwet… | |
| `osm:street:way/3531546` | Frauenhäusleweg | mentioned | – | nein | …tadtbahn KA - Wörth, Brücke ü.d. Alb G04-10 2 20 Lärmschutzwand Sichtschutzwand Frauenhäusleweg in Knielingen G04-102 2,1 21 Lärmschutzwand Lärmschutzwand an der B36 zw. Siemansall… | |
| `osm:street:way/3531770` | Michelinstraße | mentioned | – | nein | …rbrücke ü.d. Alb beim Mühlburger Feld K06-09 2 74 Lärmschutzwand Lärmschutzwand Michelinstraße im Bereich Entenfang K06-103 2 75 Lärmschutzwand LSW B10 Entenfang K06-104 1,0 bis 2,… | |
| `osm:street:way/3533241` | Poststraße | mentioned | – | nein | …e vor Ettlinger Allee L09-401 2,1 149 sonstiges MASTEN Ettlinger Straße vor der Poststraße L09-402 2,1 150 Verkehrszeichenbrücke VZB Ettlingerstr /Luisenstr L09-403 2,3 151 Straßen… | |
| `osm:street:way/3533311` | Breite Straße | mentioned | – | nein | …hnhof Rahmen L09-09 1,6 bis 2,3 147 Stützwand Stützwand und Treppenanlage i.d. 'Breite Straße' in Beiertheim STW L09-201 2,3 bis 2,4 148 Verkehrszeichenbrücke Ettlinger Straße vor … | |
| `osm:street:way/3533997` | Ritterstraße | mentioned | – | nein | …09-05 1 34 Fußgängerbrücke südl Fußgängerbrücke ü.d. Kriegsstraße (B 10) i.Z.d. Ritterstraße K09-07 1,1 35 Verkehrszeichenbrücke VZB Ludwig-Erhard-Allee Station 1670 (B10) K10-409 … | |
| `osm:street:way/3577478` | Eisenlohrstraße | mentioned | – | nein | …leinere Fußgängerbrücken. Bild 1 Vogesenbrücke von Osten Bild 2 Fußgängerbrücke Eisenlohrstraße -- 8 of 35 -- Tiefbauamt \| 9 Abbildung 3 Ingenieurbauwerke der Stadt Karlsruhe und … | |
| `osm:street:way/3619295` | Daxlander Straße | mentioned | – | nein | …ee K03-02 2,8 23 Straßenbrücke Ludwig-Dürr-Brücke Straßenbrücke ü.d. Alb i.Z.d. Daxlander Straße alter Teil K04-02 2,2 bis 2,7 24 Straßenbrücke Brücke ü.d. Alb i.Z.d. Verbindungswe… | |
| `osm:street:way/3631458` | Silcherstraße | mentioned | – | nein | …eil K04-02 2,2 bis 2,7 24 Straßenbrücke Brücke ü.d. Alb i.Z.d. Verbindungsweges Silcherstraße K05-03 2,9 25 Fußgängerbrücke Fußgängerbrücke ü.d. Alb beim Thomaswehr K05-09 2,9 26 S… | |
| `osm:street:way/3665668` | Nürnberger Straße | mentioned | – | nein | …sberg' 37 in Durlach L15-217 1,1 55 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d. Nürnberger Straße M09-03 1,3 56 Lärmschutzwand Lärmschutzwand im Zuge der Südtangente im Bereich ( B… | |
| `osm:street:way/3665734` | Weiherfeldstraße | mentioned | – | nein | …9-04 2,3 169 Straßenbrücke Stephanienbadbrücke - Straßenbrücke ü.d. Alb i. Z.d. Weiherfeldstraße (BW 38) M09-05 2,2 170 Straßenbrücke Dr.-Friedrich-Kappes-Brücke - Fußgängerbrücke … | |
| `osm:street:way/3665750` | Petergraben | mentioned | – | nein | ….Z.d. Litzenhardtstraße (BW 34) M08-02 2,2 163 Straßenbrücke Feldwegbrücke ü.d. Petergraben i.Z.d. Lohwiesenweges M08-05 2,0 bis 2,3 164 Straßen-UF Unterführung d. Litzenhardtstraß… | |
| `osm:street:way/37301157` | Hohenwettersbacher Straße | mentioned | – | nein | …n Grünwettersbach nördl. d. Bachgasse P14-06 1,9 64 Stützwand Stützmauer an der Hohenwettersbacher Straße zwischen ' Löhl und Am Berg ' P14-201 1,9 65 Stützwand Stützmauer (Evergre… | |
| `osm:street:way/3788446` | Schwetzinger Straße | mentioned | – | nein | …F14-02 2,2 14 Gleisbrücke Stadtbahnbrücke über den Pfinzentlastungskanal i.Z.d. Schwetzinger Straße F14-05 2,2 15 Wirtschaftswegbrücke Wirtschaftswegbrücke ü.d. Weidgraben im Gewan… | |
| `osm:street:way/3788451` | Reitschulschlag | mentioned | – | nein | …der Jägerhausstraße F13-03 2,1 10 Fußgänger-UF Geh- und Radwegunterführung beim Reitschulschlag F13-06 2 11 Lärmschutzwand Lärmschutzwand a.d. DB Strecke KA-MA BA 3 LSW in Hagsfeld… | |
| `osm:street:way/3924780` | Hubstraße | mentioned | context | nein | …ann Lenzenhub K14-01 2,4 109 Straßenbrücke Straßenbrücke ü.d. Bundesbahn i.Z.d. Hubstraße K14-04 2,4 110 Straßenbrücke Straßenbrücke ü.d. Pfinz i.Z.d. Hubstraße K14-06 2,2 111 Lärm… | c |
| `osm:street:way/3959178` | Bannwaldallee | mentioned | – | nein | …40 Stützwand STW Oberausstr K17-206 1,9 41 Fußgängerbrücke Fußgängerbrücke ü.d. Bannwaldallee, K 9657 bei der Junker-und-Ruih-Straße (BW 23a) L07-03 1,9 42 Durchlass Verdolung des … | |
| `osm:street:way/3959198` | Martinstraße | mentioned | – | nein | …n M07-405 2,2 161 Fußgängerbrücke Fußgängerbrücke ü.d. Malscher Landgraben b.d. Martinstraße M08-01 2 162 Straßenbrücke Bulacher Brücke Straßenbrücke ü.d. Alb i.Z.d. Litzenhardtstr… | |
| `osm:street:way/4059004` | Zähringerstraße | mentioned | – | nein | …e K08-404 2,8 31 Fußgängerbrücke Fußgängerbrücke ü.d. Fritz-Erler-Straße i.Z.d. Zähringerstraße Rampe Ost K10-02 2,0 bis 2,9 32 Stützwand Stützwand Esplanade K10-201 2,5 33 Verkehr… | |
| `osm:street:way/4060686` | Weiherfeldbrücke | mentioned | – | nein | …hrt zu den Parkplätzen) (BW 53) M09-12 2 174 Fußgängerbrücke Fußgängerrampe zur Weiherfeldbrücke (BW 44a) M09-16 2,3 175 Straßenbrücke Überführung der Südtangente ü.d. Alb (BW 48) … | |
| `osm:street:way/4189373` | Battstraße | mentioned | – | nein | …e O09-06 2,8 75 Fußgängerbrücke Fußgängerbrücke ü.d. Herrenalber Straße bei der Battstraße O10-01 1,7 bis 2,9 76 Stützwand Stützmauer im Bereich Hohenwettersbacher Straße P14-202 2… | |
| `osm:street:way/4194314` | Burbacher Straße | mentioned | – | nein | …benhardter Weges O09-01 2,5 74 Fußgängerbrücke Fußgängerbrücke ü.d. Alb i.Z. d. Burbacher Straße O09-06 2,8 75 Fußgängerbrücke Fußgängerbrücke ü.d. Herrenalber Straße bei der Batts… | |
| `osm:street:way/4197266` | Eggensteiner Straße | mentioned | – | nein | …igung G03-201 1,7 14 Straßenbrücke Burgaubrücke - Straßenbrücke ü.d. Alb i.Z.d. Eggensteiner Straße G04-02 1,9 15 Stützwand Hochwasserschutzwand Sängerhalle in Knielingen G04-202 1… | |
| `osm:street:way/4210179` | Litzenhardtstraße | mentioned | context | nein | …straße M08-01 2 162 Straßenbrücke Bulacher Brücke Straßenbrücke ü.d. Alb i.Z.d. Litzenhardtstraße (BW 34) M08-02 2,2 163 Straßenbrücke Feldwegbrücke ü.d. Petergraben i.Z.d. Lohwies… | c |
| `osm:street:way/4211925` | Kurzheckweg | mentioned | – | nein | …traße (KVVH) J05-02 1,3 24 sonstiges Bauwerk Treppenturm an der Fußgängerbrücke Kurzheckweg im Bereich Honsellstr J05-07 1 25 Stützwand Hochwasserschutzwand entlang der nördl. Ufer… | |
| `osm:street:way/4212444` | Siemensallee | mentioned | – | nein | …Gewann Litzelau H05-05 2,7 12 Straßenbrücke Straßenbrücke ü.d. Hardtbahn i.Z.d. Siemensallee (nördl. Teil) H06-01 2,7 13 Fußgängerbrücke Fußgängerbrücke zur August - Bebel - Straße… | |
| `osm:street:way/4212900` | Neckarplatz | mentioned | – | nein | …M08-203 1,8 54 Straßenbrücke Wirtschaftswegüberführung ü.d. Rangierbahnhof beim Neckarplatz (BW 45) M09-17 1,9 55 Stützwand Stützwand entlang Geh -Radweg Weiherfeldstr M09-203 1,8 … | |
| `osm:street:way/4213080` | Vogesenbrücke | mentioned | context | nein | …ere Teilbauwerke aufgeteilt sind. Dazu gehören sowohl Großbrücken, wie etwa die Vogesenbrücke, als auch kleinere Fußgängerbrücken. Bild 1 Vogesenbrücke von Osten Bild 2 Fußgängerbr… | c |
| `osm:street:way/4229806` | Rheinhafenstraße | mentioned | context | nein | …in Grötzingen K16-204 1,3 45 Fußgängerbrücke Fußgängerbrücke ü.d. B 36 zwischen Rheinhafenstraße und Lindenallee L05-01 1,1 46 Verkehrszeichenbrücke VZB Südtangente (6) L07-403 1,1… | c |
| `osm:street:way/4229859` | Carl-Metz Straße | mentioned | – | nein | … 3,1 4 Straßenbrücke Stadt Karlsruhe 6916-514 Vogesenbrücke -Straßenbrücke ü.d. Carl-Metz Straße/ DB/ Listst. und B 10 i.Z.d. Michelinstr K06-02 1 K KG1 3 5 Lärmschutzwand Stadt Ka… | |
| `osm:street:way/4229883` | Rolandplatz | mentioned | – | nein | …ßgängerbrücke Stadt Karlsruhe -7016 Fußgängersteg ü.d. Malscher Landgraben beim Rolandplatz M07-08 M KG1 3 15 Fußgängerbrücke Stadt Karlsruhe -7016 Oberwaldstadion-Brücke - Fußgäng… | |
| `osm:street:way/4230597` | Ostring | mentioned | – | nein | …rring vor dem Durlacher Tor J10-401 2,1 55 Fußgängerbrücke Fußgängerbrücke ü.d. Ostring bei der Forststraße J12-01 2,4 56 Straßenbrücke Straßenbrücke über die Pfinz i.Z.d Straße ' … | |
| `osm:street:way/4231286` | Wolfartsweierer Straße | mentioned | context | nein | …ootskanal im Stadtgarten (südl.) L09-06 1,7 47 Stützwand Stützmauer entlang der Wolfartsweierer Straße im Bereich der Wolfartsweierer Brücke L11-202 1,7 48 Fußgänger-UF GESCHLOSSEN… | c |
| `osm:street:way/4231679` | Pforzheimer Straße | mentioned | – | nein | …0) K10-409 1 -- 3 of 15 -- 36 Straßenbrücke Straßenbrücke über die Pfinz i.Z.d. Pforzheimer Straße K14-08 1,2 37 Stützwand Stützmauer entlang der Rampe zum Bahnhof Durlach im Zuge … | |
| `osm:street:way/4232342` | Durlacher Allee | mentioned | context | nein | …) K11-303 2,4 99 Straßenbrücke Straßenbrücke ü.d. Hagsfelder Gütergleise i.Z.d. Durlacher Allee K12-03 1,9 bis 2,3 100 Verkehrszeichenbrücke Durlacher Allee vor Weinweg K12-401 2,4… | c |
| `osm:street:way/4232849` | Ettlinger Straße | mentioned | context | nein | …-102 2,2 bis 2,3 144 Fußgänger-UF Fußgängerunterführung Tiergartenweg unter der Ettlinger Straße L09-01 1,6 bis 2,3 145 Fußgängerbrücke Karl-Birkmann-Brücke Fußgängerbrücke Tiergar… | c |
| `osm:street:way/4238462` | Albert-Schweitzer-Straße | mentioned | – | nein | …ZB Südtangente (11) F03-401 1 5 Fußgängerbrücke Fußgängerbrücke ü.d. L 604 b.d. Albert-Schweitzer-Straße F12-01 1 6 Stützwand Stützmauer Evergreen Raumgitterwand (westl F13-07) F13… | |
| `osm:street:way/4238677` | Beuthener Straße | mentioned | – | nein | …. Waldeckstraße G13-04 2 26 Wirtschaftswegbrücke Wirtschaftswegbrücke West ü.d. Beuthener Straße G13-05 1,9 bis 2,4 27 Fußgänger-UF Fuß- und Radwegunterführung zw. Baug. Geroldsäck… | |
| `osm:street:way/4238698` | An der Bahn | mentioned | – | nein | …ker u. Hagsfeld G13-09 2,2 28 Lärmschutzwand Lärmschutzwand im Zuge der Straße 'An der Bahn' '1b' G13-102 2,2 29 Lärmschutzwand Lärmschutzwand zw. Waldeck u. Beuthener Str '4' G13-… | |
| `osm:street:way/4238699` | Waldeckstraße | mentioned | context | nein | …mann-Str Rampe G07-203 1,7 18 Lärmschutzwand LSW auf vorhandenem Lärmschutzwall Waldeckstraße Nr. 46 G13-103 1,7 19 Gleisbrücke Überbau der Stadtbahnüberführung Geroldsäcker G13-11… | c |
| `osm:street:way/4238714` | Bruchsaler Straße | mentioned | – | nein | …g der Neubrunnenstraße H13-101 2,4 42 Lärmschutzwand Lärmschutzwand entlang der Bruchsaler Straße zw. Weglangstr./ Waldeckstraße in Hagsfeld H13-102 2,3 43 Fußgängerbrücke Fußgänge… | |
| `osm:street:way/4242913` | Kiefernweg | mentioned | – | nein | …en E07-204 1,8 3 Lärmschutzwand Lärmschutzwand Linkenheimer Landstraße zwischen Kiefernweg und Moldaustraße bei Neureut E09-101 1,6 4 Lärmschutzwand Lärmschutzwand im Zuge der Link… | |
| `osm:street:way/4243070` | Moldaustraße | mentioned | – | nein | …3 Lärmschutzwand Lärmschutzwand Linkenheimer Landstraße zwischen Kiefernweg und Moldaustraße bei Neureut E09-101 1,6 4 Lärmschutzwand Lärmschutzwand im Zuge der Linkenheimer Landst… | |
| `osm:street:way/4248188` | Forststraße | mentioned | – | nein | …rlacher Tor J10-401 2,1 55 Fußgängerbrücke Fußgängerbrücke ü.d. Ostring bei der Forststraße J12-01 2,4 56 Straßenbrücke Straßenbrücke über die Pfinz i.Z.d Straße ' Am Storrenacker … | |
| `osm:street:way/4257436` | Am Berg | mentioned | – | nein | …,9 64 Stützwand Stützmauer an der Hohenwettersbacher Straße zwischen ' Löhl und Am Berg ' P14-201 1,9 65 Stützwand Stützmauer (Evergreen Raumgitterwand ),sowie Anbau Wandscheibe im… | |
| `osm:street:way/4257451` | Pfeilerweg | mentioned | – | nein | …zwand Stützmauer (Evergreen Raumgitterwand ),sowie Anbau Wandscheibe im Bereich Pfeilerweg Q14-202 1,7 -- 2 of 15 -- Bauwerke mit der Benotung 1,0 bis 1,4 TYP BESCHREIBUNG BWNR_Ne … | |
| `osm:street:way/4267670` | Lindenallee | mentioned | – | nein | … 1,3 45 Fußgängerbrücke Fußgängerbrücke ü.d. B 36 zwischen Rheinhafenstraße und Lindenallee L05-01 1,1 46 Verkehrszeichenbrücke VZB Südtangente (6) L07-403 1,1 47 Verkehrszeichenbr… | |
| `osm:street:way/4267944` | Esperantobrücke | mentioned | – | nein | …erbrücke Fußgängerbrücke über die K 9657 (BW25a) L07-04 2,2 135 Fußgängerbrücke Esperantobrücke - Fußgängerbrücke ü.d. Pulverhausstraße beim Schwimmschulweg L07-05 2,3 136 Fußgänge… | |
| `osm:street:way/4268084` | Wilhelm-Leuschner-Straße | mentioned | – | nein | …d. Bahnlinie KA-Rastatt N07-02 2,4 187 Straßenbrücke Überführung der L 605 ü.d. Wilhelm-Leuschner-Straße N07-04 2,4 188 Fußgängerbrücke Fußgängersteg ü.d. Oberholzgraben im Gewann … | |
| `osm:street:way/4268087` | Otto-Wels-Straße | mentioned | – | nein | …rhausstraße beim Schwimmschulweg L07-05 2,3 136 Fußgängerbrücke Fußgängerbrücke Otto-Wels-Straße ü.d. Pulverhausstraße L07-06 2,4 137 Fußgängerbrücke Fußgängerbrücke ü.d. Alb (BW 2… | |
| `osm:street:way/4271469` | Schwimmschulweg | mentioned | – | nein | …35 Fußgängerbrücke Esperantobrücke - Fußgängerbrücke ü.d. Pulverhausstraße beim Schwimmschulweg L07-05 2,3 136 Fußgängerbrücke Fußgängerbrücke Otto-Wels-Straße ü.d. Pulverhausstraß… | |
| `osm:street:way/4295675` | An der Wässerung | mentioned | – | nein | …-01 2,2 4 Wirtschaftswegbrücke Wirtschaftswegbrücke ü.d. Hauptsammelkanal i.Z. 'An der Wässerung' E06-01 2,4 5 Fußgängerbrücke Kirchfeldbrücke - Fußgängerbrücke ü.d. Linkenheimer L… | |
| `osm:street:way/4295676` | Welschneureuter Straße | mentioned | – | nein | …er Graben' Gemarkungsgrenze Eggenstein C07-02 2,7 2 Stützwand Stützmauer an der Welschneureuter Straße in Neureut E07-201 2,7 3 Stützwand Stützmauer Welschneureuter Straße - Kirchf… | |
| `osm:street:way/4295687` | Linkenheimer Landstraße | mentioned | context | nein | …tzwand Stützwand K9658 - Grasgärten E07-204 1,8 3 Lärmschutzwand Lärmschutzwand Linkenheimer Landstraße zwischen Kiefernweg und Moldaustraße bei Neureut E09-101 1,6 4 Lärmschutzwan… | c |
| `osm:street:way/4297828` | Am Storrenacker | mentioned | – | nein | …tstraße J12-01 2,4 56 Straßenbrücke Straßenbrücke über die Pfinz i.Z.d Straße ' Am Storrenacker ' J14-04 2,3 57 Straßenbrücke Straßenbrücke ü.d. Beungraben in Durlach i.Z.d. Alte W… | |
| `osm:street:way/4300333` | Durmersheimer Straße | mentioned | – | nein | ….Z.d. Liststraße BW 9 K06-03 2,4 71 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d. Durmersheimer Straße K06-04 2 72 Fußgängerbrücke Fußgängersteg ü.d. Alb nördl. der Zeppelinstraße K0… | |
| `osm:street:way/4300411` | Appenmühlstraße | mentioned | – | nein | …ner Straße K05-04 2,2 64 Fußgängerbrücke Wegbrücke ü.d. Alb i.Z.d. verlängerten Appenmühlstraße K05-05 2,1 65 Fußgängerbrücke Fußgängersteg ü.d. Alb westlich der Appenmühle K05-06 … | |
| `osm:street:way/4300820` | Besselstraße | mentioned | – | nein | …raße ) K05-07 2,2 67 Fußgängerbrücke Fußgängerbrücke ü.d. Rheinhafenstraße b.d. Besselstraße K05-08 1,0 bis 2,4 68 Stützwand Stützwand Maria-Hilf-Kapelle K05-202 2,3 69 Straßenbrüc… | |
| `osm:street:way/4300822` | Kopernikusstraße | mentioned | – | nein | …2 66 Fußgängerbrücke Fußgängersteg ü.d. Alb westlich der Eckener Brücke ( verl. Kopernikusstraße ) K05-07 2,2 67 Fußgängerbrücke Fußgängerbrücke ü.d. Rheinhafenstraße b.d. Besselst… | |
| `osm:street:way/4301144` | Sengestraße | mentioned | – | nein | …ngen G04-09 2,8 7 Stützwand Treppenanlage mit Stützmauer im Bereich Haltestelle Sengestraße (Nordbahn) Stützwand für Treppe G07-201 1,0 bis 2,5 8 Lärmschutzwand Lärmschutzwand zw. … | |
| `osm:street:way/4301837` | Brückenstraße | mentioned | – | nein | …rl. Neubrunnenstr. H13-105 1,2 22 Straßenbrücke Straßenbrücke ü.d. Pfinz i.Z.d. Brückenstraße (L 604) H14-01 1 23 Gleisbrücke Bahnbrücke ü. d. Alb i. Z. d. Honsellstraße (KVVH) J05… | |
| `osm:street:way/4307741` | Kirchfeldstraße | mentioned | – | nein | …r Straße in Neureut E07-201 2,7 3 Stützwand Stützmauer Welschneureuter Straße - Kirchfeldstraße E07-203 2,7 4 Straßenbrücke Überführung d. L 604 über d. L 560 im Bereich der Waldst… | |
| `osm:street:way/4319514` | Neureuter Straße | mentioned | – | nein | …ngersteg ü.d. Alte Bach in Hagsfeld G14-01 1,2 19 Lärmschutzwand Lärmschutzwand Neureuter Straße B 36 Seydlitzstraße H06-101 1,1 20 Fußgängerbrücke Fußgängersteg ü.d. Alten Bach in… | |
| `osm:street:way/4323105` | Lachenweg | mentioned | – | nein | …Hauptstrecke KA-Mannheim F13-07 1,9 7 Straßenbrücke Fuß- und Radwegunterführung Lachenweg Rampe W F13-08 1,7 bis 1,8 10 Lärmschutzwand Lärmschutzwand a.d. DB Strecke KA-MA BA 5 LSW… | |
| `osm:street:way/4324130` | Rittnertstraße | mentioned | – | nein | …M14-201 2,0 bis 2,2 184 Straßenbrücke Straßenbrücke beim Eisenhafengrund i.Z.d. Rittnertstraße (K 9654) M16-01 2,2 185 Straßenbrücke Feldwegbrücke ü.d. Malscher Landgraben beim Gut… | |
| `osm:street:way/4330220` | Badener Str. | mentioned | – | nein | …ichenbrücke VZB Südtangente (2) L10-403 1,1 53 Stützwand Stützmauer im Zuge der Badener Str. Nr. 39-41 in Durlach L15-203 1,1 54 Stützwand Stützmauer 'Auf dem Guggelensberg' 37 in … | |
| `osm:street:way/4392977` | am Viehweg | mentioned | – | nein | …ion 4+410 ) H14-02 2 44 Straßenbrücke Straßenbrücke ü.d. Gießbach i.Z.d. Straße am Viehweg H16-01 2,2 45 Wirtschaftswegbrücke Wirtschaftswegbrücke ü.d. Giesbach im Gewann Brennenwi… | |
| `osm:street:way/4403596` | am Friedhof | mentioned | – | nein | …nd Sängerhalle in Knielingen G04-202 1,7 16 Fußgängerbrücke Fußgängerbrücke B36 am Friedhof (Nordweststadt) G06-01 1,8 17 Stützwand STW Friedrich-Naumann-Str Rampe G07-203 1,7 18 L… | |
| `osm:street:way/4403836` | Alte Weingartener Straße | mentioned | context | nein | …Wall J06-101 1 28 Straßenbrücke Straßenbrücke ü.d. Pfinzentlastungskanal i.Z.d. Alte Weingartener Straße J15-03 1,4 29 Fußgängerbrücke Bedienungssteg für das Auslaufbauwerk beim Rh… | c |
| `osm:street:way/4404547` | Fünfzig Morgen | mentioned | context | nein | ….020-0.177 N14-203 1,7 62 Stützwand Stützmauer im Birkenwäldle 1 im Baugebiet _ Fünfzig Morgen _ in Hohenwettersbach O15-203 1,8 63 Fußgängerbrücke Fußgängersteg ü.d. Wettersbach i… | c |
| `osm:street:way/4416077` | Paula Modersohn Straße | mentioned | – | nein | ….Z.d. Kieselweges (BW 61) M12-07 2 183 Stützwand Stützmauer und Treppenanlage ' Paula Modersohn Straße ' STW M14-201 2,0 bis 2,2 184 Straßenbrücke Straßenbrücke beim Eisenhafengrun… | |
| `osm:street:way/4417924` | Blohnstraße | mentioned | – | nein | …. Alb beim Thomaswehr K05-09 2,9 26 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d. Blohnstraße K06-05 2,8 27 Straßenbrücke Zeppelinbrücke - Straßenbrücke ü.d. Alb i.Z.d. Zeppelinstraß… | |
| `osm:street:way/4417955` | Liststraße | mentioned | – | nein | …in /Durmersheim. Str. K06-01 2,3 70 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d. Liststraße BW 9 K06-03 2,4 71 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d. Durmersheimer Straße K06-0… | |
| `osm:street:way/4424045` | Hagsfelder Allee | mentioned | – | nein | …engarten J10-02 2,1 53 Fußgängerbrücke Fußgängerbrücke ü.d. Adenauerring i.Z.d. Hagsfelder Allee J10-03 2,3 54 Verkehrszeichenbrücke Adenauerring vor dem Durlacher Tor J10-401 2,1 … | |
| `osm:street:way/4428514` | Grötzinger Straße | mentioned | – | nein | …rtsweierer Brücke L11-202 1,7 48 Fußgänger-UF GESCHLOSSEN Fußgängerunterführung Grötzinger Straße b.d. Endhaltestelle Durlach L15-01 1,8 49 Stützwand STW i. B. Berhard-Lichtenberg-… | |
| `osm:street:way/4437000` | Kirchaubrücke | mentioned | – | nein | …/ Mannheim i.Z.d. Verbindungsstraße Waldstadt/Büchig F13-05 2,8 6 Straßenbrücke Kirchaubrücke über die Alb in Knielingen G04-09 2,8 7 Stützwand Treppenanlage mit Stützmauer im Bere… | |
| `osm:street:way/4537184` | Hermann-Schneider Allee | mentioned | – | nein | …1-02 2,5 22 Straßenbrücke Rappenwörtbrücke Straßenbrücke ü.d. Altrhein i.Z. der Hermann-Schneider Allee K03-02 2,8 23 Straßenbrücke Ludwig-Dürr-Brücke Straßenbrücke ü.d. Alb i.Z.d.… | |
| `osm:street:way/4550810` | Burgaubrücke | mentioned | – | nein | …ützwand Hochwasserwand bei der Schützenvereinigung G03-201 1,7 14 Straßenbrücke Burgaubrücke - Straßenbrücke ü.d. Alb i.Z.d. Eggensteiner Straße G04-02 1,9 15 Stützwand Hochwassers… | |
| `osm:street:way/4626821` | Jägerhausstraße | mentioned | – | nein | …ußgängerbrücke Fußgängerbrücke ü. d. L 560 i.d. Waldstadt-Feldlage nördlich der Jägerhausstraße F13-03 2,1 10 Fußgänger-UF Geh- und Radwegunterführung beim Reitschulschlag F13-06 2… | |
| `osm:street:way/4818835` | Hoffstr. | mentioned | – | nein | …hafen J06-404 1,8 27 Lärmschutzwand Lärmschutzwand zw. Südl. Hildapromenade und Hoffstr. Straßenbahn Nordstadt J08-101 1,8 28 Durchlass Durchlaß beim 'Grünen Wasser i.Z. des Waidwe… | |
| `osm:street:way/4819920` | Scheibenhardter Weg | mentioned | – | nein | …206 Fußgängerbrücke Fußgängersteg ü.d. Alb i.Z.d. Scheibenhardter Weges O09-04 2,3 207 Fußgängerbrücke Fußgängersteg ü.d. Reiherbach beim Albwehr Sche… | |
| `osm:street:way/56215354` | Auf dem Guggelensberg | mentioned | – | nein | …Zuge der Badener Str. Nr. 39-41 in Durlach L15-203 1,1 54 Stützwand Stützmauer 'Auf dem Guggelensberg' 37 in Durlach L15-217 1,1 55 Straßenbrücke Straßenbrücke ü.d. Alb i.Z.d. Nürn… | |
| `osm:street:way/98296215` | Rüppurrer Straße | mentioned | – | nein | …serwerkstraße über die Südtangente L10-04 1,2 bis 2,0 152 Verkehrszeichenbrücke Rüppurrer Straße bei Hausnr. 130 L10-401 2,3 153 Stützwand EVERGREEN Raumgitter Stützwand im Bereich… | |
| `osm:street:way/99343313` | Elfmorgenbruchstraße | mentioned | – | nein | …rücke Durlacher Allee vor Weinweg K12-401 2,4 101 Verkehrszeichenbrücke Weinweg-Elfmorgenbruchstraße K12-402 2,2 102 Verkehrszeichenbrücke Elfmorgenbruchstraße / Weinweg K12-403 2,… | |

Fehlend: 

## 54316 — Ankauf von Kunstwerken für die Kunstsammlung der Ortsverwaltung Grötzingen

Beschlussvorlage, 2026-03-09. [papers/54316.json](../../../docs/papers/54316.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/151345444` | Kunstfachwerk N6 | mentioned | context | nein | …arlsruhe) verwaltet wird. 3. Rahmenbedingungen für Ausstellungen in der Galerie Kunstfachwerk N6 Die ausstellenden Künstlerinnen und Künstler erhalten vor den Ausstellungen stets d… | c |
| `osm:poi:way/224089407` | Kunstmuseum Karlsruhe | mentioned | context | nein | …geeigneten Lagerflächen im Ort, sodass die Kunstsammlung der Ortsverwaltung vom Kunstmuseum Karlsruhe (ehemals Städtische Galerie Karlsruhe) verwaltet wird. 3. Rahmenbedingungen fü… | c |

Fehlend: 

## 54321 — Parkraumbewirtschaftung an Schulen und Verwaltungsgebäuden, Erhöhung der Stellplatzmiete

Beschlussvorlage, 2026-03-02. [papers/54321.json](../../../docs/papers/54321.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:node/5209403297:10` | Ernst-Frey-Straße 10 | mentioned | affected | ja | …,00 €/Monat pro Stellplatz und für die Tiefgaragenplätze am Verwaltungsgebäude „Ernst-Frey- Straße 10“ von derzeit 50,00 € auf 60,00 €/Monat pro Stellplatz ab dem 1. Januar 2027. F… | a |

Fehlend: 

## 54336 — Abfallwirtschaftskonzept der Stadt Karlsruhe 2026

Beschlussvorlage, 2026-04-01. [papers/54336.json](../../../docs/papers/54336.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:way/1287442977:2` | Rudolf-Link-Straße 2 | mentioned | context | nein | … x Laub- sack x Daxlanden Fettweisstraße Kein E-Schrott x Laub- sack x Palmbach Rudolf-Link-Straße 2 Kein E-Schrott x Laub- sack x Hagsfeld Schäferstraße Kein E-Schrott x Laub- sac… | c |
| `osm:address:way/182063638:63` | Alte Weingartener Straße 63 | mentioned | context | nein | …eckenstraße 1 x x x x x x x x Durlach Maybachstraße 10 b x x x x x Laub- sack x Alte Weingartener Straße 63 Kein E-Schrott x Laub- sack x Daxlanden Fettweisstraße Kein E-Schrott x … | c |
| `osm:address:way/23193942:10b` | Maybachstraße 10 b | mentioned | context | nein | …ische Haushaltsgroßgeräte können an den beiden großen Wertstoffstationen in der Maybachstraße 10 b und in der Nordbeckenstraße 1 abgegeben werden. Elektrokleingeräte können zu alle… | c |
| `osm:address:way/347303821:11` | An der Wässerung 11 | mentioned | context | nein | …Maybachstraße 10 a, Schadstoffannahmestelle: Einsammeln, Befördern und Lagern  An der Wässerung 11, Kompostierungsanlage Knielingen: Lagern, Behandeln und Verwerten  Herdweg 2, K… | c |
| `osm:address:way/582583585:10a` | Maybachstraße 10 a | mentioned | context | nein | …lieferter Sperrmüll .................. 40 Abbildung 23: Schadstoffannahmestelle Maybachstraße 10 a ............................................... 41 Abbildung 24: Schadstoffmobil … | c |
| `osm:address:way/90408362:1` | Nordbeckenstraße 1 | mentioned | context | nein | …en an den beiden großen Wertstoffstationen in der Maybachstraße 10 b und in der Nordbeckenstraße 1 abgegeben werden. Elektrokleingeräte können zu allen Wertstoffstationen gebracht … | c |
| `osm:street:way/4525768` | Herdweg 2 | mentioned | context | nein | …ässerung 11, Kompostierungsanlage Knielingen: Lagern, Behandeln und Verwerten  Herdweg 2, Kompostierungsanlage Grötzingen: Lagern, Behandeln und Verwerten Im Jahr 2021 erhielt das… | c |
| `osm:street:way/121667708` | Ottostraße 21 | mentioned | affected | ja | …Neubau Sozial- gebäude mit Kantine Sanierung Verwaltungsgebäude Verkehrskonzept Ottostraße 21 Reihenhäuser Ottostraße 23-29 Werkstatt, Pflege-/Waschhalle -- 6 of 18 -- 30.04.2026 \… | a |
| `osm:street:way/121667708` | Ottostraße 23-29 | mentioned | affected | ja | …Neubau Sozial- gebäude mit Kantine Sanierung Verwaltungsgebäude Verkehrskonzept Ottostraße 21 Reihenhäuser Ottostraße 23-29 Werkstatt, Pflege-/Waschhalle -- 6 of 18 -- 30.04.2026 \… | a |
| `osm:poi:node/25242218` | Karlsruhe West | mentioned | context | nein | …5 Quelle: www.hdg-maulbronn.de -- 47 of 81 -- 48 6.4.1 Deponie West Die Deponie Karlsruhe West wird vom Eigenbetrieb Team Sauberes Karlsruhe betrieben und liegt zwischen dem Stadtk… | c |
| `osm:poi:node/2574283611` | Dammerstock | mentioned | context | nein | …eim-Bulach 7.089 Rüppurr 10.770 Südstadt 19.742 Südweststadt 20.656 Weiherfeld- Dammerstock 5.810 Bergdörfer Grünwettersbach 3.970 Hohenwettersbach 2.894 Stupferich 2.904 Palmbach … | c |
| `osm:poi:node/3544987192` | Gewann Burgau | mentioned | context | nein | …sruhe betrieben und liegt zwischen dem Stadtkern von Karlsruhe und dem Rhein im Gewann Burgau. Direkt südlich der Deponie befindet sich der Rheinhafen (Becken 1) und das südlich un… | c |
| `osm:poi:node/8075611589` | Amt für Stadtentwicklung | mentioned | context | nein | …chaftsamt der Stadt Karlsruhe -- 12 of 81 -- 13 Die folgenden Daten stammen vom Amt für Stadtentwicklung der Stadt Karlsruhe (Stand: Dezember 20253): Tabelle 2: Stadtteile und Einw… | c |
| `osm:poi:way/27001752` | Badische Neueste Nachrichten | mentioned | none | nein | …n unter der Rubrik „Zu verschenken“ kostenlos in folgenden Zeitungen möglich:  Badische Neueste Nachrichten und Badische Woche, Telefon: 0721 789-66  Wochenblatt Karlsruhe, Telef… | n |
| `osm:poi:way/90408362` | Wertstoffstation Nordbeckenstraße | mentioned | context | nein | …tstoffstationen wurden im Jahr 2025 circa 22.400 Mg Abfälle angenommen. Auf der Wertstoffstation Nordbeckenstraße werden täglich circa 400 Anlieferungen bearbeitet, von welchen cir… | c |
| `osm:poi:way/96444620` | Waldsportplatz | mentioned | context | nein | …erstraße Kein E-Schrott x Laub- sack Neureut Am Junkertschritt Kein E-Schrott x Waldsportplatz Kein E-Schrott x Oberreut Großoberfeld Kein E-Schrott x Laub- sack x -- 79 of 81 -- 8… | c |
| `osm:street:way/121667708` | Ottostraße | mentioned | affected | ja | …lgte zudem eine Zertifizierung nach den Vorgaben der ISO 14001 für den Standort Ottostraße. Das bestehende Umweltmanagementsystem wird derzeit im Eigenbetrieb Team Sauberes Karlsru… | c |
| `osm:street:way/134753428` | Maybachstraße | mentioned | context | nein | …........................................... 42 Abbildung 26: Wertstoffstationen Maybachstraße und Nordbeckenstraße ........................... 43 Abbildung 27: Kompostierungsanlage… | c |
| `osm:street:way/153183974` | Zündhütle | mentioned | context | nein | … den Ortsteilen Hohenwettersbach, Neureut, Wettersbach und Wolfartsweier (ohne „Zündhütle“) wird für den eigenhändigen Zu- und Abtransport der Abfallbehälter bis 240 Liter Fassungs… | c |
| `osm:street:way/155030704` | Schäferstraße | mentioned | context | nein | …ub- sack x Palmbach Rudolf-Link-Straße 2 Kein E-Schrott x Laub- sack x Hagsfeld Schäferstraße Kein E-Schrott x Laub- sack Neureut Am Junkertschritt Kein E-Schrott x Waldsportplatz … | c |
| `osm:street:way/159853354` | Rheinhafen | mentioned | context | nein | …t. Die Abfallsammelfahrzeuge des TSK bringen den Bioabfall zur Umladestation im Rheinhafen. Dort wird der Bioabfall von LKWs mit Walking-Floor-Trailer des Vertragspartners, mit dem… | c |
| `osm:street:way/25491233` | Rudolf-Link-Straße | mentioned | context | nein | …rfeld -- -- 9:30 – 12:30 13:30 – 17 -- 9:30 – 12:30 13:30 – 17 10 – 15 Palmbach Rudolf-Link-Straße -- -- 13 – 17 -- 13 – 17 10:30 – 16 Neureut Am Junkertschritt -- -- 10 – 15:30 --… | c |
| `osm:street:way/3498321` | Im Schlehert | mentioned | affected | ja | …shaltsüblichen Mengen; ansonsten kostenpflichtige Abgabe auf der Umladestation „Im Schlehert“ (mit Voranmeldung).  Elektro- und Elektronikaltgeräte: Bei Elektroaltgeräten aus Gewe… | c |
| `osm:street:way/3513564` | Wikingerstraße | mentioned | affected | ja | …istikprozesse erforderlich. Die aktuellen Rahmenbedingungen an der Waage in der Wikingerstraße führen insbesondere während der Bauphase zu Einschränkungen im Anlieferverkehr und zu… | c |
| `osm:street:way/3513566` | Nordbeckenstraße | mentioned | context | nein | …......................... 42 Abbildung 26: Wertstoffstationen Maybachstraße und Nordbeckenstraße ........................... 43 Abbildung 27: Kompostierungsanlage Knielingen: Betri… | c |
| `osm:street:way/4269713` | Großoberfeld | mentioned | context | nein | …eut Am Junkertschritt Kein E-Schrott x Waldsportplatz Kein E-Schrott x Oberreut Großoberfeld Kein E-Schrott x Laub- sack x -- 79 of 81 -- 80 Öffnungszeiten für Wertstoffstationen u… | c |
| `osm:street:way/4319386` | Fettweisstraße | mentioned | context | nein | …aub- sack x Alte Weingartener Straße 63 Kein E-Schrott x Laub- sack x Daxlanden Fettweisstraße Kein E-Schrott x Laub- sack x Palmbach Rudolf-Link-Straße 2 Kein E-Schrott x Laub- sa… | c |
| `osm:street:way/4403836` | Alte Weingartener Straße | mentioned | context | nein | …rtstoffe+ Schadstoffe) -- 9 – 17 9 – 17 9 – 17 9 – 17 9 – 16 Grötzingen/Durlach Alte Weingartener Straße -- 9:30 – 12:30 13:30 – 17 -- 9:30 – 12:30 13:30 – 17 -- 10 – 15 Hagsfeld S… | c |
| `osm:street:way/4404816` | Rehbuckel | mentioned | context | nein | …it Wärmeauskoppelung erzeugte Wärme wird den Siedlungsgebieten „50 Morgen“ und „Rehbuckel“ zur Verfügung gestellt und auch für den Eigenbedarf genutzt. Mehr als 30 Gasbrunnen, die … | c |
| `osm:street:way/4585392` | Im Eisenhafengrund | mentioned | – | nein | …liegen in der Verfüllung von zwei Steinbrüchen, die ausgehend von der Talsenke „Im Eisenhafengrund” in Richtung Osten im Buntsandstein des Nordschwarzwalds angelegt wurden. Die Abs… | |
| `osm:street:way/4774069` | Am Junkertschritt | mentioned | context | nein | …hrott x Laub- sack x Hagsfeld Schäferstraße Kein E-Schrott x Laub- sack Neureut Am Junkertschritt Kein E-Schrott x Waldsportplatz Kein E-Schrott x Oberreut Großoberfeld Kein E-Schr… | c |

Fehlend: 

## 54344 — Haushaltswirtschaftliche Sperre 2026, Umsetzung

Beschlussvorlage, 2026-03-11. [papers/54344.json](../../../docs/papers/54344.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/159853354` | Rheinhafen | mentioned | context | nein | …r ÖPNV-Gesellschaften belastet. Durch die Maßnahme sind alle Geschäftsbereiche (Rheinhafen, Stadtwerke Karlsruhe, Albtal-Verkehrsgesellschaft Karlsruhe, Verkehrsbetriebe Karlsruhe … | c |

Fehlend: 

## 54351 — Mobilität mit geteilten Verkehrsmitteln in Hohenwettersbach

Antrag, 2026-03-12. [papers/54351.json](../../../docs/papers/54351.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:node/11341313309` | Bergwald | primary | context | nein | …on Fahrzeugen. Aktuell stehen zwei Fahrzeuge in Hohenwettersbach, dazu eines in Bergwald. Durch eine Erweiterung des Angebotes in Hohenwettersbach könnte der Anbieter attraktiver w… | c |
| `osm:street:way/4404838` | Alten Weinberg | mentioned | affected | ja | … Carsharing bereits im Sommer 2020 eine Carsharing-Station mit 2 Fahrzeugen am „Alten Weinberg“ eingerichtet. Zur Attraktivitätssteigerung wird nun aus dem Ortschaftsrat eine Erwei… | a |

Fehlend: 

## 54352 — Schulbusverkehr von Hohenwettersbach

Anfrage, 2026-03-12. [papers/54352.json](../../../docs/papers/54352.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/111185536` | Max-Planck-Gymnasium | primary | affected | ja | …mnasiums in Durlach und den spezialisierten Gymnasien in der Innenstadt hat das Max-Planck-Gymnasium in Rüppurr eine große Attraktivität bekommen. Im Schuljahr 2025/26 besuchen 46 … | a |
| `osm:poi:way/325928224` | Realschule | primary | context | nein | …nwettersbach diese Schule. Die Zahl der Hohenwettersbacher auf der benachbarten Realschule in Rüppurr konnte das dortige Rektorat nicht nennen. Der Schulweg nach Rüppurr ist unverh… | c |
| `osm:street:way/3474598` | Ostendorfplatz | primary | context | nein | …en und Schüler müssen mit dem Bus zum Hauptbahnhof fahren, dann mit der S 1 zum Ostendorfplatz fahren und vor dort noch einmal 10-15 Minuten laufen. Google Maps berechnet dafür 45-… | c |
| `osm:address:node/8912958937:71` | Durlacher Allee 71 | mentioned | context | nein | …llastraße 71, D-76131 Karlsruhe Postfach 1140, D-76001 Karlsruhe Büroanschrift: Durlacher Allee 71, D-76131 Karlsruhe Vorsitzender der Geschäftsführung: Prof. Dr. Alexander Pischon… | c |

Fehlend: 

## 54355 — Genehmigung des Antrags auf Befreiung vom Erweiterten Beteiligungsbericht nach dem Kommunalen Regelungsbefreiungsgesetz (KommRegBefrG) / Beschlussfassung zur Umsetzung

Beschlussvorlage, 2026-03-17. [papers/54355.json](../../../docs/papers/54355.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:relation/1333212:10` | Karl-Friedrich-Str. 10 | mentioned | context | nein | …lly-Brandt-Str. 41 \| 70173 Stuttgart Herrn Oberbürgermeister Dr. Frank Mentrup Karl-Friedrich-Str. 10 76133 Karlsruhe Per E-Mail an: robert.jokiel@stk.karlsruhe.de Name: Bettina S… | c |
| `osm:poi:node/3426925515` | Regierungspräsidium Karlsruhe | mentioned | context | nein | …gung wird bei nächster Gelegenheit im Gemeinsamen Amtsblatt bekanntgemacht. Das Regierungspräsidium Karlsruhe wurde beteiligt und erhält eine Mehrfertigung dieses Schreibens. Mit f… | c |

Fehlend: 

## 54384 — Haushaltswirtschaftliche Sperre 2026

Anfrage, 2026-03-20. [papers/54384.json](../../../docs/papers/54384.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:way/108628578:9` | Lammstraße 9 | primary | affected | ja | …chtern angewiesen zu sein? 2. Wie ist der aktuelle Planungsstand für das Objekt Lammstraße 9, dass die Stadt seit Oktober 2020 bis 2030 bei der Volkswohnung anmietet? Wird eine zei… | a |
| `osm:address:way/108628582:13` | Hebelstraße 13 | primary | affected | ja | …er aktuelle Stand bezüglich des Verkaufs oder der Umnutzung des Gebäudes in der Hebelstraße 13, das seit Umzug des Hauses der Fraktionen im Sommer 2023 ungenutzt ist? Wann ist hier… | a |
| `osm:address:way/108628585:21` | Hebelstraße 21 | mentioned | context | nein | …etvertrag, welcher neben der Lammstraße 9 auch das „Haus der Fraktionen“ in der Hebelstraße 21 umfasst. Sollte man sich entschließen, von der angedachten Nutzung der Lammstraße 9 z… | c |

Fehlend: 

## 54399 — Stand und Strategie des Glasfaserausbaus in Karlsruhe

Anfrage, 2026-03-25. [papers/54399.json](../../../docs/papers/54399.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/159853354` | Rheinhafen | primary | affected | ja | …lle Stand der Ausbauvorhaben im Stadtgebiet erläutert. Der geförderte Ausbau im Rheinhafen wird voraussichtlich Ende des ersten Quartals abgeschlossen, danach geht dieser in den Be… | a |
| `osm:poi:node/25345203` | Kirchfeld | mentioned | context | nein | …te fertiggestellt: • An der Roßweid (Grötzingen) • Am Storrenacker (Hagsfeld) • Kirchfeld Nord (Kirchfeld) • Am Sandfeld (Kirchfeld) • Unterer Dammweg (Neureut) • Pulverhausstraße … | c |
| `osm:poi:node/2574283611` | Dammerstock | mentioned | affected | ja | …tsteile ist in Zukunft ein Ausbau angekündigt: • Beiertheim-Bulach • Weiherfeld-Dammerstock • Durlach (Geigersberg) Für den Ausbau in der Innenstadt wurde das durch die Telekom bea… | c |
| `osm:poi:node/3579302579` | Stadt Karlsruhe Wirtschaftsförderung | mentioned | context | nein | …Seite 1 von 6 Stadt Karlsruhe Wirtschaftsförderung Foto erstellt von freepik - de.freepik.com Sachstandsbericht Br… | c |
| `osm:poi:relation/13943774` | Geigersberg | mentioned | affected | ja | …ein Ausbau angekündigt: • Beiertheim-Bulach • Weiherfeld-Dammerstock • Durlach (Geigersberg) Für den Ausbau in der Innenstadt wurde das durch die Telekom beauftragte Bauunternehmen… | c |
| `osm:street:way/30586606` | Pulverhausstraße | mentioned | context | nein | …chfeld Nord (Kirchfeld) • Am Sandfeld (Kirchfeld) • Unterer Dammweg (Neureut) • Pulverhausstraße (Grünwinkel) Im Rahmen ihres Mobilfunkausbaus hat die 1&1 auch vereinzelt Straßenzü… | c |
| `osm:street:way/3513564` | Wikingerstraße | mentioned | context | nein | …enzüge im Rheinhafen mit Glasfaser ausgebaut, zum Beispiel die Werftstraße, die Wikingerstraße, Koellestraße sowie Fettweisstraße. Hierbei wurde bei der Erschließung ihrer Mobilfun… | c |
| `osm:street:way/3665690` | Koellestraße | mentioned | affected | ja | …us nördlichem und südlichem Hafengebiet sowie den Gewerbegebieten Schlehert und Koellestraße, im Betreibermodell gestellt. Im Einzelnen handelt es sich um drei Anträge: Fördergebie… | a |
| `osm:street:way/4211832` | Werftstraße | mentioned | context | nein | … vereinzelt Straßenzüge im Rheinhafen mit Glasfaser ausgebaut, zum Beispiel die Werftstraße, die Wikingerstraße, Koellestraße sowie Fettweisstraße. Hierbei wurde bei der Erschließu… | c |
| `osm:street:way/4242635` | Am Sandfeld | mentioned | context | nein | …oßweid (Grötzingen) • Am Storrenacker (Hagsfeld) • Kirchfeld Nord (Kirchfeld) • Am Sandfeld (Kirchfeld) • Unterer Dammweg (Neureut) • Pulverhausstraße (Grünwinkel) Im Rahmen ihres … | c |
| `osm:street:way/4297828` | Am Storrenacker | mentioned | context | nein | …in 2025 folgende Ausbauprojekte fertiggestellt: • An der Roßweid (Grötzingen) • Am Storrenacker (Hagsfeld) • Kirchfeld Nord (Kirchfeld) • Am Sandfeld (Kirchfeld) • Unterer Dammweg … | c |
| `osm:street:way/4319386` | Fettweisstraße | mentioned | context | nein | …ausgebaut, zum Beispiel die Werftstraße, die Wikingerstraße, Koellestraße sowie Fettweisstraße. Hierbei wurde bei der Erschließung ihrer Mobilfunkstandorte Leerrohre für die Erschl… | c |
| `osm:street:way/4360151` | Unterer Dammweg | mentioned | context | nein | …torrenacker (Hagsfeld) • Kirchfeld Nord (Kirchfeld) • Am Sandfeld (Kirchfeld) • Unterer Dammweg (Neureut) • Pulverhausstraße (Grünwinkel) Im Rahmen ihres Mobilfunkausbaus hat die 1… | c |

Fehlend: 

## 54400 — Geplanter Containerabbau an der Riedschule Rüppurr: Vereinbarkeit mit dem Rechtsanspruch auf Ganztagsbetreuung ab 2026

Anfrage, 2026-03-25. [papers/54400.json](../../../docs/papers/54400.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/126129628` | Riedschule | primary | affected | ja | …Geplanter Containerabbau an der Riedschule Rüppurr: Vereinbarkeit mit dem Rechtsanspruch auf Ganztagsbetreuung ab 2026… | a |

Fehlend: 

## 54409 — Neubaustrecke - Ausbaustrecke (NBS/ABS) Mannheim-Karlsruhe, Sachstand

Antrag, 2026-03-30. [papers/54409.json](../../../docs/papers/54409.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/134547170` | Dornwaldsiedlung | mentioned | affected | ja | …ng der Autobahn werden Anwohnende – nahezu ausschließlich in der Untermühl- und Dornwaldsiedlung – nur geringfügig zusätzlich mit Lärm belastet. Dies liegt zum einen am geplanten V… | a |

Fehlend: 

## 54428 — Erweiterung des Bike-and-Ride und Park-and-Ride-Kapazitäten am Bahnhof Durlach

Antrag, 2026-04-07. [papers/54428.json](../../../docs/papers/54428.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:node/2958859136` | Bahnhof Durlach | primary | affected | ja | …Erweiterung des Bike-and-Ride und Park-and-Ride-Kapazitäten am Bahnhof Durlach… | a |
| `osm:poi:way/134201043` | Untermühlsiedlung | primary | context | nein | …ie Anwohner der umliegenden Straßen (Insb. Hauptbahnstraße, Raiherwiesenstraße, Untermühlsiedlung) vom Parkdruck durch Pendler zu entlasten, beantragen wir eine umfassende Überplan… | c |
| `osm:street:way/131484465` | Hauptbahnstraße | primary | context | nein | … Vor diesem Hintergrund und auch um die Anwohner der umliegenden Straßen (Insb. Hauptbahnstraße, Raiherwiesenstraße, Untermühlsiedlung) vom Parkdruck durch Pendler zu entlasten, be… | c |
| `osm:street:way/134887394` | Raiherwiesenstraße | primary | context | nein | …rgrund und auch um die Anwohner der umliegenden Straßen (Insb. Hauptbahnstraße, Raiherwiesenstraße, Untermühlsiedlung) vom Parkdruck durch Pendler zu entlasten, beantragen wir eine… | c |
| `osm:street:way/4065306` | Auer Straße | primary | context | nein | …n um die Altstadt gefordert. Das Zentrum von Durlach ist mit der Straßenbahn ab Auer Straße nach ein bis zwei Haltestellen oder auch einem kurzen Fußweg erreichbar. Für P+R und B+R… | c |

Fehlend: 

## 54448 — Potenzialanalyse für mehr Wohnungsbau durch Aufstockung eingschossiger Immobilien bis 2035

Antrag, 2026-04-16. [papers/54448.json](../../../docs/papers/54448.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/414829371` | Rintheimer Feld | primary | context | nein | …nutzen. Auch in Karlsruhe werden schon Mixed-Use-Immobilien realisiert, etwa im Rintheimer Feld und im Haberacker, bei denen Garagen im Erdgeschoss mit Wohnungen in den oberen Gesc… | c |
| `osm:street:way/134514636` | Heilbronner Straße | primary | context | nein | …üft werden. Für die Aufstockung von Garagen wurde durch die Volkswohnung in der Heilbronner Straße ein beispielhaftes Projekt durchgeführt. 5. Die Stadtverwaltung erarbeitet eine P… | c |
| `osm:street:way/153753253` | im Haberacker | primary | context | nein | …sruhe werden schon Mixed-Use-Immobilien realisiert, etwa im Rintheimer Feld und im Haberacker, bei denen Garagen im Erdgeschoss mit Wohnungen in den oberen Geschossen kombiniert we… | c |

Fehlend: 

## 54457 — Zuwendungen des Bundes im Programmbereich „Partnerschaften für Demokratie“

Anfrage, 2026-04-21. [papers/54457.json](../../../docs/papers/54457.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:node/12020179979` | Antidiskriminierungsstelle | mentioned | context | nein | …tliches Schulamt Karlsruhe 1 Person Koordinierungs- und Fachstelle PfD 1 Person Antidiskriminierungsstelle Karlsruhe 1 Person Vorstand stja 3 Personen Stadtjugendausschuss e.V. Kar… | c |
| `osm:poi:node/8075611589` | Amt für Stadtentwicklung | mentioned | context | nein | …dt Karlsruhe, SJB 1 Person Stadt Karlsruhe, Kulturamt 1 Person Stadt Karlsruhe, Amt für Stadtentwicklung 1 Person Arbeitsförderung Karlsruhe gGmbH 1 Person Staatliches Schulamt Kar… | c |

Fehlend: 

## 54495 — Sachstand Circular Economy Karlsruhe: Strategieentwicklung und weitere Vorgehensweise 2026/2027

Informationsvorlage, 2026-04-28. [papers/54495.json](../../../docs/papers/54495.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:node/3579302579` | Stadt Karlsruhe Wirtschaftsförderung | mentioned | context | nein | …Stand: April 2026 Leitvision der Circular Economy Karlsruhe Kreislaufstadt 2040 Stadt Karlsruhe Wirtschaftsförderung Anlage 1 -- 1 of 1 -- … | c |

Fehlend: 

## 54498 — Jahresabschluss 2025 der Stiftungen und Nachlässe für Grötzingen

Informationsvorlage, 2026-05-29. [papers/54498.json](../../../docs/papers/54498.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:way/151610441:12` | Reithohl 12 | mentioned | affected | ja | …enen Zaunreparaturarbeiten für das sich im Stiftungsvermögen befindliche Objekt Reithohl 12. Nachlass Tilly Seiter Tilly Seiter ist am 20. März 2002 verstorben. In ihrem Testament … | a |

Fehlend: 

## 54501 — Einrichtung von Mitfahrbänken (Antrag GRÜNE-Fraktion)

Antrag, 2026-04-29. [papers/54501.json](../../../docs/papers/54501.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:way/151067634:3` | Am Kirchberg 3 | mentioned | affected | ja | …e versetzt werden Gustav-Hoffmann-Weg (an der Bushaltestelle) - Staigstraße 4 - Am Kirchberg 3 - Vorplatz / Parkplatz des Friedhofs Versetzung einer Bank von anderem Standort notwe… | a |
| `osm:address:way/151081648:4` | Staigstraße 4 | mentioned | affected | ja | …uss an die Straße versetzt werden Gustav-Hoffmann-Weg (an der Bushaltestelle) - Staigstraße 4 - Am Kirchberg 3 - Vorplatz / Parkplatz des Friedhofs Versetzung einer Bank von andere… | a |
| `osm:street:way/1259100669` | Mühlgraben | mentioned | affected | ja | …ohen Stein“ Versetzung einer Bank von anderem Standort notwendig An der Pfinz / Mühlgraben Bank muss ggf. leicht versetzt werden Tullaweg / Ecke Wiesenäckerweg Bank muss an die Str… | a |
| `osm:street:way/131712764` | An der Pfinz | mentioned | affected | ja | …he Straße „Am hohen Stein“ Versetzung einer Bank von anderem Standort notwendig An der Pfinz / Mühlgraben Bank muss ggf. leicht versetzt werden Tullaweg / Ecke Wiesenäckerweg Bank … | a |
| `osm:street:way/131713006` | Wiesenäckerweg | mentioned | affected | ja | …An der Pfinz / Mühlgraben Bank muss ggf. leicht versetzt werden Tullaweg / Ecke Wiesenäckerweg Bank muss an die Straße versetzt werden Gustav-Hoffmann-Weg (an der Bushaltestelle) -… | a |
| `osm:street:way/4410367` | Tullaweg | mentioned | affected | ja | …ndort notwendig An der Pfinz / Mühlgraben Bank muss ggf. leicht versetzt werden Tullaweg / Ecke Wiesenäckerweg Bank muss an die Straße versetzt werden Gustav-Hoffmann-Weg (an der B… | a |
| `osm:street:way/4412747` | Durlacher Straße | mentioned | affected | ja | …telle Grötzingen Nord Bänke unter Haltestellendach, ggf. Umpositionierung nötig Durlacher Straße (ca. auf Höhe Straße „Am hohen Stein“ Versetzung einer Bank von anderem Standort no… | a |
| `osm:street:way/4412748` | Am hohen Stein | mentioned | context | nein | …stellendach, ggf. Umpositionierung nötig Durlacher Straße (ca. auf Höhe Straße „Am hohen Stein“ Versetzung einer Bank von anderem Standort notwendig An der Pfinz / Mühlgraben Bank … | c |

Fehlend: 

## 54506 — Konzeptbeschluss: Vollausbau der Untere Straße im Sanierungsgebiet "Alt-Knielingen Ortskern"

Beschlussvorlage, 2026-04-30. [papers/54506.json](../../../docs/papers/54506.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/4045412` | Untere Straße | primary | affected | ja | …Konzeptbeschluss: Vollausbau der Untere Straße im Sanierungsgebiet "Alt-Knielingen Ortskern"… | a |
| `osm:street:way/4045415` | Litzelaustraße | mentioned | context | nein | …adstoff-/ & Kampfmitteluntersuchung muss noch erfolgen. Erfahrungswerte aus der Litzelaustraße zeigen, dass die Schadstoffbelastungen in der Schwarzdecke stark variieren. Ebenso di… | c |
| `osm:street:way/147127272` | Ortsstraße | mentioned | none | nein | … (VU). Es ist die funktionale Umgestaltung der Straße in der engen historischen Ortsstraße erforderlich. Ziel ist die Verkehrs - teilnehmenden – ob motorisiert oder nicht – in dem … | n |
| `osm:street:way/4045409` | Saarlandstraße | mentioned | context | nein | …stlegungen im Sanierungsverfahren bezüglich der Straßenraumgestaltung. Zwischen Saarlandstraße und Burgaubrücke (westlicher Abschnitt) wird südlich ein Schutzraum von mindestens 2,… | c |
| `osm:street:way/4045415` | Litzelaustraße | mentioned | context | nein | …werken -- 1 of 5 -- – 2 – Ausgangslage Die Untere Straße zwischen Saarland- und Litzelaustraße befindet sich innerhalb des Sanierungsgebiets „Alt-Knielingen Ortskern“ (Projekt-Nr. … | c |
| `osm:street:way/4197266` | Eggensteiner Straße | mentioned | context | nein | …n möglich in den Entwurf eingearbeitet (z.B. Entwässerung im Knotenpunktbereich Eggensteiner Straße). Auswirkungen Aufgrund der Umstrukturierung des Straßenraums und der Freihaltun… | c |
| `osm:street:way/4550810` | Burgaubrücke | mentioned | context | nein | …rungsverfahren bezüglich der Straßenraumgestaltung. Zwischen Saarlandstraße und Burgaubrücke (westlicher Abschnitt) wird südlich ein Schutzraum von mindestens 2,00 Meter für zu Fuß… | c |

Fehlend: 

## 54533 — Übertragung des Betriebskostenzuschusses vom Menschenrechtszentrum Karlsruhe e.V. auf Haus der Menschenrechte e.V: Fortführung der Förderung nach Trägerwechsel

Offenlage, 2026-06-08. [papers/54533.json](../../../docs/papers/54533.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:node/8568721063:59` | Alten Schlachthof 59 | mentioned | affected | ja | …gen Einvernehmen beendet. Zur Weiterführung des Hauses Menschenrechtszentrum am Alten Schlachthof 59 wurde am 9. Dezember 2025 der Verein Haus der Menschenrechte e.V. als Dachverei… | a |

Fehlend: 

## 54534 — Berufung sachkundiger Einwohnerinnen/Einwohner und Sachverständiger in gemeinderätliche Ausschüsse und Gremien: Änderung in der Zusammensetzung des Kulturausschusses

Beschlussvorlage, 2026-05-07. [papers/54534.json](../../../docs/papers/54534.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/549437544` | Kulturzentrum Tollhaus | mentioned | context | nein | …Nils Menrad Britta Velhagen, ehemalige und langjährige Co-Geschäftsführerin des Kulturzentrum Tollhaus, als sachkundige Einwohnerin für den Bereich Soziokultur und Kleinkunst in de… | c |

Fehlend: 

## 54537 — Ergebnisbericht zur Bürgerumfrage 2025 | Nutzung städtischer Informationskanäle

Beschlussvorlage, 2026-05-08. [papers/54537.json](../../../docs/papers/54537.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:node/8075611589:61` | Zähringerstraße 61 | mentioned | context | nein | …entlicher Informationskanäle Impressum Stadt Karlsruhe Amt für Stadtentwicklung Zähringerstraße 61 76133 Karlsruhe Leiter: Christoph Riedel Bereich: Stadt- und Regionalentwicklung … | c |
| `osm:poi:node/2574283611` | Dammerstock | mentioned | context | nein | … Stadtrand (Nordweststadt, Mühlburg, Grünwinkel, Beiertheim- Bulach, Weiherfeld-Dammerstock, Rintheim und Durlach) sowie - äußerer Stadtrand (Daxlanden, Knielingen, Oberreut, Rüppu… | c |
| `osm:poi:node/8075611589` | Amt für Stadtentwicklung | mentioned | context | nein | …ein ☒ Ja ☐ abgestimmt mit -- 1 of 3 -- – 2 – Erläuterungen Die Stadt Karlsruhe, Amt für Stadtentwicklung, führt jährlich unter der Bevölkerung ab 16 Jahren eine repräsentative Bürg… | c |
| `osm:poi:way/23528714` | Europabad | mentioned | context | nein | …ge eingeladen. Als Anreiz zur Teilnahme wurden insgesamt 32 Tageskarten für das Europabad inklusive Saunabereich verlost. Im offiziellen Erhebungszeitraum vom 5. Juli 2025 bis zum … | c |
| `osm:street:way/103361548` | Marktplatz | mentioned | context | nein | …nnerhalb der Karlsruhe.App: Neben der Start-Ansicht bündeln sich auf der Ebene „Marktplatz“ zahlreiche Web-Apps und Services mit Bezug zu Karlsruhe, die nach den Themenblöcken Bild… | c |
| `osm:street:way/160262206` | Hebelstraße | mentioned | context | nein | …zeigetafeln der unterirdischen Stadtbahn-Haltestellen beworben wird. Das in der Hebelstraße neben dem Marktplatz verortete Beratungszentrum der Karlsruher Energie- und Klimaschutza… | c |

Fehlend: 

## 54539 — Westmarkstraße verkehrlich beruhigen

Antrag, 2026-05-11. [papers/54539.json](../../../docs/papers/54539.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/118975421` | Westmarkstraße | primary | affected | ja | …Westmarkstraße verkehrlich beruhigen… | a |
| `osm:street:way/152697239` | Ostmarkstraße | primary | context | nein | … der Fußwegeverbindungen Der niveaugleiche Ausbau in der Westmarkstraße und der Ostmarkstraße sollte eigentlich zur Verkehrsberuhigung und damit Erhöhung der Aufenthaltsqualität un… | c |
| `osm:street:way/4404952` | Stegwiesenstraße | primary | context | nein | …ndlung Kurzfassung Die Westmarkstraße (zwischen Bergstraße/ Wasgauer Straße und Stegwiesenstraße) wurde nach den Zielen der Sanierung (Erhöhung der Aufenthaltsqualität sowie Verbes… | c |
| `osm:street:way/4407026` | Bergstraße | primary | context | nein | …srat Durlach 22.07.2026 6 Ö Behandlung Kurzfassung Die Westmarkstraße (zwischen Bergstraße/ Wasgauer Straße und Stegwiesenstraße) wurde nach den Zielen der Sanierung (Erhöhung der … | c |

Fehlend: 

## 54541 — Dammerstock Aufstockung Nürnberger Straße 5a

Informationsvorlage, 2026-05-11. [papers/54541.json](../../../docs/papers/54541.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:node/304957736:5a` | Nürnberger Straße 5a | primary | affected | ja | …Dammerstock Aufstockung Nürnberger Straße 5a… | a |
| `osm:poi:node/2574283611` | Dammerstock | primary | context | nein | …Dammerstock Aufstockung Nürnberger Straße 5a… | c |
| `osm:poi:way/389088724` | Hardtwaldsiedlung | primary | none | nein | … nach konservativen Idealen geplanten Gebäuden. -- 1 of 2 -- – 2 – Vorhaben Die Hardtwaldsiedlung Karlsruhe eG beabsichtigt die Aufstockung des bestehenden eingeschossigen Pavillon… | n |
| `osm:poi:way/645896918` | Dammerstocksiedlung | primary | context | nein | …h der Nürnberger Straße und schließt unmittelbar an das ehemalige Waschhaus der Dammerstocksiedlung an. Das aufzustockende Gebäude selbst ist kein Kulturdenkmal. Es liegt jedoch am… | c |
| `osm:street:way/3665668` | Nürnberger Straße | primary | context | nein | …steil Dammerstock. Der Bau wurde als Ladenpavillon errichtet, liegt südlich der Nürnberger Straße und schließt unmittelbar an das ehemalige Waschhaus der Dammerstocksiedlung an. Da… | c |
| `osm:poi:way/108757487` | Pavillon | mentioned | affected | ja | …e Das aufzustockende Gebäude, die Nürnberger Straße 5a, ist ein eingeschossiger Pavillon von Ende der 1950er Jahre im Ortsteil Dammerstock. Der Bau wurde als Ladenpavillon errichte… | n |
| `osm:street:way/3530520` | Ettlinger Allee | mentioned | context | nein | …eßt die Nürnberger Straße an die Grünanlage entlang der Alb an. Im Osten an die Ettlinger Allee. Hier ist der charakteristische Kopf des ehemaligen Waschhauses. Südlich der Nürnber… | c |

Fehlend: 

## 54543 — Kita Wettersbach, Neubau einer 6-gruppigen Kita

Beschlussvorlage, 2026-05-13. [papers/54543.json](../../../docs/papers/54543.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/4407714` | Henri-Arnaud-Straße | primary | affected | ja | …e Kindertagesstätte aus den 1950er- und 1970er-Jahren auf dem Grundstück in der Henri-Arnaud-Straße in Palmbach. Hierfür wurde 2022 ein Architekturwettbewerb ausgelobt. Die vorlieg… | a |

Fehlend: 

## 54565 — Ausübung des Optionsrechts zum Erwerb des Grundstücks Nr. 8927/1 mit 8.188 m², Schoemperlenstraße 3-5

Beschlussvorlage, 2026-06-08. [papers/54565.json](../../../docs/papers/54565.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/4408659` | Schoemperlenstraße 3-5 | primary | affected | ja | …Ausübung des Optionsrechts zum Erwerb des Grundstücks Nr. 8927/1 mit 8.188 m², Schoemperlenstraße 3-5… | a |
| `osm:street:way/4408659` | Schoemperlenstraße 3 – 5 | primary | affected | ja | …s im Eigentum der Fa. Carl Roth befindliche Grundstück Nr. 8927/1 mit 8.188 m², Schoemperlenstraße 3 – 5 in Mühlburg, zum Erwerb angeboten. Da die Verwaltung zunächst die Verwertun… | a |
| `osm:street:way/4319514` | Neureuter Straße | primary | context | nein | …traße 3 – 5 würde kurzfristig die beengte Situation des Tiefbauamts am Standort Neureuter Straße entschärfen. Aktuell hat das Tiefbauamt in Rüppurr am Mühlwiesenweg eine Fläche vom… | c |
| `osm:address:way/96860687:19` | Neureuter Straße 19 | mentioned | context | nein | …9/2 8500/13 Legende Carl Roth GmbH&Co Stadt Karlsruhe ´ Schoemperlenstraße 3; 5 Neureuter Straße 19; 21 Flurst.-Nr.: 8927/1; 8927 bei DIN A4 Maßstab: 1:1.250 Stadt Karlsruhe Planfe… | c |
| `osm:address:way/98906892:3` | Schoemperlenstraße 3 | mentioned | affected | ja | …8428/23 8500/14 8891 8929/2 8500/13 Legende Carl Roth GmbH&Co Stadt Karlsruhe ´ Schoemperlenstraße 3; 5 Neureuter Straße 19; 21 Flurst.-Nr.: 8927/1; 8927 bei DIN A4 Maßstab: 1:1.25… | a |
| `osm:poi:way/516898404` | Carl Roth | mentioned | none | nein | …as städtische Grundstück Nr. 32700/5 mit 11.308 m², G.-Braun-Straße, an die Fa. Carl Roth GmbH & Co. KG veräußert. Im Gegenzug wurde der Stadt das im Eigentum der Fa. Carl Roth bef… | n |
| `osm:street:way/121667708` | Ottostraße | mentioned | context | nein | …gt. Denn auch am aktuellen Standort des Tiefbauamtes im Osten der Stadt, in der Ottostraße, stößt man derzeit deutlich an seine Kapazitätsgrenzen. Durch die räumliche Nähe zu den F… | c |
| `osm:street:way/159853354` | Rheinhafen | mentioned | context | nein | …bildet werden. Ergänzende Bedarfe aus dem Bezirk Baumpflege, die aktuell nur im Rheinhafen verortet sind, sollen mitberücksichtigt werden. -- 3 of 5 -- – 4 – Um eine Mehrfachnutzun… | c |
| `osm:street:way/4145850` | Blütenweg | mentioned | context | nein | …äche die in Rüppurr dringend benötigte Entwicklung von Kita- und Wohnflächen im Blütenweg zu forcieren. b) Mittelfristige Effekte: Ein Erwerb der Schoemperlenstraße 3 – 5 würde mit… | c |
| `osm:street:way/4158403` | Mühlwiesenweg | mentioned | context | nein | …Standort Neureuter Straße entschärfen. Aktuell hat das Tiefbauamt in Rüppurr am Mühlwiesenweg eine Fläche vom Land Baden- Württemberg angemietet und unterhält dort einen Bauhof. So… | c |
| `osm:street:way/4279461` | G.-Braun-Straße | mentioned | context | nein | …24 hat die Stadt Karlsruhe das städtische Grundstück Nr. 32700/5 mit 11.308 m², G.-Braun-Straße, an die Fa. Carl Roth GmbH & Co. KG veräußert. Im Gegenzug wurde der Stadt das im Ei… | c |
| `osm:street:way/4408659` | Schoemperlenstraße | mentioned | context | ja | …iese zu löschen. c.) Verwertbarkeit der aufstehenden Gebäude auf dem Grundstück Schoemperlenstraße Die Bestandsgebäude werden derzeit noch von der Firma Carl Roth genutzt. Erst nac… | c |
| `osm:street:way/4408663` | Gablonzer Straße | mentioned | context | nein | …Neureuter Straße Gablonzer Straße Gablonzer Straße Schoemperlenstraße 8927 8926 8943 8836 8885 8428/3 8428/2 8428/9 8… | c |

Fehlend: 

## 54566 — Verwendung der Fördermittel aus dem Länder-und-Kommunal-Infrastrukturfinanzierungsgesetz (LuKIFG)

Beschlussvorlage, 2026-05-15. [papers/54566.json](../../../docs/papers/54566.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/1110749962` | Grundschule Grünwinkel | primary | affected | ja | …meinderat beschließt die Aufhebung der Sperrvermerke bei den Projekten 7.882187 Grundschule Grünwinkel, Modernisierung und GTE, 7.882026 Südschule Neureut, Ersatzneubau und GTE und… | a |
| `osm:poi:way/116001854` | Anne-Frank-Schule | primary | affected | ja | …---' beibehalten worden. -- 2 of 4 -- – 3 – Insbesondere • Kita Wettersbach und Anne-Frank-Schule (Neubau) wurden aufgrund der Schwerpunktsetzung „Schule, Ganztagesförderung, Kinde… | a |
| `osm:poi:way/1392446690` | Südschule Neureut | primary | affected | ja | …den Projekten 7.882187 Grundschule Grünwinkel, Modernisierung und GTE, 7.882026 Südschule Neureut, Ersatzneubau und GTE und 7.882713 Erich-Kästner-Schule, WC-Sanierung, die für ein… | a |
| `osm:poi:way/860028045` | Südendschule | primary | affected | ja | …Gustav-Heinemann-Allee) und den Haftungsrisiken der Maßnahme neu aufgenommen. • Südendschule – Neubau Sporthalle wurde in diesem Teilbereich belassen, da die Halle insbesondere für… | a |
| `osm:poi:way/90033145` | Ständehaus | primary | context | nein | …tenberechnung erst noch erfolgen muss. • Neu hinzugekommen sind die Maßnahmen - Ständehaus – Neubau Jugendbibliothek und - Jubez Beide Maßnahmen werden durch die KFG umgesetzt. • P… | a |
| `osm:street:way/147603975` | Konzerthaus | primary | affected | ja | …derprogramm zur Ausführung anstanden, haben sich folgende Änderungen ergeben: • Konzerthaus – Umbau wurde um die Teilmaßnahme Brandschutz ergänzt (bislang Ergebnishaushalt); • Beut… | a |
| `osm:poi:node/29847215` | Friedrich-Ebert-Schule | mentioned | affected | ja | …e 7.882348 ja 1.832.000 102.400 0 423.720 1.305.880 frühestens Frühjahr 2028 GS Friedrich-Ebert-Schule, Ganztageseinrichtung 7.882020 ja 2.115.000 0 0 0 2.115.000 frühestens Sommer… | a |
| `osm:poi:node/6648291447` | Waldschule Neureut | mentioned | affected | ja | …ldschule, GTE 7.882022 KB nein 1.500.000 0 710.500 0 789.500 Herbst/Winter 2026 Waldschule Neureut, Hort, GTE 7.882023 KB nein 1.427.000 103.520 882.190 0 441.290 Sommer/Herbst 202… | a |
| `osm:poi:relation/13943774` | Geigersberg | mentioned | affected | ja | ….271 183.107.519 Potential für nachrückende Maßnahmen (ohne Priorisierung) Kita Geigersberg, Neubau 7.884630 PF ja 8.420.000 502.000 0 0 7.918.000 frühestens Frühjahr 2027 Bismarck… | a |
| `osm:poi:way/125626167` | Eichelgartenschule | mentioned | affected | ja | …richtung 7.882018 KB nein 2.300.000 0 378.000 0 1.922.000 Herbst/Winter 2026 GS Eichelgartenschule, GTE 7.882019 BB nein 6.124.000 361.500 1.167.210 0 4.595.290 Anfang 2027 Südends… | a |
| `osm:poi:way/127968311` | Grundschule Bulach | mentioned | affected | ja | …e, ELA-Anlage 7.882713 KB nein 1.515.000 66.900 0 350.213 1.097.887 Sommer 2027 Grundschule Bulach, GTE 7.882024 KB nein 1.650.000 0 585.000 0 1.065.000 Herbst/Winter 2026 Grundsch… | a |
| `osm:poi:way/159880102` | Bismarck-Gymnasium | mentioned | affected | ja | … Neubau 7.884630 PF ja 8.420.000 502.000 0 0 7.918.000 frühestens Frühjahr 2027 Bismarck-Gymnasium/Hebel-Schule, Neubau Dreifeldhalle 7.880017 ja 17.800.000 0 0 600.000 17.200.000 … | a |
| `osm:poi:way/160612274` | Leopoldschule | mentioned | affected | ja | …bau an Schulen) 7.880017 BB nein 9.000.000 400.000 0 670.000 7.930.000 Mai 2027 Leopoldschule, GTE 7.882022 KB nein 1.500.000 0 710.500 0 789.500 Herbst/Winter 2026 Waldschule Neur… | a |
| `osm:poi:way/313853068` | Ludwig-Erhard-Schule | mentioned | affected | ja | …e, WC-Sanierung 7.882198 ja 2.086.000 130.000 0 488.813 1.467.187 Frühjahr 2027 Ludwig-Erhard-Schule, Hauptgebäude 1.BA Brandschutz + ELA 7.882429 PF ja 2.026.300 90.000 0 470.250 … | a |
| `osm:poi:way/540038373` | Vogesenschule | mentioned | context | nein | …ein 1.550.000 0 602.140 0 947.860 Sommer/Herbst 2026 Kimmelmannschule, Umbau f. Vogesenschule, ELA-Anlage (790 T€) 7.882714 KB nein 790.000 0 0 195.525 594.475 Sommer 2027 Helmholt… | c |
| `osm:poi:way/97965270` | Kimmelmannschule | mentioned | affected | ja | …eseinrichtung 7.882025 KB nein 1.550.000 0 602.140 0 947.860 Sommer/Herbst 2026 Kimmelmannschule, Umbau f. Vogesenschule, ELA-Anlage (790 T€) 7.882714 KB nein 790.000 0 0 195.525 5… | a |
| `osm:street:way/3959178` | Bannwaldallee | mentioned | affected | ja | …übungsanlage Hansastraße 7.370025 KB nein 2.260.000 0 0 0 2.260.000 Sommer 2027 Bannwaldallee 7.661033 nein 3.470.000 179.000 0 0 3.291.000 Sommer 2026 Weiherfeldbrücke 7.661048 ne… | a |
| `osm:street:way/4060686` | Weiherfeldbrücke | mentioned | affected | ja | …er 2027 Bannwaldallee 7.661033 nein 3.470.000 179.000 0 0 3.291.000 Sommer 2026 Weiherfeldbrücke 7.661048 nein 5.000.000 215.000 0 0 4.785.000 Sommer 2028 Wasserläufe, Becken Albta… | a |
| `osm:street:way/4211629` | Gustav-Heinemann-Allee | mentioned | context | nein | …rung der Straße/Unterführung – Umleitung starker Verkehrsströme zum Knotenpunkt Gustav-Heinemann-Allee) und den Haftungsrisiken der Maßnahme neu aufgenommen. • Südendschule – Neuba… | c |
| `osm:street:way/4238677` | Beuthener Straße | mentioned | affected | ja | …bau wurde um die Teilmaßnahme Brandschutz ergänzt (bislang Ergebnishaushalt); • Beuthener Straße – Fahrbahn und Bauwerk wurde aufgrund der Dringlichkeit (ansonsten Sperrung der Str… | a |

Fehlend: 

## 54574 — Konzeptvergabe Rathaus West, Verwaltungsauftrag Nr. 5: Prüfauftrag: Zweckbindung der Erlöse städtischer Immobilienverkäufe für den kommunalen Bauunterhalt (Bauunterhaltungsfonds)

Änderungs-/Ergänzungsantrag, 2026-05-19. [papers/54574.json](../../../docs/papers/54574.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:relation/1555198` | Rathaus West | primary | affected | ja | …Konzeptvergabe Rathaus West, Verwaltungsauftrag Nr. 5: Prüfauftrag: Zweckbindung der Erlöse städtischer Immobilienv… | a |
| `osm:poi:node/3426925515` | Regierungspräsidium Karlsruhe | mentioned | context | nein | …gkeit verbucht. Im Rahmen der Genehmigung des Doppelhaushalts 2026/2027 hat das Regierungspräsidium Karlsruhe der Stadt verschiedene Auflagen erteilt. Unter anderem wurde festgeleg… | c |
| `osm:poi:way/90051674` | Prinz-Max-Palais | mentioned | context | nein | …bleibende Schlüsselimmobilien von besonderer baukultureller Bedeutung – wie das Prinz-Max-Palais – substanziell zu sanieren und für die Stadt Karlsruhe in deren Eigentum zu erhalte… | c |

Fehlend: 

## 54594 — Provisorium Auer Straße beseitigen

Antrag, 2026-05-22. [papers/54594.json](../../../docs/papers/54594.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:way/152828716:27` | Auer Straße 27 | primary | context | nein | … die Umwandlung einzelner Längsparkplätze in Senkrechtparkplätze im Bereich der Auer Straße 27 zusätzliche Parkmöglichkeiten angeboten werden. -Wird seitens der Verwaltung empfohle… | a |
| `osm:street:way/134887305` | Bleichstraße | primary | affected | ja | …ine dauerhafte Neugestaltung des Kreuzungsbereichs Auer Str. / Schinnrainstr. / Bleichstraße oder einen Rückbau des dortigen Provisoriums Begründung: Der Kreuzungsbereich Auer Str.… | a |
| `osm:street:way/134887397` | Schinnrainstr. | primary | affected | ja | …ltung sorgt für eine dauerhafte Neugestaltung des Kreuzungsbereichs Auer Str. / Schinnrainstr. / Bleichstraße oder einen Rückbau des dortigen Provisoriums Begründung: Der Kreuzungs… | a |
| `osm:street:way/4065306` | Auer Str. | primary | affected | ja | …g: Die Verwaltung sorgt für eine dauerhafte Neugestaltung des Kreuzungsbereichs Auer Str. / Schinnrainstr. / Bleichstraße oder einen Rückbau des dortigen Provisoriums Begründung: D… | a |
| `osm:poi:way/4404324` | Pestalozzischule | primary | context | nein | …-Kunstoff-Teilen neu aufgeteilt, insbesondere um den Schulweg zur naheliegenden Pestalozzischule sicherer zu gestalten. Die Verwaltung hat seinerzeit dieses Provisorium umgesetzt n… | c |
| `osm:street:way/4065306` | Auer Straße | primary | affected | ja | …Provisorium Auer Straße beseitigen… | a |

Fehlend: 

## 54599 — Wissenschaftliche Erhebung zum Werderplatz

Informationsvorlage, 2026-05-22. [papers/54599.json](../../../docs/papers/54599.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/262435736` | Werderplatz | primary | affected | ja | …Wissenschaftliche Erhebung zum Werderplatz… | a |
| `osm:address:node/8075611589:61` | Zähringerstraße 61 | mentioned | context | nein | …m 24. September 2025 in den Räumlichkeiten des Amts für Stadtentwicklung in der Zähringerstraße 61 statt. Der Austausch mit den Vertreter*innen der Sicherheits- und der sozialen Ak… | c |
| `osm:address:way/101065625:17` | Werderstraße 17 | mentioned | context | nein | …ere Unterkünfte, so auch in der Südstadt. In der Rüppurrer Straße 23 und in der Werderstraße 17 werden seit vielen Jahren betreute obdachlose Menschen untergebracht. Hier ist keine… | c |
| `osm:address:way/97941443:23` | Rüppurrer Straße 23 | mentioned | context | nein | …tadtvierteln befinden sich mehrere Unterkünfte, so auch in der Südstadt. In der Rüppurrer Straße 23 und in der Werderstraße 17 werden seit vielen Jahren betreute obdachlose Mensche… | c |
| `osm:poi:node/7231371161` | Bürger-Gesellschaft der Südstadt | mentioned | context | nein | …twicklungsbedarfen systematisch zu erfassen. Außerdem wurden Interviews mit der Bürger-Gesellschaft der Südstadt sowie der IG SüdstadtGewerbe geführt. Neben der Darstellung der Ver… | c |
| `osm:poi:node/7233869121` | Wochenmarkt | mentioned | context | nein | …chreiben zusätzliche positive Aspekte am Werderplatz. Besonders häufig wird der Wochenmarkt, der Baumbestand und allgemein das Flair des Platzes hervorgehoben. Immer wieder fällt a… | c |
| `osm:poi:node/8075611589` | Amt für Stadtentwicklung | mentioned | context | nein | …latz aus Sicht der beteiligten Akteure. Darüber hinaus erfolgte eine, durch das Amt für Stadtentwicklung durchgeführte Befragung der Haushalte im Gebiet der „Alten Südstadt“ sowie … | c |
| `osm:poi:node/8514731601` | Tagestreff TÜR | mentioned | context | nein | … Männer mit dem nur im Winter geöffneten Erfrierungsschutz und dem ganzjährigen Tagestreff TÜR des Diakonischen Werks Karlsruhe. Im Bericht sind auf Seite 26 in der Südstadt noch m… | c |
| `osm:poi:relation/3350207` | Karlsruher Institut für Technologie | mentioned | context | nein | …, die von Anwohnenden zu- sammen mit der Szene gepflegt würden. Ein Student des Karlsruher Institut für Technolo- gie (KIT) habe in seiner Abschlussarbeit zudem eine Befragung unte… | c |
| `osm:poi:way/1188027135` | Polizeipräsidium Karlsruhe | mentioned | context | nein | …die Notwendigkeit häufiger polizeilicher Großeinsätze reduzieren. Stellungnahme Polizeipräsidium Karlsruhe Der Werderplatz in der Karlsruher Südstadt bietet aufgrund seiner verkehr… | c |
| `osm:poi:way/260318329` | Forum | mentioned | none | nein | …ick auf den Werderplatz beauftragte die Stadtverwaltung das Deutsch-Europäische Forum für Urbane Sicherheit (DEFUS) zusammen mit der Universität Wuppertal mit der Durchführung eine… | n |
| `osm:poi:way/50832722` | Gemeindezentrum | mentioned | context | nein | …iert werden soll. Mit dem neuen Forum St. Johannes entsteht in einem ehemaligen Gemeindezentrum eine qualitätsvolle Anlauf- stelle für Menschen mit dem Lebensmittelpunkt Straße, di… | c |
| `osm:poi:way/91369025` | Gartenschule | mentioned | context | nein | …elle Ressourcen binden, wie u.a. der Stephansplatz, der Europaplatz oder an der Gartenschule. Ein erweitertes Aufga- bengebiet wie Radkontrollen in der Fußgängerzone müssen neben d… | c |
| `osm:street:way/161882136` | Europaplatz | mentioned | context | nein | …in Karlsruhe, die personelle Ressourcen binden, wie u.a. der Stephansplatz, der Europaplatz oder an der Gartenschule. Ein erweitertes Aufga- bengebiet wie Radkontrollen in der Fußg… | c |
| `osm:street:way/3390501` | Augartenstraße | mentioned | context | nein | …kt auf dem Werderplatz. Innerhalb der Polizei wird der Umzug in die benachbarte Augartenstraße sehr positiv be- wertet und als Entlastung der Beamten vor Ort empfunden. Einen Rückz… | c |
| `osm:street:way/3390505` | Werderstraße | mentioned | context | nein | …uten, die eng mit dem Platz verknüpft sind: von der Substitutionspraxis auf der Wer- derstraße über A3 und get IN bis hin zum Sozial-Treff K88. Der Werderplatz bildet für diese Kli… | c |
| `osm:street:way/4048288` | Marienstraße | mentioned | context | nein | …Änderung geplant. Für ein Jahr (befristet bis 30. September 2026) wurden in der Marienstraße zwölf weitere Übernachtungsplätze geschaffen. Eine Verlängerung war und ist nicht vorge… | c |

Fehlend: 

## 54621 — Neue Radwegplanung L623 zwischen Grünwettersbach–Wolfartsweier Antrag der SPD/FDP-Ortschaftsratsfraktion Wettersbach

Antrag, 2026-05-29. [papers/54621.json](../../../docs/papers/54621.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/33722463` | Wetterbach | primary | none | nein | …igkeit Ortschaftsrat Wettersbach 21.07.2026 4 Ö Kenntnisnahme Der Ortschaftsrat Wetterbach beauftragt die Ortsverwaltung Wetterbach, das Tiefbauamt der Stadt Karlsruhe aufzufordern… | n |
| `osm:poi:node/3426925515` | Regierungspräsidium Karlsruhe | mentioned | context | nein | …d Radwegs entlang der L 623 ist das Land Baden-Württemberg, vertreten durch das Regierungspräsidium Karlsruhe. Die Planung wurde zuletzt im Bereich der Böschungssicherung überarbei… | c |

Fehlend: 

## 54626 — Jahresabschluss zum 31.12.2025 des Eigenbetriebs "Fußballstadion im Wildpark"

Beschlussvorlage, 2026-06-02. [papers/54626.json](../../../docs/papers/54626.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:node/2843795282:99` | Kaiserstraße 99 | mentioned | context | nein | …ballstadion im Wildpark Stadt Karlsruhe Eigenbetrieb Fußballstadion im Wildpark Kaiserstraße 99 76133 Karlsruhe Dokument-ID 09222115557579348255 Signiert FZ, LW -- 1 of 69 --  Dok… | c |
| `osm:poi:node/3426925515` | Regierungspräsidium Karlsruhe | mentioned | context | nein | … Investitionsmaßnahmen) abgebildet. Mit Schreiben vom 14. November 2024 hat das Regierungspräsidium Karlsruhe die Gesetzmäßigkeit des Gemeinderatsbeschlusses über die Feststellung … | c |
| `osm:poi:way/207682914` | Biberburg | mentioned | context | nein | …818 - Jugendcontainer 10.070,64 0,00 0,00 0,00 10.070,64 10.070,64 50006 Zugang Biberburg 10.048,50 0,00 0,00 0,00 10.048,50 10.048,50 50007 Trainingsplätze 8.4 und 8.5 435.091,56 … | c |
| `osm:poi:way/22998987` | Joos | mentioned | none | nein | …ndlichkeiten Zahlungen an die Firma AVEO GmbH für Wartungsarbeiten (182 T€), an Joos Umwelttechnik GmbH für die Rekultivierung ehemaliger Hospitality Einrich- tung (71 T€) und Wart… | n |
| `osm:poi:way/371774193` | Karlsruher Sport-Club | mentioned | none | nein | …97 2.804.283,65 Die Sonstigen Verbindlichkeiten umfassen Weiterleitungen an die Karlsruher Sport-Club Mühlburg- Phönix GmbH & Co. KGaA, eine Annuitätsrate der Commerzbank, sowie Üb… | n |

Fehlend: 

## 54684 — Erinnerung und Ehrung im öffentlichen Raum – Bürgermeister und Ortsvorsteher Walter Rohrer Interfraktioneller Antrag der Ortschaftsratsfraktionen Wettersbach

Antrag, 2026-06-24. [papers/54684.json](../../../docs/papers/54684.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/325783463` | Sporthalle Wettersbach | primary | affected | ja | … des früheren Bürgermeisters und Ortsvorstehers Walter Rohrer. Hierzu soll die „Sporthalle Wettersbach“ künftig den Namen „Walter-Rohrer-Halle“ tragen. Damit wollen wir die besonde… | a |
| `osm:poi:way/98866240` | Hermann-Ringwald-Halle | primary | context | nein | … bereits im Jahr 2007 die Erwin-Schöller-Straße benannt wurde. Ebenso wurde die Hermann-Ringwald-Halle nach seinem Wolfartsweierer Amtskollegen benannt. Mit freundlichen Grüßen gez… | c |
| `osm:street:way/38542387` | Erwin-Schöller-Straße | primary | context | nein | …eines Palmbacher Amtskollegen Erwin Schöller, nach dem bereits im Jahr 2007 die Erwin-Schöller-Straße benannt wurde. Ebenso wurde die Hermann-Ringwald-Halle nach seinem Wolfartswei… | c |
| `osm:street:way/160262206` | Hebelstraße | mentioned | context | nein | … Deportation am geplanten Ort beim ehemaligen Bezirksamt, Karl-Friedrich-Straße/Hebelstra- ße aus Verkehrssicherheitsgründen nicht aufgestellt werden. Eine Glastafel nach demselben… | c |
| `osm:street:way/3113675` | Beiertheimer Allee | mentioned | context | nein | …lsruhe nach 1945 die ausgewiesenen NS-Denkmale wie das Schlageterdenkmal an der Beiertheimer Allee/Bahnhofstra- ße sowie die zwei reichsweit identisch aufgestellten Stelen für die … | c |
| `osm:street:way/3390232` | Finterstraße | mentioned | context | nein | …ng an den Luftangriff vom 22. Juni 1916 mit Aufstellung an der Ettlinger Straße/Finterstraße auf dem Gelände beim Badischen Staatstheater 2016 war wegen der Stadtbahntunnel-Bauarbe… | c |
| `osm:street:way/3390242` | Bahnhofstraße | mentioned | context | nein | …e ausgewiesenen NS-Denkmale wie das Schlageterdenkmal an der Beiertheimer Allee/Bahnhofstra- ße sowie die zwei reichsweit identisch aufgestellten Stelen für die „Märtyrer der Beweg… | c |
| `osm:street:way/3533954` | Karl-Friedrich-Straße | mentioned | context | nein | … zum 75. Jahrestag der Deportation am geplanten Ort beim ehemaligen Bezirksamt, Karl-Friedrich-Straße/Hebelstra- ße aus Verkehrssicherheitsgründen nicht aufgestellt werden. Eine Gl… | c |
| `osm:street:way/36966883` | Kaiserstraße | mentioned | context | nein | …eichsweit identisch aufgestellten Stelen für die „Märtyrer der Bewegung“ an der Kaiserstraße/Adlerstraße und Durlacher Allee beim Durlacher Bahnhof beseitigt. Die exakte Umsetzung … | c |
| `osm:street:way/3787217` | Adlerstraße | mentioned | context | nein | …ntisch aufgestellten Stelen für die „Märtyrer der Bewegung“ an der Kaiserstraße/Adlerstraße und Durlacher Allee beim Durlacher Bahnhof beseitigt. Die exakte Umsetzung der Direktive… | c |
| `osm:street:way/4232849` | Ettlinger Straße | mentioned | context | nein | … zur   Erinnerung an den Luftangriff vom 22. Juni 1916 mit Aufstellung an der Ettlinger Straße/Finterstraße auf dem Gelände beim Badischen Staatstheater 2016 war wegen der Stadtb… | c |
| `osm:poi:way/108351526` | Stadtarchiv | mentioned | context | nein | …das Straßennamenschild zu kommentieren, soll fortgeführt werden. 2010 wurden im Stadtarchiv die Straßennamen nach nationalsozialistisch, antisemitisch und kolonialistisch konno- ti… | c |
| `osm:poi:way/1113356599` | Staatstheater | mentioned | context | nein | …Aufstellung an der Ettlinger Straße/Finterstraße auf dem Gelände beim Badischen Staatstheater 2016 war wegen der Stadtbahntunnel-Bauarbeiten sowie der anstehenden Staatstheatererwe… | c |
| `osm:poi:way/371970579` | Turmberg | mentioned | context | nein | … ändert 1957 wieder aufgestellt wurde.   Sanitätsgefallenenmal (1914-1918) am Turmberg, weil das 1937 errichtete Denkmal in der figürlichen Darstellung beispielhaft für die Ästhe… | c |
| `osm:poi:way/372357301` | Garten der Religionen | mentioned | context | nein | …ln in der City und solitäre Standorte jeweils einer der Tafeln (2005) sowie der Garten der Religionen (2015). Diese Installationen haben keinen Bezug zu einem gewöhnlichen Erinneru… | c |
| `osm:poi:way/41421267` | Carl-Kaufmann-Stadion | mentioned | context | nein | …tlichen städtischen Gebäude oder eines ganzen Gebäudes oder Geländes (Beispiel: Carl-Kaufmann-Stadion) drückt eine besonders herausgehobene Ehrung und Erinne- rung aus. Da die Kapa… | c |
| `osm:street:way/103361548` | Marktplatz | mentioned | context | nein | …s 1945 ge- änderten Straßennamen oder zur gänzlichen Neubenennung (zum Beispiel Marktplatz – Adolf-Hitler-Platz – Marktplatz, Gottesauer Platz – Hermann-Göring-Platz – Gottesauer P… | c |
| `osm:street:way/185500572` | Platz der Grundrechte | mentioned | context | nein | …nd Philosophien aufgreifen und zur Auseinandersetzung damit anregen sollen: Der Platz der Grundrechte mit seinen 24 Doppeltafeln in der City und solitäre Standorte jeweils einer de… | c |
| `osm:street:way/25519038` | Alten Friedhof | mentioned | context | nein | …wird seit Januar 2016 durch eine Erinnerungsstele kommentiert. Das 1940 auf dem Alten Friedhof in Grötzingen aufgestellte Kriegerdenkmal von Egon Gutmann wurde 2016 wegen der Erwei… | c |
| `osm:street:way/3390786` | Haydnplatz | mentioned | context | nein | …prechen, Kommentierungen entgegen- zusetzen. Dies geschah am 27. Januar 2016 am Haydnplatz mit der Aufstellung der Erinnerungsstele zu den Verbrechen der 35. Infanteriedivision der… | c |
| `osm:street:way/4051004` | Treitschkestraße | mentioned | context | nein | …mannstraße) Kommentierungen ergänzt wurden, auch die Fritz-Haber-Straße und die Treitschkestraße sind inzwischen mit Kommentierungen versehen. Das letztgenannte Beispiel zeigt, wie… | c |
| `osm:street:way/4077840` | Gottesauer Platz | mentioned | context | nein | …lichen Neubenennung (zum Beispiel Marktplatz – Adolf-Hitler-Platz – Marktplatz, Gottesauer Platz – Hermann-Göring-Platz – Gottesauer Platz, Wilhelmstraße – Richthofenstraße – Herwe… | c |
| `osm:street:way/4212132` | Herweghstraße | mentioned | context | nein | …z – Hermann-Göring-Platz – Gottesauer Platz, Wilhelmstraße – Richthofenstraße – Herweghstraße). Die Forderungen nach Umbenennung von Straßennamen lösen häufig heftige Diskussionen … | c |
| `osm:street:way/4229807` | Wißmannstraße | mentioned | context | nein | …um Beispiel bei Straßen- namen im Zusammenhang von Kolonialisten (Lüderitz- und Wißmannstraße) Kommentierungen ergänzt wurden, auch die Fritz-Haber-Straße und die Treitschkestraße … | c |
| `osm:street:way/4232342` | Durlacher Allee | mentioned | context | nein | …lten Stelen für die „Märtyrer der Bewegung“ an der Kaiserstraße/Adlerstraße und Durlacher Allee beim Durlacher Bahnhof beseitigt. Die exakte Umsetzung der Direktive hätte die Besei… | c |
| `osm:street:way/4300177` | Fritz-Haber-Straße | mentioned | context | nein | …ialisten (Lüderitz- und Wißmannstraße) Kommentierungen ergänzt wurden, auch die Fritz-Haber-Straße und die Treitschkestraße sind inzwischen mit Kommentierungen versehen. Das letztg… | c |

Fehlend: 

## 54749 — Auftragsvergabe für die Übernahme, Transport, Sortierung und Verwertung von kommunalen Wertstoffen

Beschlussvorlage, 2026-07-17. [papers/54749.json](../../../docs/papers/54749.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/256221186` | Kühl Entsorgung & Recycling Südwest GmbH | mentioned | none | nein | …ltung wird ermächtigt, den Zuschlag zu erteilen und einen Vertrag mit der Firma Kühl Entsorgung & Recycling Südwest GmbH, 76185 Karlsruhe mit einem Gesamtauftragswert in Höhe von 3… | n |

Fehlend: 

## 54775 — Rückbau von Spielanlagen als Instrument zur Qualitätssicherung

Änderungs-/Ergänzungsantrag, 2026-07-28. [papers/54775.json](../../../docs/papers/54775.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/3631458` | Silcherstraße | mentioned | affected | ja | …eits vorgeschlagen, stattdessen den deutlich geringer frequentierten Spielplatz Silcherstraße/Rabenweg zurückzubauen. Dieser Vorschlag wurde nach Auskunft des Bürgervereins vom Gar… | a |
| `osm:street:way/4417753` | Rabenweg | mentioned | affected | ja | …agen, stattdessen den deutlich geringer frequentierten Spielplatz Silcherstraße/Rabenweg zurückzubauen. Dieser Vorschlag wurde nach Auskunft des Bürgervereins vom Gartenbauamt aufg… | a |
| `osm:street:way/4300410` | Theodor-Söhner-Weg | mentioned | affected | ja | …ie Entscheidung über den vollständigen Rückbau des Spielplatzes OZ 1594 Albgrün/Theodor- Söhner-Weg wird zurückgestellt. 2. Es wird geprüft, ob durch eine Teilumwidmung nur der kri… | a |

Fehlend: 

## 54791 — Sachstand und weiteres Vorgehen Bernhardusplatz

Beschlussvorlage, 2026-08-05. [papers/54791.json](../../../docs/papers/54791.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/1497031005` | Bernhardusplatz | primary | affected | ja | …Sachstand und weiteres Vorgehen Bernhardusplatz… | a |
| `osm:poi:node/3770510514` | Durlacher Tor | mentioned | context | nein | …erfahrens von der Projektvorstellung zur Neugestaltung des Bernhardusplatzes am Durlacher Tor Kenntnis genommen und sich nach Vorberatung im Bauausschuss mit den veranschlagten Ges… | c |
| `osm:street:way/134650851` | Ludwig-Wilhelm-Straße | mentioned | context | nein | …zeit laufen die Arbeiten im 2. Bauabschnitt (Bernhardusplatz einschließlich der Ludwig-Wilhelm-Straße). Auf Basis des Entwurfs des Büros Mettler wurde der Bernhardusplatz am Durlac… | c |

Fehlend: 

## 54923 — Sportangebote im Pfinzbau erhalten

Antrag, 2026-09-09. [papers/54923.json](../../../docs/papers/54923.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:way/4408422` | Pfinzbau | primary | affected | ja | …Sportangebote im Pfinzbau erhalten… | a |
| `osm:street:way/4403836` | Alten Weingartener Straße | primary | context | nein | … Turnhalle im Erdgeschoss der Außenstelle der Berufs- und Gewerbeschulen an der Alten Weingartener Straße (Pfinzbau) ein Garant dafür, dass Sportvereine und Vereine des karnevalist… | c |

Fehlend: 

## 54950 — Gesamtkonzept klimaangepasster Marktplatz

Antrag, 2026-09-22. [papers/54950.json](../../../docs/papers/54950.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:street:way/103361548` | Marktplatz | primary | affected | ja | …Gesamtkonzept klimaangepasster Marktplatz… | a |
| `osm:street:way/36966883` | Kaiserstraße | primary | context | nein | …echtliche Auflagen, temporäre Nutzung für Großveranstaltungen, Umgestaltung der Kaiserstraße, Baumaßnahmen am Techni- schen Rathaus, mögliche außengastronomische Nutzung am ehemali… | c |

Fehlend:

## 54963 — Einrichtung einer Außenstelle der Realschule am Rennbuckel am Standort Uhlandstraße 45 zum Schuljahr 2027/28

Beschlussvorlage, 2026-09-25. [papers/54963.json](../../../docs/papers/54963.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:address:way/110575646:45` | Uhlandstraße 45 | primary | affected | ja | …Einrichtung einer Außenstelle der Realschule am Rennbuckel am Standort Uhlandstraße 45 zum Schuljahr 2027/28… | a |
| `osm:poi:node/3426925515` | Regierungspräsidium Karlsruhe | primary | context | nein | …uckel-Realschule errichtet werden. Zuständig für eine solche Errichtung ist das Regierungspräsidium Karlsruhe. Dieses hat sich bereits für die Anbindung des Projekts Leuchtturm dur… | c |
| `osm:poi:way/325928224` | Realschule | mentioned | context | nein | …Einrichtung einer Außenstelle der Realschule am Rennbuckel am Standort Uhlandstraße 45 zum Schuljahr 2027/28… | c |
| `osm:street:way/3431433` | am Rennbuckel | mentioned | none | nein | …Einrichtung einer Außenstelle der Realschule am Rennbuckel am Standort Uhlandstraße 45 zum Schuljahr 2027/28… | n |

Fehlend:

## 55058 — Vorstellung des LAP bei der Radwegplanung L623 Anfrage Bündnis90/Die Grünen Ortschaftsratsfraktion Wettersbach

Anfrage, 2026-10-14. [papers/55058.json](../../../docs/papers/55058.json). Judged: mimo-v2.6-pro.

| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |
| --- | --- | --- | --- | --- | --- | --- |
| `osm:poi:node/3426925515` | Regierungspräsidium Karlsruhe | primary | context | nein | … Eingriff in den Naturhaushalt bei der Radwegplanung an der L623 soll durch das Regierungspräsidium Karlsruhe vorgestellt werden. gez. Gundula Lüchtrath-Klöckner, Jessica Rabenschl… | c |

Fehlend: 
