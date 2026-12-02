// =====================================================================
//  SITEMAP strony AutoNova WWW
//
//  Sitemap mówi SDK: "na jakiej stronie jestem i co tu warto zapisać".
//  - pageTypes: lista typów stron; isMatch() rozpoznaje, czy to ta strona
//  - interaction: zdarzenie wysyłane automatycznie przy wejściu na stronę
//
//  Kliknięcia (konfigurator, jazda próbna) obsługujemy w kodzie strony
//  przez AutoNova.catalogEvent / AutoNova.identify – żeby było czytelnie.
//  W projektach u klientów często siedzą one tu, w "listeners".
// =====================================================================

function autonovaWwwSitemap(SI) {
  const params = new URLSearchParams(location.search);
  const model = (window.AUTONOVA_MODELS || []).find(m => m.id === params.get("m"));

  SI.initSitemap({
    global: {
      onActionEvent: actionEvent => actionEvent // tu można dopisać wspólne atrybuty do każdego zdarzenia
    },

    pageTypeDefault: {
      name: "default",
      interaction: { name: "View Page" }
    },

    pageTypes: [
      {
        // Strona modelu, np. model.html?m=NOVA-E
        name: "model_page",
        isMatch: () => /model\.html/.test(location.pathname) && !!model,
        interaction: {
          // Standardowa nazwa → w Data Cloud zapisze się jako eventType = "catalog"
          name: SI.CatalogObjectInteractionName.ViewCatalogObject,
          catalogObject: {
            type: "Product",
            id: model ? model.id : "",
            attributes: { name: model ? model.name : "" }
          }
        }
      }
    ]
  });

  if (model) {
    AutoNova.log("Sitemap: automatycznie wysłano View Catalog Object → " + model.id);
  }
}
