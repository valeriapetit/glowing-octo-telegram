// Home Sweet Home — starter data.
// Official SOURCES and YEARLY reminders are copied into Supabase by supabase/seed.sql
// (made from this file by scripts/make-seed-sql.mjs). The live app reads them from the
// database; this file is only used in demo mode (no Supabase configured yet).
// We store WHERE to find each rule and WHEN we last checked it — never a copy of the text.

export const LAST_CHECKED = "2026-12-11"; // date of the official source map

export const SOURCES = [
  // category: home = shown to users, law = watched for law changes (later weekly job)
  { id: "condo-hub", category: "home", topic_fr: "Point de départ : condo", topic_en: "Start here: condos",
    title: "Condos et copropriétés", url: "https://www.quebec.ca/habitation-territoire/achat-vente/condos-coproprietes",
    owner: "Gouvernement du Québec", lang: "FR", page_updated: "2026-05-20", official: true },
  { id: "money-hub", category: "home", topic_fr: "Point de départ : argent et taxes", topic_en: "Start here: money and taxes",
    title: "Financement et taxes", url: "https://www.quebec.ca/habitation-territoire/achat-vente/financement-et-taxes",
    owner: "Gouvernement du Québec", lang: "FR", page_updated: "2026-10-23", official: true },
  { id: "condo-rules", category: "home", topic_fr: "Obligations du syndicat : carnet d'entretien, étude du fonds, attestation", topic_en: "Syndicate duties: maintenance log, fund study, attestation",
    title: "Règles de gestion des copropriétés divises", url: "https://www.quebec.ca/habitation-territoire/achat-vente/condos-coproprietes/copropriete-divise/mesures-coproprietes",
    owner: "Société d'habitation du Québec", lang: "FR", page_updated: "2026-05-22", official: true },
  { id: "welcome-tax", category: "home", topic_fr: "Taxe de bienvenue (droits de mutation)", topic_en: "Welcome tax (transfer duties)",
    title: "Droits sur les mutations immobilières", url: "https://www.quebec.ca/gouvernement/gestion-municipale/finances-fiscalite-municipales/fiscalite/droits-mutations-immobilieres",
    owner: "Gouvernement du Québec", lang: "FR", page_updated: "2026-11-25", official: true },
  { id: "welcome-tax-mtl", category: "home", topic_fr: "Taxe de bienvenue à Montréal", topic_en: "Welcome tax in Montreal",
    title: "Calcul des droits de mutation", url: "https://montreal.ca/articles/comment-sont-calcules-les-droits-sur-les-mutations-immobilieres-9279",
    owner: "Ville de Montréal", lang: "FR/EN", page_updated: "2026-12-02", official: true },
  { id: "first-home-credit", category: "home", topic_fr: "Crédit d'impôt pour premier achat", topic_en: "First-home buyer tax credit",
    title: "Crédit d'impôt pour accès à la propriété", url: "https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credit-dimpot-pour-acces-a-la-propriete-remboursement-de-la-taxe-de-bienvenue/avez-vous-droit-au-credit-dimpot-pour-acces-a-la-propriete/",
    owner: "Revenu Québec", lang: "FR/EN", page_updated: "2026-09-28", official: true },
  { id: "city-tax-mtl", category: "home", topic_fr: "Taxes municipales à Montréal", topic_en: "Montreal property tax",
    title: "Payer ses taxes municipales", url: "https://montreal.ca/payer-ses-taxes-municipales",
    owner: "Ville de Montréal", lang: "FR/EN", page_updated: null, official: true },
  { id: "school-tax", category: "home", topic_fr: "Taxe scolaire", topic_en: "School tax",
    title: "Taxe scolaire", url: "https://www.quebec.ca/education/prescolaire-primaire-et-secondaire/administration-encadrements/financement/taxe-scolaire",
    owner: "Ministère de l'Éducation", lang: "FR", page_updated: "2026-10-26", official: true },
  { id: "school-tax-mtl", category: "home", topic_fr: "Taxe scolaire sur l'île de Montréal", topic_en: "School tax on Montreal island",
    title: "School tax payment", url: "https://www.cgtsim.qc.ca/en/school-tax-payment/",
    owner: "CGTSIM", lang: "FR/EN", page_updated: null, official: true },
  { id: "mortgage-renewal", category: "home", topic_fr: "Renouveler ton hypothèque", topic_en: "Renewing your mortgage",
    title: "Renouveler votre hypothèque", url: "https://www.canada.ca/fr/agence-consommation-matiere-financiere/services/hypotheques/renouveler-hypotheque.html",
    owner: "Agence de la consommation en matière financière du Canada", lang: "FR/EN", page_updated: "2025-10-15", official: true },
  { id: "boc-dates", category: "home", topic_fr: "Dates des annonces de taux (8 par année)", topic_en: "Interest rate announcement dates (8 a year)",
    title: "2027 schedule for policy interest rate announcements", url: "https://www.bankofcanada.ca/2026/07/bank-canada-publishes-2027-schedule-policy-interest-rate-announcements-other-major-publications/",
    owner: "Banque du Canada", lang: "FR/EN", page_updated: null, official: true },
  { id: "condo-insurance", category: "home", topic_fr: "Assurance condo", topic_en: "Condo insurance",
    title: "Insuring your condo unit and building", url: "https://lautorite.qc.ca/en/general-public/insurance/home-insurance/insuring-your-condo-unit-and-building",
    owner: "Autorité des marchés financiers", lang: "FR/EN", page_updated: null, official: true },
  { id: "appliance-warranty", category: "home", topic_fr: "Garantie des électroménagers", topic_en: "Appliance warranties",
    title: "New protections", url: "https://www.opc.gouv.qc.ca/en/consumer/new-protections",
    owner: "Office de la protection du consommateur", lang: "FR/EN", page_updated: "2026-11-10", official: true },
  { id: "seasonal", category: "home", topic_fr: "Entretien saisonnier", topic_en: "Seasonal maintenance",
    title: "Entretien de la maison, guide par saison", url: "https://www.caaquebec.com/fr/conseils/entretenir-une-residence/guides/entretien-de-la-maison-guide-par-saison",
    owner: "CAA-Québec", lang: "FR", page_updated: "2020-09-18", official: false },
  // The three places where law changes show up first (for the later weekly check).
  { id: "law-legisquebec", category: "law", topic_fr: "Texte des lois à jour", topic_en: "Current law text",
    title: "LégisQuébec, Quoi de neuf", url: "https://legisquebec.gouv.qc.ca/en/content/neuf",
    owner: "Éditeur officiel du Québec", lang: "FR/EN", page_updated: null, official: true },
  { id: "law-gazette", category: "law", topic_fr: "Nouveaux règlements", topic_en: "New regulations",
    title: "Gazette officielle du Québec", url: "https://www.publicationsduquebec.gouv.qc.ca/en/gazette-officielle/gazette-officielle-du-quebec",
    owner: "Éditeur officiel du Québec", lang: "FR/EN", page_updated: null, official: true },
  { id: "law-bills", category: "law", topic_fr: "Nouveaux projets de loi", topic_en: "New bills",
    title: "Projets de loi (données ouvertes)", url: "https://www.donneesquebec.ca/recherche/dataset/projets-de-loi",
    owner: "Assemblée nationale", lang: "FR", page_updated: null, official: true },
].map(s => ({ last_checked: LAST_CHECKED, ...s }));

// Dates that come back every year. city: null = everyone, "montreal" = Montreal only,
// "other" = every city except Montreal. approx = "around this date, confirm on your bill".
export const YEARLY = [
  { id: "mtl-tax-bill", city: "montreal", month: 1, day: 31, approx: true, lead_days: 10,
    title_fr: "Ton compte de taxes municipales arrive", title_en: "Your city tax bill arrives",
    nudge_fr: "Montréal poste les comptes à la fin janvier. Regarde les deux dates d'échéance : elles changent un peu d'une année à l'autre.",
    nudge_en: "Montreal mails the bills at the end of January. Look for the two due dates: they move a little from year to year.",
    source_ids: ["city-tax-mtl"] },
  { id: "mtl-tax-1", city: "montreal", month: 3, day: 2, approx: true, lead_days: 21,
    title_fr: "Taxes municipales, 1er versement", title_en: "City tax, 1st instalment",
    nudge_fr: "En 2026, c'était le 2 mars. Confirme la date sur ton compte : un retard coûte des intérêts.",
    nudge_en: "In 2026 it was March 2. Confirm the date on your bill: paying late costs interest.",
    source_ids: ["city-tax-mtl"] },
  { id: "mtl-tax-2", city: "montreal", month: 6, day: 1, approx: true, lead_days: 21,
    title_fr: "Taxes municipales, 2e versement", title_en: "City tax, 2nd instalment",
    nudge_fr: "En 2026, c'était le 1er juin. Confirme la date sur ton compte.",
    nudge_en: "In 2026 it was June 1. Confirm the date on your bill.",
    source_ids: ["city-tax-mtl"] },
  { id: "mtl-school-1", city: "montreal", month: 8, day: 3, approx: true, lead_days: 21,
    title_fr: "Taxe scolaire, 1er versement", title_en: "School tax, 1st instalment",
    nudge_fr: "Le compte arrive après le 1er juillet. En 2026, les échéances étaient le 3 août et le 2 novembre.",
    nudge_en: "The bill arrives after July 1. In 2026 the due dates were August 3 and November 2.",
    source_ids: ["school-tax-mtl", "school-tax"] },
  { id: "mtl-school-2", city: "montreal", month: 11, day: 2, approx: true, lead_days: 21,
    title_fr: "Taxe scolaire, 2e versement", title_en: "School tax, 2nd instalment",
    nudge_fr: "En 2026, c'était le 2 novembre. Confirme la date sur ton compte.",
    nudge_en: "In 2026 it was November 2. Confirm the date on your bill.",
    source_ids: ["school-tax-mtl"] },
  { id: "other-tax-bill", city: "other", month: 1, day: 31, approx: true, lead_days: 10,
    title_fr: "Ton compte de taxes municipales arrive", title_en: "Your city tax bill arrives",
    nudge_fr: "La plupart des villes postent leur compte entre la fin janvier et février. Note les dates d'échéance dès qu'il arrive.",
    nudge_en: "Most cities mail their bill between late January and February. Note the due dates as soon as it arrives.",
    source_ids: ["money-hub"] },
  { id: "other-school-bill", city: "other", month: 7, day: 15, approx: true, lead_days: 10,
    title_fr: "Ton compte de taxe scolaire arrive", title_en: "Your school tax bill arrives",
    nudge_fr: "Il arrive habituellement en juillet. Les dates d'échéance sont écrites sur le compte.",
    nudge_en: "It usually arrives in July. The due dates are printed on the bill.",
    source_ids: ["school-tax"] },
];

// Seasonal check-ups: our own advice, not an official rule (no official condo calendar exists).
export const SEASONS = [
  { id: "spring", icon: "🌱", month: 4, day: 15, fr: "Tournée de printemps", en: "Spring check-up",
    items_fr: ["Vérifie les drains du balcon après le dégel", "Cherche de nouvelles taches d'eau au plafond et aux murs", "Teste les détecteurs de fumée et de CO", "Nettoie les filtres de l'échangeur d'air", "Lis l'avis de l'assemblée annuelle et le budget"],
    items_en: ["Check balcony drains after the thaw", "Look for new water stains on ceilings and walls", "Test smoke and CO alarms", "Clean the air exchanger filters", "Read the annual meeting notice and budget"] },
  { id: "summer", icon: "☀️", month: 6, day: 15, fr: "Tournée d'été", en: "Summer check-up",
    items_fr: ["Nettoie le conduit de la sécheuse", "Regarde les tuyaux sous les éviers et derrière le lave-vaisselle", "Refais le joint de silicone du bain si besoin", "Dégraisse le filtre de la hotte", "Note l'âge du chauffe-eau (on le remplace vers 10 ans)"],
    items_en: ["Clean the dryer vent", "Check hoses under sinks and behind the dishwasher", "Re-caulk the tub if needed", "Degrease the range hood filter", "Note the water heater's age (replace around 10 years)"] },
  { id: "fall", icon: "🍂", month: 9, day: 20, fr: "Tournée d'automne", en: "Fall check-up",
    items_fr: ["Prépare le balcon pour l'hiver : meubles, boyaux, drains dégagés", "Vérifie le chauffage avant le premier froid", "Change les piles des détecteurs", "Entretiens l'échangeur d'air", "Trouve le robinet d'arrêt d'eau et assure-toi qu'il tourne"],
    items_en: ["Winterize the balcony: furniture, hoses, clear drains", "Check the heating before the first cold snap", "Replace alarm batteries", "Service the air exchanger", "Find the water shut-off valve and make sure it turns"] },
  { id: "winter", icon: "❄️", month: 11, day: 20, fr: "Tournée d'hiver", en: "Winter check-up",
    items_fr: ["Garde au moins 15 °C si tu pars : les tuyaux gelés sont un grand classique", "Vise 30 à 40 % d'humidité", "Garde les drains du balcon libres de neige et de glace", "Surveille la condensation et la moisissure aux fenêtres", "Rassemble tes papiers d'impôt : taxes, frais de condo"],
    items_en: ["Keep it at 15 °C or more when away: frozen pipes are a classic claim", "Aim for 30 to 40% humidity", "Keep balcony drains clear of snow and ice", "Watch for window condensation and mould", "Gather your tax papers: property tax, condo fees"] },
];

export const CITIES = [
  { id: "montreal", name: "Montréal" }, { id: "quebec", name: "Québec" }, { id: "laval", name: "Laval" },
  { id: "gatineau", name: "Gatineau" }, { id: "longueuil", name: "Longueuil" }, { id: "sherbrooke", name: "Sherbrooke" },
  { id: "levis", name: "Lévis" }, { id: "trois-rivieres", name: "Trois-Rivières" }, { id: "other", name: "Autre / Other" },
];

// Quebec legal warranty of good working order (OPC), for appliances bought on or after Oct 5, 2026.
export const LEGAL_WARRANTY_START = "2026-10-05";
export const APPLIANCE_KINDS = [
  { id: "fridge", fr: "Réfrigérateur", en: "Fridge", years: 6 },
  { id: "stove", fr: "Cuisinière", en: "Stove", years: 6 },
  { id: "washer", fr: "Laveuse", en: "Washer", years: 5 },
  { id: "dryer", fr: "Sécheuse", en: "Dryer", years: 5 },
  { id: "dishwasher", fr: "Lave-vaisselle", en: "Dishwasher", years: 5 },
  { id: "water-heater", fr: "Chauffe-eau", en: "Water heater", years: null },
  { id: "other", fr: "Autre", en: "Other", years: null },
];
