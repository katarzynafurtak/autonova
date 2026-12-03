// =====================================================================
//  AutoNova – KONFIGURACJA
//  Tu (i tylko tu) wklejasz adresy skryptów z Data Cloud.
//
//  Gdzie je znaleźć:
//  Data Cloud Setup → Websites & Mobile Apps → [Twój connector]
//  → sekcja "Integration Guide" → adres CDN skryptu (kończy się na .js)
//
//  Dopóki zostawisz "WKLEJ_...", strona działa w TRYBIE DEMO:
//  wszystko się klika, panel pokazuje zdarzenia, ale nic nie leci do Salesforce.
// =====================================================================

window.AUTONOVA_CONFIG = {
  // Connector "AutoNova WWW" (strona internetowa)
  wwwBeaconUrl: "https://cdn.c360a.salesforce.com/beacon/c360a/aecd8d0b-e396-41ed-946e-e5da2545c72a/scripts/c360a.min.js",

  // Connector "AutoNova App" (aplikacja mobilna)
  appBeaconUrl: "https://cdn.c360a.salesforce.com/beacon/c360a/7a513635-9645-4c25-858e-5be79702bb37/scripts/c360a.min.js"
};
