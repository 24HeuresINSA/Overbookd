import {
  BORROW_GEARS,
  READ_LOGISTIC_INVENTORY,
  READ_SIGNAGE_CATALOG,
  VIEW_GEAR_DASHBOARD,
  VIEW_LOCATION,
} from "@overbookd/permission";
import {
  BORROW_GEARS_URL,
  GEAR_DASHBOARD_URL,
  LOCATION_URL,
  LOGISTIC_INVENTORY_URL,
  SIGNAGE_CATALOG_URL,
} from "@overbookd/web-page";
import type { HiddenPage, Page, PageInSummary } from "./summary-pages";

const LOGISTIC_INVENTORY_PAGE: PageInSummary = {
  icon: "mdi-warehouse",
  title: "Inventaire Matos",
  permission: READ_LOGISTIC_INVENTORY,
  to: LOGISTIC_INVENTORY_URL,
  description:
    "Permet de gérer le catalogue du matériel et de compter celui appartenant à l'association",
  mobileSupport: false,
  canBeFavorite: true,
  hasParam: false,
  keywords: [
    "inventaire-matos",
    "catalogue-matos",
    "catalogue-materiel",
    "equipement",
    "logistique",
    "stock",
  ],
};

const GEAR_DASHBOARD_PAGE: PageInSummary = {
  icon: "mdi-chart-histogram",
  title: "Récap Matos",
  permission: VIEW_GEAR_DASHBOARD,
  to: GEAR_DASHBOARD_URL,
  description:
    "Permet de visualiser l'évolution du besoin / stock du matos sur l'année",
  mobileSupport: false,
  canBeFavorite: true,
  hasParam: false,
  keywords: ["recap-matos", "dashboard", "demandes-matos", "demandes-materiel"],
};

const BORROW_GEARS_LIST_PAGE: PageInSummary = {
  icon: "mdi-store-clock",
  title: "Fiches Emprunt",
  permission: BORROW_GEARS,
  to: BORROW_GEARS_URL,
  description: "Permet de gérer les emprunts de matériel",
  mobileSupport: false,
  canBeFavorite: true,
  hasParam: false,
  keywords: ["fiches-emprunts", "materiel", "matos"],
};

const BORROW_GEARS_PAGE: HiddenPage = {
  title: "Fiche Emprunt",
  permission: BORROW_GEARS,
  to: BORROW_GEARS_URL,
  mobileSupport: false,
  canBeFavorite: false,
  hasParam: true,
};

const LOCATION_PAGE: PageInSummary = {
  icon: "mdi-map-marker",
  title: "Lieux de la Signa",
  permission: VIEW_LOCATION,
  to: LOCATION_URL,
  description:
    "Permet de définir l'ensemble des lieux disponible sur le festival",
  mobileSupport: false,
  canBeFavorite: true,
  hasParam: false,
  keywords: [
    "lieux-de-la-signa",
    "lieux-signaletique",
    "localisation",
    "carte",
    "plan",
  ],
};

const SIGNAGE_CATALOG_PAGE: PageInSummary = {
  icon: "mdi-bookshelf",
  title: "Catalogue Signa",
  permission: READ_SIGNAGE_CATALOG,
  to: SIGNAGE_CATALOG_URL,
  description:
    "Permet de définir l'ensemble de la signalétique disponible sur le festival",
  mobileSupport: false,
  canBeFavorite: true,
  hasParam: false,
  keywords: [
    "catalogue-signaletique",
    "panneau",
    "affiche",
    "bache",
    "pancarte",
  ],
};

export const LOGISTIC_SUMMARY_PAGES: PageInSummary[] = [
  LOGISTIC_INVENTORY_PAGE,
  GEAR_DASHBOARD_PAGE,
  BORROW_GEARS_LIST_PAGE,
  LOCATION_PAGE,
  SIGNAGE_CATALOG_PAGE,
];

export const LOGISTIC_PAGES: Page[] = [
  ...LOGISTIC_SUMMARY_PAGES,
  BORROW_GEARS_PAGE,
];
