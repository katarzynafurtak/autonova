// =====================================================================
//  AutoNova – wspólna "nakładka" na Salesforce Interactions SDK
//
//  Co robi ten plik:
//  1. Ładuje skrypt SDK (beacon) z adresu, który wkleiłaś w config.js
//  2. Pokazuje baner zgód i przekazuje decyzję do SDK
//     (bez zgody "Opt In" SDK NIE wysyła żadnych zdarzeń!)
//  3. Uruchamia sitemapę danej aplikacji
//  4. Wysyła zdarzenia i pokazuje je w panelu "Co poszło do Data Cloud"
// =====================================================================

window.AutoNova = (function () {
  const CONSENT_KEY = "autonova_consent";
  let demoMode = false;

  // ---------- Panel zdarzeń (żebyś widziała, co się dzieje) ----------
  function log(title, payload) {
    console.log("[AutoNova]", title, payload || "");
    const list = document.getElementById("event-log-list");
    if (!list) return;
    const item = document.createElement("li");
    const time = new Date().toLocaleTimeString("pl-PL");
    item.innerHTML =
      '<div class="log-head"><span class="log-time">' + time + "</span> " +
      escapeHtml(title) + "</div>" +
      (payload ? "<pre>" + escapeHtml(JSON.stringify(payload, null, 2)) + "</pre>" : "");
    list.prepend(item);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function setStatus(text, kind) {
    const el = document.getElementById("sdk-status");
    if (el) { el.textContent = text; el.className = "sdk-status " + (kind || ""); }
  }

  // ---------- Ładowanie skryptu SDK ----------
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Nie udało się załadować skryptu: " + src));
      document.head.appendChild(s);
    });
  }

  // ---------- Zgody ----------
  // SDK przyjmuje zgody jako Promise. Rozwiązujemy go dopiero,
  // gdy użytkownik kliknie w banerze (albo od razu, jeśli już wybierał).
  function consentPromise() {
    const SI = window.SalesforceInteractions;
    const OptIn = SI ? SI.ConsentStatus.OptIn : "Opt In";
    const OptOut = SI ? SI.ConsentStatus.OptOut : "Opt Out";
    const purpose = SI ? SI.ConsentPurpose.Tracking : "Tracking";
    const make = status => [{ provider: "AutoNova", purpose: purpose, status: status }];

    return new Promise(resolve => {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (saved) {
        log("Zgoda zapamiętana z poprzedniej wizyty: " + (saved === "in" ? "Opt In" : "Opt Out"));
        resolve(make(saved === "in" ? OptIn : OptOut));
        return;
      }
      showConsentBanner(choice => {
        localStorage.setItem(CONSENT_KEY, choice);
        log("Użytkownik wybrał zgodę: " + (choice === "in" ? "Opt In – śledzenie włączone" : "Opt Out – SDK nic nie wyśle"));
        resolve(make(choice === "in" ? OptIn : OptOut));
      });
    });
  }

  function showConsentBanner(onChoice) {
    const banner = document.createElement("div");
    banner.className = "consent-banner";
    banner.innerHTML =
      "<p><strong>Dbamy o Twoją prywatność.</strong> Używamy plików cookie, aby lepiej dopasować ofertę AutoNova.</p>" +
      '<div class="consent-actions">' +
      '<button class="btn btn-secondary" data-c="out">Odrzuć</button>' +
      '<button class="btn" data-c="in">Akceptuję</button></div>';
    banner.addEventListener("click", e => {
      const c = e.target.getAttribute("data-c");
      if (!c) return;
      banner.remove();
      onChoice(c);
    });
    document.body.appendChild(banner);
  }

  function resetConsent() {
    localStorage.removeItem(CONSENT_KEY);
    location.reload();
  }

  // ---------- Start ----------
  async function start(beaconUrl, sitemapFn) {
    if (!beaconUrl || beaconUrl.indexOf("WKLEJ") === 0) {
      demoMode = true;
      setStatus("TRYB DEMO – brak skryptu z Data Cloud (uzupełnij shared/config.js)", "demo");
      log("Tryb demo: zdarzenia są tylko pokazywane tutaj, nie trafiają do Salesforce.");
      await consentPromise();
      return;
    }
    try {
      setStatus("Ładuję Salesforce Interactions SDK…", "");
      await loadScript(beaconUrl);
      await window.SalesforceInteractions.init({ consents: consentPromise() });
      if (typeof sitemapFn === "function") sitemapFn(window.SalesforceInteractions);
      setStatus("Połączono z Data Cloud", "ok");
      log("SDK zainicjalizowane, sitemap uruchomiona.");
    } catch (err) {
      setStatus("Błąd SDK – zobacz panel zdarzeń", "error");
      log("BŁĄD: " + err.message);
    }
  }

  // ---------- Wysyłanie zdarzeń ----------
  function send(event, label) {
    log((demoMode ? "[demo] " : "Wysłano: ") + (label || "zdarzenie"), event);
    if (!demoMode && window.SalesforceInteractions) {
      window.SalesforceInteractions.sendEvent(event);
    }
  }

  // Zdarzenie "Engagement" o produkcie/usłudze (eventType w Data Cloud: catalog)
  function catalogEvent(interactionName, type, id, name) {
    send({
      interaction: {
        name: interactionName,
        catalogObject: { type: type, id: id, attributes: { name: name } }
      }
    }, interactionName + " → " + id);
  }

  // Zdarzenia "Profile" – mówią Data Cloud, KIM jest ta osoba.
  // Każdy typ profilu to osobne zdarzenie z innym eventType
  // (musi się zgadzać z developerName w schemacie connectora).
  function identify(p) {
    if (p.firstName || p.lastName) {
      send({ user: { attributes: {
        eventType: "identity", firstName: p.firstName, lastName: p.lastName, isAnonymous: "0"
      } } }, "Profil: identity (imię i nazwisko)");
    }
    if (p.email) {
      send({ user: { attributes: { eventType: "contactPointEmail", email: p.email } } },
        "Profil: contactPointEmail");
    }
    if (p.phone) {
      send({ user: { attributes: { eventType: "contactPointPhone", phoneNumber: p.phone } } },
        "Profil: contactPointPhone");
    }
    if (p.appUserId) {
      send({ user: { attributes: {
        eventType: "partyIdentification", IDName: "AutoNova App ID", IDType: "App User", userId: p.appUserId
      } } }, "Profil: partyIdentification (ID z aplikacji)");
    }
  }

  return { start, send, catalogEvent, identify, log, resetConsent, isDemo: () => demoMode };
})();
