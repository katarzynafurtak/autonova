// Katalog modeli AutoNova (wspólny dla strony i aplikacji).
// "id" trafia do Data Cloud jako catalog.id – po nim zbudujesz metrykę
// "zainteresowanie modelami EV" (id = NOVA-E).
window.AUTONOVA_MODELS = [
  { id: "NOVA-S", name: "Nova S", type: "Sedan", fuel: "Benzyna", price: "od 119 900 zł",
    color: "#2b4c7e", desc: "Komfortowy sedan na co dzień i w trasę." },
  { id: "NOVA-X", name: "Nova X", type: "SUV", fuel: "Hybryda", price: "od 159 900 zł",
    color: "#3d6b4f", desc: "Przestronny SUV z oszczędnym napędem hybrydowym." },
  { id: "NOVA-E", name: "Nova E", type: "Crossover", fuel: "Elektryczny", price: "od 189 900 zł",
    color: "#0b7a75", desc: "W pełni elektryczny, zasięg do 520 km (WLTP)." }
];

// Prosta sylwetka auta w SVG, żeby strona nie potrzebowała zdjęć.
window.carSvg = function (color) {
  return '<svg viewBox="0 0 200 80" class="car-svg" aria-hidden="true">' +
    '<path d="M20 55 L35 35 Q45 24 65 22 L120 22 Q140 22 155 35 L175 45 Q185 48 185 58 L185 62 L15 62 L15 58 Q15 55 20 55 Z" fill="' + color + '"/>' +
    '<path d="M50 36 L62 27 L95 27 L95 38 Z M100 27 L125 27 Q138 28 146 38 L100 38 Z" fill="#ffffff" opacity="0.55"/>' +
    '<circle cx="52" cy="62" r="11" fill="#222"/><circle cx="52" cy="62" r="5" fill="#bbb"/>' +
    '<circle cx="148" cy="62" r="11" fill="#222"/><circle cx="148" cy="62" r="5" fill="#bbb"/></svg>';
};
