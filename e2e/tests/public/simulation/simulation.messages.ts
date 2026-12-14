export const SIMULATION_LOCALES = ['en', 'nl', 'fr'] as const;

export type SimulationLocale = (typeof SIMULATION_LOCALES)[number];

export type SimulationMessages = {
  situationHeading: string;
  carInfoHeading: string;
  successResultHeading: string;
  notOkResultHeading: string;
  existingCarTile: string;
  newCarTile: string;
  startSimulationCta: string;
  submitSimulationCta: string;
  searchPlaceholder: string;
  townLabel: string;
  brandLabel: string;
  fuelTypeLabel: string;
  fuelTypeName: string;
  carTypeLabel: string;
  mileageLabel: string;
  ownerKmLabel: string;
  purchaseAmountLabel: string;
  commercialVehicleLabel: string;
  commercialVehicleWarning: string;
  isNewCarLabel: string;
  categoryA: string;
};

export const simulationMessages: Record<SimulationLocale, SimulationMessages> = {
  en: {
    situationHeading: 'Does your car fit Dégage?',
    carInfoHeading: 'Tell us about your car',
    successResultHeading: 'Good news — your car is eligible',
    notOkResultHeading: 'This car is not eligible',
    existingCarTile: 'Check my current car',
    newCarTile: "A car I'm planning to buy",
    startSimulationCta: 'Start the simulation →',
    submitSimulationCta: 'Simulate my car →',
    searchPlaceholder: 'Search…',
    townLabel: 'Town',
    brandLabel: 'Brand',
    fuelTypeLabel: 'Fuel type',
    fuelTypeName: 'Gasoline',
    carTypeLabel: 'Car type / model',
    mileageLabel: 'Mileage',
    ownerKmLabel: 'Km per year',
    purchaseAmountLabel: 'Purchase amount (incl. VAT)',
    commercialVehicleLabel: 'Commercial vehicle',
    commercialVehicleWarning: 'Commercial vehicles and cars (partly) claimed as business expenses are not eligible for Dégage.',
    isNewCarLabel: 'New car',
    categoryA: 'Category A',
  },
  nl: {
    situationHeading: 'Past jouw wagen bij Dégage?',
    carInfoHeading: 'Vertel ons over je wagen',
    successResultHeading: 'Goed nieuws — deze wagen komt in aanmerking',
    notOkResultHeading: 'Deze wagen komt niet in aanmerking',
    existingCarTile: 'Mijn huidige wagen checken',
    newCarTile: 'Een wagen die ik wil kopen/net gekocht heb',
    startSimulationCta: 'Komt jouw wagen in aanmerking? →',
    submitSimulationCta: 'Simuleer mijn wagen →',
    searchPlaceholder: 'Zoeken…',
    townLabel: 'Gemeente',
    brandLabel: 'Merk',
    fuelTypeLabel: 'Brandstoftype',
    fuelTypeName: 'Benzine',
    carTypeLabel: 'Wagentype / model',
    mileageLabel: 'Kilometerstand',
    ownerKmLabel: 'Kilometer per jaar',
    purchaseAmountLabel: 'Aankoopbedrag (incl. btw)',
    commercialVehicleLabel: 'Bedrijfswagen',
    commercialVehicleWarning: 'Bedrijfswagens en wagens die (deels) als beroepskosten zijn ingebracht, komen niet in aanmerking voor Dégage.',
    isNewCarLabel: 'Nieuwe wagen?',
    categoryA: 'Categorie A',
  },
  fr: {
    situationHeading: 'Votre voiture convient-elle à Dégage?',
    carInfoHeading: 'Parlez-nous de votre voiture',
    successResultHeading: 'Bonne nouvelle — votre voiture est éligible',
    notOkResultHeading: "Cette voiture n'est pas éligible",
    existingCarTile: 'Vérifier ma voiture actuelle',
    newCarTile: 'Une voiture que je compte acheter',
    startSimulationCta: 'Lancer la simulation →',
    submitSimulationCta: 'Simuler ma voiture →',
    searchPlaceholder: 'Rechercher…',
    townLabel: 'Commune',
    brandLabel: 'Marque',
    fuelTypeLabel: 'Type de carburant',
    fuelTypeName: 'Essence',
    carTypeLabel: 'Type / modèle de voiture',
    mileageLabel: 'Kilométrage',
    ownerKmLabel: 'Km par an',
    purchaseAmountLabel: "Montant d'achat (TVA incl.)",
    commercialVehicleLabel: 'Véhicule utilitaire',
    commercialVehicleWarning:
      'Les véhicules utilitaires et les voitures (partiellement) déduites comme frais professionnels ne sont pas éligibles pour Dégage.',
    isNewCarLabel: 'Véhicule neuf',
    categoryA: 'Catégorie A',
  },
};
