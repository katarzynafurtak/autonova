# AutoNova – laboratorium Data Cloud

Trzy fikcyjne systemy, które wysyłają dane do Salesforce Data Cloud (Data 360):

| Folder | System | Sposób integracji |
| --- | --- | --- |
| `www/` | Strona internetowa | Salesforce Interactions SDK (Web SDK) + sitemap |
| `app/` | Aplikacja mobilna (symulacja) | Web SDK, osobny connector |
| `dms/` | System dealerski | Ingestion API (Postman) |
| `shared/` | Wspólne pliki | `config.js` to JEDYNE miejsce, które edytujesz |

Bez skryptów z Data Cloud wszystko działa w **trybie demo**: możesz klikać, a panel na dole strony pokazuje, co zostałoby wysłane.

---

## Krok 1. Opublikuj strony na GitHub Pages (ok. 10 min)

1. Zaloguj się na github.com → **New repository** → nazwa `autonova` → **Public** → Create.
2. Na stronie repo: **Add file → Upload files** → przeciągnij **zawartość** rozpakowanego folderu (index.html, README.md oraz foldery www, app, dms, shared) → **Commit changes**.
3. **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)` → Save.
4. Po 1–2 min strona działa pod adresem `https://TWOJ-LOGIN.github.io/autonova/`.

Zapisz ten adres – podasz go w Data Cloud.

## Krok 2. Connector „AutoNova WWW” w Data Cloud

1. Pobierz **zalecany schemat Web Connectora** (recommended web connector schema) z dokumentacji Salesforce:
   *Salesforce Interactions SDK → Data 360 Module → Web Connector Schema*.
   Zawiera on standardowe zdarzenia, których używają strony AutoNova:
   `catalog` (oglądanie / konfiguracja / jazda próbna), `identity`, `contactPointEmail`, `contactPointPhone`, `partyIdentification`, `consentLog`.
2. Data Cloud Setup → **Websites & Mobile Apps** → **New** → nazwa `AutoNova WWW`, typ **Website**.
3. **Upload Schema** → wybierz pobrany plik JSON → zapisz. Kliknij **View Full Schema** i sprawdź nazwy pól w zdarzeniach profilowych (np. `phoneNumber`, `IDName`, `IDType`, `userId`). Jeśli różnią się od tych w `shared/autonova-sdk.js` (funkcja `identify`), popraw je w pliku.
4. W sekcji **Integration Guide** skopiuj adres skryptu (CDN, kończy się na `.js`).
5. W repo otwórz `shared/config.js` → ikona ołówka → wklej adres w `wwwBeaconUrl` → Commit.

## Krok 3. Connector „AutoNova App”

To samo co w kroku 2, ale nazwa `AutoNova App` i adres wklejasz w `appBeaconUrl`.

Dwa connectory = dwa osobne źródła danych w Data Cloud, tak jak w prawdziwym projekcie (strona i aplikacja to różne systemy).

## Krok 4. Data streamy dla strony i aplikacji

Data Streams → **New** → **Website** → wybierz connector → zaznacz zdarzenia → Deploy.
Powstanie kilka DLO (osobno zdarzenia Engagement i osobno każdy typ danych profilowych). Mapowanie do DMO robisz w etapie „Mapowanie” programu.

## Krok 5. Scenariusz testowy (strona + aplikacja)

Rób każdy system w **osobnym oknie incognito** (albo innej przeglądarce). Inaczej strona i aplikacja dostaną to samo ID urządzenia i nie zobaczysz, jak działa identity resolution.

**Strona www** (incognito nr 1):
1. Wejdź na `…/autonova/www/` → zaakceptuj zgody w banerze.
2. Otwórz **Nova E** → wróć → otwórz **Nova E** drugi raz.
3. Kliknij **Zapisz konfigurację**.
4. Formularz jazdy próbnej: Anna / Kowalska / `Anna.Kowalska@Example.com` (wielkie litery celowo!) / `+48 600 100 200`.

**Aplikacja** (incognito nr 2):
1. Wejdź na `…/autonova/app/` → zaakceptuj zgody.
2. Zaloguj: `APP-1001` / Anna / Kowalska / `+48 600-100-200` (inny format telefonu – celowo).
3. Umów serwis, potem wejdź w **Odkryj Nova E**.

Opcjonalnie powtórz aplikację jako Piotr (`APP-1002`, `+48 600-100-300`) i obejrzyj tylko serwis.

**Sprawdź:** panel „Co poszło do Data Cloud” na dole strony pokazuje każde zdarzenie. W Data Cloud dane pojawiają się w DLO zwykle po kilku–kilkunastu minutach (Data Explorer).

Jeśli nic nie dochodzi, sprawdź po kolei: zgoda Opt In → adres skryptu w config.js → czy data stream jest wdrożony → konsola przeglądarki (F12) w poszukiwaniu błędów.

## Krok 6. DMS przez Ingestion API

1. Data Cloud Setup → **Ingestion API** → **New** → nazwa `AutoNova DMS`.
2. **Upload Schema** → plik `dms/autonova-dms-schema.yaml` → zapisz. Zobaczysz 2 obiekty: `vehicle` i `serviceVisit`.
3. Data Streams → New → **Ingestion API** → `AutoNova DMS` → zaznacz oba obiekty:
   - `vehicle`: kategoria **Profile**, Primary Key `vin`, Record Modified `lastModified`
   - `serviceVisit`: kategoria **Engagement**, Primary Key `visitId`, Event Time `visitDate`
4. Setup → utwórz aplikację OAuth (**External Client App**, a w starszych orgach **Connected App**):
   - Callback URL: `https://oauth.pstmn.io/v1/callback`
   - Scopes: `cdp_ingest_api`, `api`, `refresh_token, offline_access`
   - Zapisz Consumer Key i Consumer Secret.
5. **Postman – token Salesforce:** zakładka Authorization → OAuth 2.0 → Grant type *Authorization Code* →
   Auth URL `https://login.salesforce.com/services/oauth2/authorize`, Token URL `https://login.salesforce.com/services/oauth2/token`, Client ID/Secret z kroku 4 → **Get New Access Token** → zaloguj się do Dev Edition.
   Z odpowiedzi zapisz `access_token` i `instance_url`.
6. **Postman – wymiana na token Data Cloud:**
   `POST {instance_url}/services/a/token`, body *x-www-form-urlencoded*:
   - `grant_type` = `urn:salesforce:grant-type:external:cdp`
   - `subject_token` = access_token z kroku 5
   - `subject_token_type` = `urn:ietf:params:oauth:token-type:access_token`

   Odpowiedź zawiera nowy `access_token` i `instance_url` = **tenant endpoint** Data Cloud.
7. Otwórz `…/autonova/dms/` → sekcja **Eksport** → skopiuj body `vehicle`.
   W Postmanie: `POST https://{tenant endpoint}/api/v1/ingest/sources/AutoNova_DMS/vehicle`
   (dokładną nazwę źródła znajdziesz w connectorze Ingestion API), Authorization: *Bearer Token* = token z kroku 6, Body: raw JSON. Oczekiwana odpowiedź: **202 Accepted**.
8. To samo dla `serviceVisit`.

Uwaga: Salesforce stopniowo zastępuje Connected Apps przez External Client Apps. Jeśli ekran wygląda inaczej, szukaj tych samych ustawień: callback, scopes, consumer key/secret.

## Dane testowe – czego się spodziewać

| Osoba | Gdzie występuje | Auto | Zainteresowanie EV | Segment „Gotowi na wymianę – EV” |
| --- | --- | --- | --- | --- |
| Anna Kowalska | CRM, www, app, DMS | Nova S 2021 | tak (www + app) | **TAK** |
| Piotr Nowak | CRM, app (opcja), DMS | Nova X 2024 | nie | nie (nowe auto) |
| Marta Zielińska | CRM, DMS | Nova S 2019 | nie | nie (brak zainteresowania EV) |

W CRM utwórz te 3 kontakty z e-mailami i telefonami jak w panelu DMS.
