<script>
	import MarkdownIt from 'markdown-it';
	const md = new MarkdownIt();
	const source = `
### build 0.2.9, release 24. 12. 2026
- milník __Systém notifikací__

#### přidáno
- rozesílání notifikací do emailů
- notifikace oznamující nově registrovaného uživatele (_sysadmin_)
- notifikace oznamující nový požadavek na IT podporu (_sysadmin_)
- notifikace oznamující novou zpětnou vazbu (_sysadmin_)
- vedoucí sekce může své sekci poslat notifikaci o otevření bookingu na vybrané časové rozmezí
- notifikace oznamující přiřazení/odebrání z eventu

#### upraveno
- dosavadní systém notifikací (zaměřené pouze na přidání/úpravu eventu)
- tabulka zobrazování notifikací
- aplikace si pamatuje cílovou adresu, i když je směrování přerušeno nutným loginem
- funkcionalita zobrazování/vyvolávání okna s detailem eventu


### build 0.2.8, release 24. 11. 2026
- milník __Poznatky z provozu__

#### přidáno
- možnost změnit si heslo
- možnost změnit si login, telefonní číslo a email
- barvy sekcí v hlavičce

#### upraveno
- ve formuláři pro přidání eventu plovoucí tlačítko uložit
- ve všech formulářích skryto databázové \`readonly ID\`
- jméno karty v prohlížeči
- vybírání měsíce
- u všech datumových inputů nastavena čeština
- velikost okna s detailem akce v kalendáři
	- menší, mělo by se lépe zavírat na telefonech

#### opraveno
- ve formuláři pro přidávání eventu nefungoval tabulátor v popisu
- zobrazování titulkových polí na straně odbavovače titulků
	- nastavena maximální šířka jazykového okna
- pevný limit vybraných uživatelů v sekci _Titulky_ (odbavovač)


### build 0.2.7, release 2. 11. 2026
#### opraveno
- vedoucí sekce Titulky se nejevil jako vedoucí sekce


### build 0.2.6, release 12. 10. 2026
#### opraveno
- při vytváření událostí se ukládal chybný datum, což vedlo k jejich nezobrazování ve fermanu

#### přidáno
- možnost filtrovat jen eventy, u kterých jsem přiřazený (_Filtr já_)


### build 0.2.5, release 8. 10. 2026
#### opraveno
- uživatel nemohl mazat ani ty eventy, které sám vytvořil
- po vybrání času, do kterého akce trvá, nešlo k eventu přidávat lidi
- scrollování v titulkách během odbavování

#### upraveno
- funkcionalita levého tlačítka myši při odbavování titulků


### build 0.2.4, release 29. 9. 2026
#### přidáno
- nová role Titulky
	- člonové sekce nová stránka /subtitles
		- vedoucí sekce podstránka /subtitles/management pro správu existujícíh titulků
			- formulář pro vytvoření nových titulek
				- povinný název, pod kolonkou se zobrazuje reálný název (bez diakritiky, mezer, .. => název souboru)
				- možnost přidat nové okno z předdefinovaných jazyků
				- do okna lze vložit formátovaný text (nový řádek při každé .,?!)
		- zobrazuje eventy, u kterých jsou přiřazené titulky
		- pokud jsem u konkrétního eventu vybraný, mohu odbavovat
		- ovládání odbavovací podstránky je popsáno na příslušné stránce :)
- ve formuláři pro přidání/úpravu eventu nová kolonka pro výběr titulek k eventu
	- vybraná hodnota se zobrazuje v tabulce i v modalu kalendářového zobrazení


### build 0.2.2, release 26. 9. 2026
#### upraveno
- výchozí barva eventu se přejímá podle vybraného žánru, ne podle prostoru

### build 0.2.1, release 26. 9. 2026
#### 1) přidáno
- ukládání datumu a času posledního přihlášení
- _sysadmin_ vidí na stránce \`/booking\` všechny role
- možnost odeslat zpětnou vazbu
	- čte pouze vývojový tým, nikde jinde se nezobrazuje
	- možnost ohlásit prosby, chyby, stížnosti atp.

#### 2) upraveno
- odebrání nepoužívaných rolí
- v klandáři se zobrazuje název dne
- při tvorbě eventu event nově přebírá defaultní barvu podle vybraného prostoru
- pole pro výběr datumu/času/měsíce

#### 3) opraveno
- zobrazování tabulek na telefonech
- podpora polí pro výběr datumu/času/měsíce skrz všechny prohlížeče
- error při exportu docházky, dokud uživatel nevybral datum, nyní přejímá defaultně


### build 0.2.0, release 31. 8. 2026
#### 1) přidáno
- podstránka \`/changelog\`
- tlačítka _Vybrat vše_ a _Odebrat vše_ ve všech formulářích pro výběr uživatelů
- podpora Excel a Word formátů při nahrávání souborů
- možnost zobrazovat dny bez eventů (v kalendáři i tabulce)
- v hlavičce webu se zobrazují popisky práv
- v kalendáři se zobrazuje _ID objednávky_
- _sysadmin_ může změnit kdo vytvořil event
- požadovaný počet lidí
	- vedoucí sekce může při přidání/úpravě eventu zapsat, kolik lidí z dané sekce bude chtít
	- toto číslo se zobrazuje pouze ve formuláři pro přidání/úpravu eventu a na podstránce \`/booking\`
- vedoucí sekce má na domovské stránce nové tlačítko pro Export docházky do Excelu
	- ukládá pouze uživatele v jeho sekci
	- pouze přiřazené uživatele, včetně poznámek k nim
- ve formuláři pro přidání/úpravu eventu se zobrazuje čas zabookování eventu uživatelem
- pokud je ve formuláři při vytváření eventu více datumů, zobrazuje se u jednotlivých sekcí více sloupců pro přiřazení uživatele
##### a) IT podpora
- nové právo _it podpora_
- odemyká podstránku \`/itsupport\` s přehledem požadavků
- formulář pro přidání nového požadavku
- _sysadmin_ může u požadavků měnit stav (_ohlášeno_ => _v řešení_ => _vyřešeno_)
	- při každé změně stavu se ukládá datum a čas, kdy byl stav upraven
- _sysadmin_ může k požadavkům psát komentáře
	- vidí je ale pouze _sysadmin_
##### b) Dovolená
- nové právo _dovolená_
- odemyká podstránku \`/vacation\` s přehledem dovolených
- formulář pro zápis dovolené (každy uživatel zapisuje pouze sebe)
- v kalendáři i tabulce se u jednotlivých dnů zobrazuje kdo má v ten den zapsanou dovolenou
- dovolená se zobrazuje i ve formuláři pro přidání/úpravu eventu pod jménem konkrétního uživatele
- dovolenou po zápisu už nelze upravit/odstranit
##### c) Notifikace
- nové právo _dostávat notifikace_
- ve formuláři pro přidání/úpravu eventu se uživatelé s tímto právem zobrazují pod tlačítkem _Uložit_
	- zaškrtnutím jim systém pošle notifikaci o úpravě/přidání eventu
- pokud mám nepřečtené notifikace, zobrazí se mi na domovské stránce něco jako schránka
	- lze zaškrtnout přečtení jednotlivých notifikací
	- lze zaškrtnout všechny notifikace najednou
##### d) Booking
- pro vedoucí sekce nová podstránka \`/booking\`
	- zobrazuje zabookované uživatele u jednotlivých eventů po sekcích
	- u každého uživatele zobrazuje čas, kdy si event zabookoval
	- funguje stejně, jako přiřazování ve formuláři přidat/upravit event
		- vybrat/zrušit vše
		- poznámky k uživatelům
	- u každé sekce se zobrazuje nastavený limit

#### 2) upraveno
- zbarvení sloupců v kalendáři podle barvy prostoru
- zbarvení práv v hlavičce
- defaultně se nezobrazují telefonní čísla a emaily
	- přidána nová práva _Zobrazovat tel. čísla_ a _Zobrazovat emaily_

#### 3) opraveno
- bookování akcí
- poznámka u jména při přiřazování k eventu
- validace práv při přístupu na zabezpečené podstránky
##### a) booking na vícedenní eventy
- položka ve formuláři _Do_ je nově pouze časová
- pokud event přesahuje jeden den, je potřeba přidat další datum
	- pro každý datum vzniká samostatný event (=> samostatné ID v databázi), na lze přiřazovat a bookovat lidi samostatně


### build 0.1.6, release 25. 7. 2026
### build 0.1.7, release 22. 4. 2026
### build 0.1.6, release 12. 4. 2026
### build 0.1.5, release 23. 2. 2026
### build 0.1.4, release 22. 2. 2026
### build 0.1.3, release 9. 2. 2026
### build 0.1.2, release 17. 1. 2026
### build 0.1.1, release 20. 12. 2025
### build 0.1.0, release 16. 12. 2025
### build 0.0.5, release 20. 8. 2025
### build 0.0.4, release 12. 8. 2025
### build 0.0.3, release 4. 8. 2025
### build 0.0.2, release 2. 8. 2025
### build 0.0.1, release 23. 6. 2025
    `;

	$: html = md.render(source);
</script>

<h2>Changelog</h2>
<div class="markdown">{@html html}</div>
