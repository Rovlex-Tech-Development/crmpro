/**
 * Names for the demo data. Every developer, project, agency and person here
 * is fictional: real Egyptian developers and compounds (and real people) must
 * not appear in a demo that is shown to clients and investors.
 */
import { TenantStatus } from '@prisma/client';
import type { DemoSourceProfile } from './demo-dataset';

export const PLAN_IDS = {
  starter: '11111111-1111-4111-8111-111111111101',
  growth: '11111111-1111-4111-8111-111111111102',
  enterprise: '11111111-1111-4111-8111-111111111103',
  custom: '11111111-1111-4111-8111-111111111104',
} as const;

export type PlanKey = keyof typeof PLAN_IDS;

export interface DemoDeveloper {
  key: string;
  name: string;
}

export const DEMO_DEVELOPERS: readonly DemoDeveloper[] = [
  { key: 'nileCrest', name: 'Nile Crest Developments' },
  { key: 'meridian', name: 'Meridian Misr' },
  { key: 'sandstone', name: 'Sandstone Group' },
  { key: 'lotusRidge', name: 'Lotus Ridge Developments' },
  { key: 'cedarBay', name: 'Cedar Bay Developments' },
  { key: 'talia', name: 'Talia Properties' },
  { key: 'coastline', name: 'Coastline Resorts' },
];

export interface DemoProject {
  key: string;
  developer: string;
  name: string;
  location: string;
  description: string;
  popularity: number;
  priceMin: number;
  priceMax: number;
  units: readonly string[];
  delivery: string;
}

export const DEMO_PROJECTS: readonly DemoProject[] = [
  {
    key: 'nileCrestNewCairo',
    developer: 'nileCrest',
    name: 'Nile Crest New Cairo',
    location: 'New Cairo',
    description: 'Gated compound on the 90th Street axis: apartments around a central park, townhouses and twin houses on the edges.',
    popularity: 8,
    priceMin: 12_000_000,
    priceMax: 35_000_000,
    units: ['Apartment', 'Townhouse', 'Twin House'],
    delivery: '2028',
  },
  {
    key: 'nileCrestWest',
    developer: 'nileCrest',
    name: 'Nile Crest West',
    location: '6th of October',
    description: 'Low-rise compound near the Dahshur link with a clubhouse, a sports hub and standalone villas.',
    popularity: 5,
    priceMin: 8_000_000,
    priceMax: 22_000_000,
    units: ['Apartment', 'Townhouse', 'Villa'],
    delivery: '2027',
  },
  {
    key: 'wadiLina',
    developer: 'nileCrest',
    name: 'Wadi Lina',
    location: '6th of October',
    description: 'Large mixed-use city with phased launches; entry-level apartments with long payment plans.',
    popularity: 6,
    priceMin: 4_500_000,
    priceMax: 14_000_000,
    units: ['Apartment', 'Duplex', 'Townhouse'],
    delivery: '2029',
  },
  {
    key: 'meridianHeights',
    developer: 'meridian',
    name: 'Meridian Heights',
    location: 'New Cairo',
    description: 'Premium towers and villas with golf-course views. Most units are delivered and ready to move.',
    popularity: 5,
    priceMin: 15_000_000,
    priceMax: 60_000_000,
    units: ['Apartment', 'Penthouse', 'Villa'],
    delivery: 'Ready to move',
  },
  {
    key: 'amberwood',
    developer: 'meridian',
    name: 'Amberwood',
    location: 'New Cairo',
    description: 'Family compound around a landscaped valley, with schools and a retail strip inside the gates.',
    popularity: 7,
    priceMin: 10_000_000,
    priceMax: 30_000_000,
    units: ['Apartment', 'Townhouse', 'Twin House'],
    delivery: '2027',
  },
  {
    key: 'sandstoneCity',
    developer: 'sandstone',
    name: 'Sandstone City',
    location: 'New Cairo',
    description: 'Established city-scale development with its own services; the resale market is active.',
    popularity: 9,
    priceMin: 4_000_000,
    priceMax: 14_000_000,
    units: ['Apartment', 'Apartment', 'Villa'],
    delivery: 'Ready to move',
  },
  {
    key: 'sandstoneGardens',
    developer: 'sandstone',
    name: 'Sandstone Gardens',
    location: 'New Cairo',
    description: 'Mature neighbourhood of mid-rise buildings, popular with first-time buyers.',
    popularity: 4,
    priceMin: 3_000_000,
    priceMax: 9_000_000,
    units: ['Apartment'],
    delivery: 'Ready to move',
  },
  {
    key: 'rawdaPark',
    developer: 'sandstone',
    name: 'Rawda Park',
    location: 'Mostakbal City',
    description: 'New launch next to the Suez Road with compact apartments and duplexes on 10-year plans.',
    popularity: 6,
    priceMin: 3_500_000,
    priceMax: 10_000_000,
    units: ['Apartment', 'Duplex', 'Townhouse'],
    delivery: '2029',
  },
  {
    key: 'eastline',
    developer: 'sandstone',
    name: 'Eastline Residences',
    location: 'New Cairo',
    description: 'Urban residences above a shopping district, close to the American University area.',
    popularity: 4,
    priceMin: 8_000_000,
    priceMax: 20_000_000,
    units: ['Apartment', 'Penthouse'],
    delivery: '2028',
  },
  {
    key: 'lotusRidgePark',
    developer: 'lotusRidge',
    name: 'Lotus Ridge Park',
    location: 'New Cairo',
    description: 'Green compound with a lake district; villas sell out fast at each launch.',
    popularity: 7,
    priceMin: 6_000_000,
    priceMax: 18_000_000,
    units: ['Apartment', 'Villa', 'Townhouse'],
    delivery: '2028',
  },
  {
    key: 'cypressWalk',
    developer: 'lotusRidge',
    name: 'Cypress Walk',
    location: 'New Capital',
    description: 'Residential district near the government quarter with a central boulevard.',
    popularity: 5,
    priceMin: 5_000_000,
    priceMax: 14_000_000,
    units: ['Apartment', 'Duplex'],
    delivery: '2027',
  },
  {
    key: 'canalDistrict',
    developer: 'cedarBay',
    name: 'The Canal District',
    location: 'New Cairo',
    description: 'Luxury apartments and penthouses along a water feature, aimed at high-net-worth buyers.',
    popularity: 3,
    priceMin: 25_000_000,
    priceMax: 80_000_000,
    units: ['Apartment', 'Penthouse'],
    delivery: 'Ready to move',
  },
  {
    key: 'cedarBayZayed',
    developer: 'cedarBay',
    name: 'Cedar Bay Sheikh Zayed',
    location: 'Sheikh Zayed',
    description: 'Boutique compound off the Cairo–Alex desert road with duplexes and garden apartments.',
    popularity: 4,
    priceMin: 6_000_000,
    priceMax: 16_000_000,
    units: ['Apartment', 'Duplex'],
    delivery: '2029',
  },
  {
    key: 'taliaGardens',
    developer: 'talia',
    name: 'Talia Gardens',
    location: 'New Cairo',
    description: 'Mid-size compound with private gardens for ground floors and a large sports club.',
    popularity: 5,
    priceMin: 9_000_000,
    priceMax: 28_000_000,
    units: ['Apartment', 'Townhouse', 'Villa'],
    delivery: '2028',
  },
  {
    key: 'azureBay',
    developer: 'coastline',
    name: 'Azure Bay',
    location: 'North Coast',
    description: 'Beachfront resort with chalets and twin houses; summer delivery for the first phase.',
    popularity: 6,
    priceMin: 7_000_000,
    priceMax: 25_000_000,
    units: ['Chalet', 'Twin House', 'Villa'],
    delivery: '2027',
  },
  {
    key: 'silverDunes',
    developer: 'coastline',
    name: 'Silver Dunes',
    location: 'North Coast',
    description: 'Lagoon-front chalets on 8-year plans, popular with investors renting out in summer.',
    popularity: 5,
    priceMin: 5_000_000,
    priceMax: 15_000_000,
    units: ['Chalet', 'Villa'],
    delivery: '2028',
  },
];

/** The "Unit type" custom field options (every project unit is one of them). */
export const UNIT_TYPES = ['Apartment', 'Duplex', 'Penthouse', 'Townhouse', 'Twin House', 'Villa', 'Chalet'] as const;
export const DELIVERY_YEARS = ['Ready to move', '2027', '2028', '2029', '2030'] as const;

/** A smaller agency's lead sources (Prime Estates has its own, richer mix). */
export const AGENCY_SOURCE_PROFILES: readonly DemoSourceProfile[] = [
  { name: 'Facebook Ads', volume: 30, quality: 0.6 },
  { name: 'Website', volume: 12, quality: 1 },
  { name: 'Referral', volume: 7, quality: 2.2 },
  { name: 'Manual', volume: 8, quality: 1 },
];

export interface AgencyUser {
  name: string;
  role: 'owner' | 'manager' | 'agent';
  /** Days after the workspace was created that they joined. */
  joinedAfterDays?: number;
}

export interface AgencyContract {
  name: string;
  plan: PlanKey;
  price: number;
  frequency: 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  method: 'BANK_TRANSFER' | 'CHEQUE' | 'INSTAPAY' | 'OTHER';
  /** Contract length; trials last `trialDays`. */
  months?: number;
  trialDays?: number;
  discountPercent?: number;
  notes?: string;
}

export interface AgencySpec {
  /** Index used in the agency's fixed ids (2 hex digits). */
  index: number;
  id: string;
  slug: string;
  name: string;
  /** Staff email domain. */
  domain: string;
  status: TenantStatus;
  createdDaysAgo: number;
  /** Suspended agencies stopped working this many days ago. */
  suspendedDaysAgo?: number;
  contract: AgencyContract;
  users: AgencyUser[];
  projects: string[];
  targetLeads: number;
}

export function agencyId(index: number): string {
  return `22222222-2222-4222-8222-b${hex(index)}000000000`;
}

export function hex(index: number): string {
  return index.toString(16).padStart(2, '0');
}

/** The other agencies on the platform (Prime Estates is the main demo). */
export const OTHER_AGENCIES: readonly AgencySpec[] = [
  {
    index: 2,
    // Kept from earlier seeds.
    id: '22222222-2222-4222-8222-222222222202',
    slug: 'sunrise-properties',
    name: 'Sunrise Properties',
    domain: 'sunriseproperties.com',
    status: TenantStatus.TRIAL,
    createdDaysAgo: 9,
    contract: { name: 'Sunrise Properties – Starter trial', plan: 'starter', price: 0, frequency: 'MONTHLY', method: 'OTHER', trialDays: 14, notes: '14-day free trial. Follow up on day 10 about the Growth plan.' },
    users: [
      { name: 'Amr Shalaby', role: 'owner' },
      { name: 'Reem Saleh', role: 'agent', joinedAfterDays: 1 },
      { name: 'Ziad Kamal', role: 'agent', joinedAfterDays: 2 },
    ],
    projects: ['sandstoneCity', 'wadiLina', 'lotusRidgePark'],
    targetLeads: 28,
  },
  {
    index: 3,
    id: agencyId(3),
    slug: 'delta-homes',
    name: 'Delta Homes Brokerage',
    domain: 'deltahomes.com',
    status: TenantStatus.ACTIVE,
    createdDaysAgo: 300,
    contract: { name: 'Delta Homes – Growth (annual)', plan: 'growth', price: 7_500, frequency: 'MONTHLY', method: 'BANK_TRANSFER', months: 12 },
    users: [
      { name: 'Waleed Soliman', role: 'owner' },
      { name: 'Rania Helmy', role: 'manager' },
      { name: 'Islam Hegazy', role: 'agent' },
      { name: 'Malak Fawzy', role: 'agent' },
      { name: 'Hossam Osman', role: 'agent', joinedAfterDays: 20 },
      { name: 'Nesma Tawfik', role: 'agent', joinedAfterDays: 60 },
      { name: 'Fady Girgis', role: 'agent', joinedAfterDays: 120 },
      { name: 'Aya Ramadan', role: 'agent', joinedAfterDays: 210 },
    ],
    projects: ['nileCrestNewCairo', 'sandstoneCity', 'rawdaPark', 'lotusRidgePark', 'taliaGardens', 'amberwood'],
    targetLeads: 420,
  },
  {
    index: 4,
    id: agencyId(4),
    slug: 'golden-square',
    name: 'Golden Square Properties',
    domain: 'goldensquare.com',
    status: TenantStatus.ACTIVE,
    createdDaysAgo: 180,
    contract: { name: 'Golden Square – Growth (annual)', plan: 'growth', price: 20_000, frequency: 'QUARTERLY', method: 'CHEQUE', months: 12 },
    users: [
      { name: 'Ghada Naguib', role: 'owner' },
      { name: 'Tarek Zaki', role: 'manager' },
      { name: 'Laila Sharaf', role: 'agent' },
      { name: 'Marwan Yehia', role: 'agent' },
      { name: 'Farida Khalil', role: 'agent', joinedAfterDays: 40 },
      { name: 'Belal Morsy', role: 'agent', joinedAfterDays: 90 },
    ],
    projects: ['meridianHeights', 'canalDistrict', 'eastline', 'amberwood'],
    targetLeads: 260,
  },
  {
    index: 5,
    id: agencyId(5),
    slug: 'sahel-coast',
    name: 'Sahel Coast Realty',
    domain: 'sahelcoastrealty.com',
    status: TenantStatus.ACTIVE,
    createdDaysAgo: 120,
    contract: { name: 'Sahel Coast – Starter (6 months)', plan: 'starter', price: 3_000, frequency: 'MONTHLY', method: 'INSTAPAY', months: 6 },
    users: [
      { name: 'Sherif Badawy', role: 'owner' },
      { name: 'Jana Ezzat', role: 'agent' },
      { name: 'Adham Rizk', role: 'agent', joinedAfterDays: 15 },
      { name: 'Doaa Lotfy', role: 'agent', joinedAfterDays: 70 },
    ],
    projects: ['azureBay', 'silverDunes'],
    targetLeads: 95,
  },
  {
    index: 6,
    id: agencyId(6),
    slug: 'maadi-square',
    name: 'Maadi Square Realty',
    domain: 'maadisquare.com',
    status: TenantStatus.ACTIVE,
    createdDaysAgo: 75,
    contract: { name: 'Maadi Square – Growth (annual)', plan: 'growth', price: 8_000, frequency: 'MONTHLY', method: 'BANK_TRANSFER', months: 12 },
    users: [
      { name: 'Heba Wahba', role: 'owner' },
      { name: 'Ehab Samir', role: 'manager' },
      { name: 'Nada Farouk', role: 'agent' },
      { name: 'Kirollos Wahba', role: 'agent' },
      { name: 'Mai Abdelfattah', role: 'agent', joinedAfterDays: 30 },
    ],
    projects: ['rawdaPark', 'cypressWalk', 'sandstoneGardens', 'eastline'],
    targetLeads: 140,
  },
  {
    index: 7,
    id: agencyId(7),
    slug: 'riverside-realty',
    name: 'Riverside Realty Group',
    domain: 'riversiderealty.com',
    status: TenantStatus.ACTIVE,
    createdDaysAgo: 210,
    contract: { name: 'Riverside Realty – Custom (annual)', plan: 'custom', price: 32_000, frequency: 'MONTHLY', method: 'BANK_TRANSFER', months: 12, discountPercent: 10, notes: 'Two branches. Custom limits agreed for 40 seats.' },
    users: [
      { name: 'Moataz Sabry', role: 'owner' },
      { name: 'Shereen Adel', role: 'manager' },
      { name: 'Hany Gamal', role: 'manager', joinedAfterDays: 30 },
      { name: 'Engy Mostafa', role: 'agent' },
      { name: 'Sameh Ali', role: 'agent' },
      { name: 'Habiba Saleh', role: 'agent' },
      { name: 'Wael Hamdy', role: 'agent', joinedAfterDays: 25 },
      { name: 'Marina Naguib', role: 'agent', joinedAfterDays: 50 },
      { name: 'Essam Shawky', role: 'agent', joinedAfterDays: 80 },
      { name: 'Lobna Zaki', role: 'agent', joinedAfterDays: 130 },
      { name: 'Ramy Helmy', role: 'agent', joinedAfterDays: 160 },
    ],
    projects: ['nileCrestNewCairo', 'nileCrestWest', 'wadiLina', 'meridianHeights', 'cedarBayZayed', 'cypressWalk', 'azureBay'],
    targetLeads: 380,
  },
  {
    index: 8,
    id: agencyId(8),
    slug: 'orchid-realty',
    name: 'Orchid Realty',
    domain: 'orchidrealty.com',
    status: TenantStatus.SUSPENDED,
    createdDaysAgo: 160,
    suspendedDaysAgo: 18,
    contract: { name: 'Orchid Realty – Starter (annual)', plan: 'starter', price: 3_000, frequency: 'MONTHLY', method: 'BANK_TRANSFER', months: 12 },
    users: [
      { name: 'Nader Farouk', role: 'owner' },
      { name: 'Basma Ibrahim', role: 'agent' },
      { name: 'Yasser Kamal', role: 'agent', joinedAfterDays: 35 },
    ],
    projects: ['cedarBayZayed', 'nileCrestWest'],
    targetLeads: 120,
  },
  {
    index: 9,
    id: agencyId(9),
    slug: 'alex-bay',
    name: 'Alex Bay Properties',
    domain: 'alexbayproperties.com',
    status: TenantStatus.TRIAL,
    createdDaysAgo: 4,
    contract: { name: 'Alex Bay – Starter trial', plan: 'starter', price: 0, frequency: 'MONTHLY', method: 'OTHER', trialDays: 14, notes: '14-day free trial. Interested in North Coast projects.' },
    users: [
      { name: 'Christine Girgis', role: 'owner' },
      { name: 'Mina Wahba', role: 'agent', joinedAfterDays: 1 },
    ],
    projects: ['azureBay', 'silverDunes'],
    targetLeads: 12,
  },
  {
    index: 10,
    id: agencyId(10),
    slug: 'cornerstone-homes',
    name: 'Cornerstone Homes',
    domain: 'cornerstonehomes.com',
    status: TenantStatus.TRIAL,
    createdDaysAgo: 13,
    contract: { name: 'Cornerstone Homes – Growth trial', plan: 'growth', price: 0, frequency: 'MONTHLY', method: 'OTHER', trialDays: 14, notes: '14-day trial on Growth. Decision expected after the team review.' },
    users: [
      { name: 'Ayman Hamdy', role: 'owner' },
      { name: 'Noha Sabry', role: 'manager', joinedAfterDays: 1 },
      { name: 'Omar Tawfik', role: 'agent', joinedAfterDays: 1 },
      { name: 'Sara Fathy', role: 'agent', joinedAfterDays: 3 },
    ],
    projects: ['lotusRidgePark', 'taliaGardens', 'amberwood'],
    targetLeads: 34,
  },
];
