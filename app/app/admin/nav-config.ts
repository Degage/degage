import type { LucideIcon } from 'lucide-react';
import { BookOpen, Calculator, Car, FilePenLine, Layers, LineChart, MapPin, MessagesSquare, Settings, Settings2, Users } from 'lucide-react';

import { Permission } from '@/domain/permission.model';

export const MAIN_ITEMS: {
  translationKey: 'simulations' | 'users' | 'chatConversations' | 'documentation';
  href: string;
  icon: LucideIcon;
  permission: Permission;
}[] = [
  { translationKey: 'simulations', href: '/app/admin/simulations', icon: Calculator, permission: Permission.ADMIN },
  { translationKey: 'users', href: '/app/admin/users', icon: Users, permission: Permission.ADMIN },
  { translationKey: 'chatConversations', href: '/app/admin/chat-conversations', icon: MessagesSquare, permission: Permission.ADMIN },
  { translationKey: 'documentation', href: '/app/admin/documentation', icon: BookOpen, permission: Permission.ADMIN },
];

export const UNDER_CONSTRUCTION_ITEMS: {
  translationKey: 'carOnboardings' | 'contracts';
  href: string;
  icon: LucideIcon;
  permission: Permission;
}[] = [
  { translationKey: 'carOnboardings', href: '/app/admin/car-onboardings', icon: Car, permission: Permission.ADMIN },
  { translationKey: 'contracts', href: '/app/admin/contracts', icon: FilePenLine, permission: Permission.ADMIN },
];

/** Linked from the documentation admin “More” menu; listed in quick search (⌘K), not the sidebar. */
export const DOCUMENTATION_SUB_ITEMS: {
  translationKey: 'documentationGroups';
  href: string;
  icon: LucideIcon;
  permission: Permission;
}[] = [
  {
    translationKey: 'documentationGroups',
    href: '/app/admin/documentation-groups',
    icon: Layers,
    permission: Permission.ADMIN,
  },
];

export const CAR_SETTINGS_ITEMS: {
  translationKey: 'carBrands' | 'carTypes' | 'fuelTypes' | 'euroNorms' | 'carStickers' | 'roadAssistancePlans';
  href: string;
  permission: Permission;
}[] = [
  { translationKey: 'carBrands', href: '/app/admin/car-brands', permission: Permission.ADMIN },
  { translationKey: 'carTypes', href: '/app/admin/car-types', permission: Permission.ADMIN },
  { translationKey: 'fuelTypes', href: '/app/admin/fuel-types', permission: Permission.ADMIN },
  { translationKey: 'euroNorms', href: '/app/admin/euro-norms', permission: Permission.ADMIN },
  { translationKey: 'carStickers', href: '/app/admin/car-stickers', permission: Permission.ADMIN },
  { translationKey: 'roadAssistancePlans', href: '/app/admin/road-assistance-plans', permission: Permission.ADMIN },
];

export const CORE_SETTINGS_ITEMS: {
  translationKey: 'systemParameters' | 'featureFlags' | 'translationOverrides' | 'emailTemplates' | 'contractTypes' | 'roles';
  href: string;
  permission: Permission;
}[] = [
  { translationKey: 'roles', href: '/app/admin/roles', permission: Permission.ADMIN },
  { translationKey: 'systemParameters', href: '/app/admin/system-parameters', permission: Permission.ADMIN },
  { translationKey: 'featureFlags', href: '/app/admin/feature-flags', permission: Permission.ADMIN },
  { translationKey: 'translationOverrides', href: '/app/admin/translation-overrides', permission: Permission.ADMIN },
  { translationKey: 'emailTemplates', href: '/app/admin/email-templates', permission: Permission.ADMIN },
  { translationKey: 'contractTypes', href: '/app/admin/contract-types', permission: Permission.ADMIN },
];

export const SIMULATION_ITEMS: {
  translationKey:
    | 'carPriceEstimates'
    | 'carInfos'
    | 'insurers'
    | 'insurancePriceBenchmarks'
    | 'carTaxBaseRates'
    | 'carTaxFlatRates'
    | 'carTaxEuroNormAdjustments';
  href: string;
  permission: Permission;
}[] = [
  { translationKey: 'carPriceEstimates', href: '/app/admin/car-price-estimates', permission: Permission.ADMIN },
  { translationKey: 'carInfos', href: '/app/admin/car-infos', permission: Permission.ADMIN },
  { translationKey: 'insurers', href: '/app/admin/insurers', permission: Permission.ADMIN },
  { translationKey: 'insurancePriceBenchmarks', href: '/app/admin/insurance-price-benchmarks', permission: Permission.ADMIN },
  { translationKey: 'carTaxBaseRates', href: '/app/admin/car-tax-base-rates', permission: Permission.ADMIN },
  { translationKey: 'carTaxFlatRates', href: '/app/admin/car-tax-flat-rates', permission: Permission.ADMIN },
  { translationKey: 'carTaxEuroNormAdjustments', href: '/app/admin/car-tax-euro-norm-adjustments', permission: Permission.ADMIN },
];

export const GEO_SETTINGS_ITEMS: {
  translationKey: 'fiscalRegions' | 'towns' | 'hubs' | 'provinces';
  href: string;
  permission: Permission;
}[] = [
  { translationKey: 'fiscalRegions', href: '/app/admin/fiscal-regions', permission: Permission.ADMIN },
  { translationKey: 'towns', href: '/app/admin/towns', permission: Permission.ADMIN },
  { translationKey: 'hubs', href: '/app/admin/hubs', permission: Permission.ADMIN },
  { translationKey: 'provinces', href: '/app/admin/provinces', permission: Permission.ADMIN },
];

export type MainItemTranslationKey = (typeof MAIN_ITEMS)[number]['translationKey'];
export type UnderConstructionItemTranslationKey = (typeof UNDER_CONSTRUCTION_ITEMS)[number]['translationKey'];
export type CarSettingsTranslationKey = (typeof CAR_SETTINGS_ITEMS)[number]['translationKey'];
export type CoreSettingsTranslationKey = (typeof CORE_SETTINGS_ITEMS)[number]['translationKey'];
export type SimulationSettingsTranslationKey = (typeof SIMULATION_ITEMS)[number]['translationKey'];
export type GeoSettingsTranslationKey = (typeof GEO_SETTINGS_ITEMS)[number]['translationKey'];

/** All admin pages with titleKey for i18n. Used by sidebar (page title) and command palette. */
export const ALL_PAGE_ITEMS = [
  ...MAIN_ITEMS.map((i) => ({ ...i, titleKey: `${i.translationKey}.title` as const })),
  ...UNDER_CONSTRUCTION_ITEMS.map((i) => ({ ...i, titleKey: `${i.translationKey}.title` as const })),
  ...DOCUMENTATION_SUB_ITEMS.map((i) => ({ ...i, titleKey: `${i.translationKey}.title` as const })),
  ...CORE_SETTINGS_ITEMS.map((i) => ({ ...i, titleKey: `${i.translationKey}.title` as const })),
  ...CAR_SETTINGS_ITEMS.map((i) => ({ ...i, titleKey: `${i.translationKey}.title` as const })),
  ...SIMULATION_ITEMS.map((i) => ({ ...i, titleKey: `${i.translationKey}.title` as const })),
  ...GEO_SETTINGS_ITEMS.map((i) => ({ ...i, titleKey: `${i.translationKey}.title` as const })),
];

export const CORE_SETTINGS_GROUP_KEY = 'core' as const;
export const CAR_SETTINGS_GROUP_KEY = 'car' as const;
export const SIMULATION_SETTINGS_GROUP_KEY = 'simulation' as const;
export const GEO_SETTINGS_GROUP_KEY = 'geo' as const;

export const SIDEBAR_SETTINGS_ICONS = {
  core: Settings,
  car: Settings2,
  simulation: LineChart,
  geo: MapPin,
} as const;
