import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AdminNotification,
  AdminRole,
  AuditLogEntry,
  CampaignRecord,
  CategoryMeta,
  CmsSiteConfig,
  CmsVersionSnapshot,
  CouponRecord,
  DiningTable,
  ExpenseRecord,
  IngredientRecord,
  LoyaltyMember,
  MediaAsset,
  MenuItem,
  NewsletterSubscriber,
  OrderRecord,
  PermissionKey,
  PublicUser,
  PurchaseRecord,
  RefundRecord,
  ReservationRecord,
  RestaurantSettings,
  ReviewRecord,
  SupplierRecord,
  SystemConfig,
  UserAddress,
} from '../src/types/index.ts';
import {
  createDefaultCmsConfig,
  createDefaultSystemConfig,
  createSeedAuditLogs,
  createSeedCampaigns,
  createSeedExpenses,
  createSeedIngredients,
  createSeedLoyalty,
  createSeedMediaLibrary,
  createSeedNewsletter,
  createSeedNotifications,
  createSeedPurchases,
  createSeedRefunds,
  createSeedReviews,
  createSeedSuppliers,
  estimateDishCost,
} from './defaults.ts';
import { broadcastAdminEvent } from './events.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: 'customer' | 'admin';
  addresses: UserAddress[];
  favorites: string[];
  createdAt: string;
}

export interface StoredAdminStaff {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  permissions: PermissionKey[];
  active: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface StoreSchema {
  adminCredentialHash: string | null;
  adminStaff: StoredAdminStaff[];
  categories: CategoryMeta[];
  menu: MenuItem[];
  users: StoredUser[];
  orders: OrderRecord[];
  tables: DiningTable[];
  reservations: ReservationRecord[];
  coupons: CouponRecord[];
  settings: RestaurantSettings;
  systemConfig: SystemConfig;
  messages: ContactMessage[];
  ingredients: IngredientRecord[];
  suppliers: SupplierRecord[];
  purchases: PurchaseRecord[];
  reviews: ReviewRecord[];
  expenses: ExpenseRecord[];
  refunds: RefundRecord[];
  campaigns: CampaignRecord[];
  newsletter: NewsletterSubscriber[];
  loyaltyMembers: LoyaltyMember[];
  mediaLibrary: MediaAsset[];
  notifications: AdminNotification[];
  auditLogs: AuditLogEntry[];
  cmsDraft: CmsSiteConfig;
  cmsPublished: CmsSiteConfig;
  cmsVersions: CmsVersionSnapshot[];
}

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const SEED_STORE_PATH = path.resolve(process.cwd(), 'data', 'store.json');
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'qinglin-data')
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

export function toPublicUser(u: StoredUser): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    addresses: u.addresses,
    favorites: u.favorites,
    createdAt: u.createdAt,
  };
}

function daysAgoIso(daysAgo: number, hour = 19, minute = 15): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function daysAheadDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

const INITIAL_CATEGORIES: CategoryMeta[] = [
  { id: 'signature-starters', name: 'Signature Starters', chineseName: '前菜', description: 'Chilled botanicals, cured delicacies, and crisp first impressions.' },
  { id: 'traditional-soups', name: 'Traditional Soups', chineseName: '汤羹', description: 'Double-boiled broths clarified over gentle overnight fire.' },
  { id: 'handmade-dumplings', name: 'Handmade Dumplings', chineseName: '点心', description: 'Eighteen-fold pleats folded to order each morning.' },
  { id: 'wok-fried-noodles', name: 'Wok-Fried Noodles', chineseName: '炒面', description: 'High-heat wok hei tossing hand-pulled egg noodles and aromatics.' },
  { id: 'signature-fried-rice', name: 'Signature Fried Rice', chineseName: '炒饭', description: 'Aged jasmine grains separated cleanly over roaring flame.' },
  { id: 'chinese-chicken', name: 'Chinese Chicken', chineseName: '禽馔', description: 'Free-range heritage poultry lacquered, poached, or crisp-fried.' },
  { id: 'premium-beef', name: 'Premium Beef', chineseName: '牛肉', description: 'Dry-aged cuts and marbled Wagyu paired with fermented sauces.' },
  { id: 'seafood-selection', name: 'Seafood Selection', chineseName: '海味', description: 'Live tank lobster, wild turbot, and seasonal coastal harvests.' },
  { id: 'vegetarian-collection', name: 'Vegetarian Collection', chineseName: '素膳', description: 'Mountain mushrooms, silken house tofu, and orchard greens.' },
  { id: 'chefs-signature', name: "Chef's Signature", chineseName: '主厨', description: 'House-defining dishes developed by Chef Liang Wei.' },
  { id: 'desserts', name: 'Desserts', chineseName: '甜品', description: 'Delicate floral infusions, black sesame, and chilled stone fruit.' },
  { id: 'beverages', name: 'Beverages', chineseName: '茶饮', description: 'Single-origin mountain oolongs, baijiu pairings, and zero-proof infusions.' },
];

const INITIAL_MENU: MenuItem[] = [
  {
    id: 'dish-peking-duck',
    name: 'Orchard-Wood Peking Duck',
    chineseName: '果木烤鸭',
    category: 'chefs-signature',
    description: 'Air-dried for 48 hours and roasted over applewood until glassy crisp. Carved tableside with lotus pancakes, scallion brushes, and 5-year aged plum glaze.',
    price: 88,
    image: '/src/assets/images/dish_peking_duck_1797610730190.jpg',
    artVariant: 'lacquer',
    ingredients: ['Heritage duck', 'Applewood smoke', 'Maltose glaze', 'Mandarin pancakes', 'Scallion', 'Aged plum sauce'],
    dietary: [],
    spiceLevel: 0,
    featured: true,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 28,
    customizations: [
      {
        id: 'portion',
        name: 'Service Size',
        required: true,
        options: [
          { id: 'half', label: 'Half Duck (2 Guests)', priceDelta: 0 },
          { id: 'whole', label: 'Whole Duck (4 Guests)', priceDelta: 68 },
        ],
      },
      {
        id: 'pairing',
        name: 'Condiment Addition',
        options: [
          { id: 'classic', label: 'Classic Plum & Scallion', priceDelta: 0 },
          { id: 'caviar', label: 'Oscietra Caviar Skin Bite', priceDelta: 34 },
        ],
      },
    ],
  },
  {
    id: 'dish-xiaolongbao',
    name: 'Crab Roe Xiaolongbao',
    chineseName: '蟹粉小笼',
    category: 'handmade-dumplings',
    description: 'Translucent 18-fold wrappers enveloping golden hairy-crab broth and heritage pork. Served steaming in seasoned bamboo with aged Zhenjiang vinegar and young ginger.',
    price: 22,
    image: '/src/assets/images/dish_xiaolongbao_1797610730283.jpg',
    artVariant: 'bamboo',
    ingredients: ['Fresh crab roe', 'Pork aspic broth', 'Wheat pastry', 'Zhenjiang black vinegar', 'Young ginger'],
    dietary: ['Shellfish'],
    spiceLevel: 0,
    featured: true,
    popular: true,
    seasonal: true,
    available: true,
    prepTimeMins: 14,
    customizations: [
      {
        id: 'count',
        name: 'Basket Size',
        required: true,
        options: [
          { id: '6pc', label: '6 Pieces', priceDelta: 0 },
          { id: '10pc', label: '10 Pieces', priceDelta: 12 },
        ],
      },
    ],
  },
  {
    id: 'dish-lobster-noodles',
    name: 'Braised Lobster Yi Mein',
    chineseName: '龙虾伊面',
    category: 'wok-fried-noodles',
    description: 'Poached Maine lobster tossed in roaring wok heat with springy braised egg noodles, charred baby bok choy, spring onion oil, and ginger ribbons.',
    price: 54,
    image: '/src/assets/images/dish_lobster_noodles_1797610730336.jpg',
    artVariant: 'celadon',
    ingredients: ['Maine lobster', 'Artisanal yi mein noodles', 'Scallion oil', 'Baby bok choy', 'Aged superior soy'],
    dietary: ['Shellfish'],
    spiceLevel: 0,
    featured: true,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 18,
    customizations: [
      {
        id: 'style',
        name: 'Preparation Style',
        required: true,
        options: [
          { id: 'ginger-scallion', label: 'Ginger & Scallion Oil', priceDelta: 0 },
          { id: 'xo', label: 'House Scallop XO Sauce', priceDelta: 9 },
        ],
      },
    ],
  },
  {
    id: 'dish-wagyu-mapo',
    name: 'Seared Wagyu Mapo Tofu',
    chineseName: '和牛麻婆豆腐',
    category: 'premium-beef',
    description: 'Custard-soft house tofu folded with seared A5 Miyazaki Wagyu cubes in three-year fermented Pixian bean oil and crushed green Hanyuan peppercorns.',
    price: 42,
    image: '/src/assets/images/dish_wagyu_mapo_1797610731232.jpg',
    artVariant: 'plum',
    ingredients: ['A5 Wagyu beef', 'Silken house tofu', 'Pixian doubanjiang', 'Green Sichuan peppercorn', 'Leek greens'],
    dietary: [],
    spiceLevel: 2,
    featured: true,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 16,
    customizations: [
      {
        id: 'heat',
        name: 'Peppercorn & Heat',
        required: true,
        options: [
          { id: 'mild', label: 'Gentle Aroma', priceDelta: 0 },
          { id: 'medium', label: 'Classic Numbing', priceDelta: 0 },
          { id: 'bold', label: 'Sichuan Bold', priceDelta: 0 },
        ],
      },
      {
        id: 'rice',
        name: 'Accompaniment',
        options: [
          { id: 'none', label: 'Dish Only', priceDelta: 0 },
          { id: 'wuchang', label: 'Steamed Wuchang Rice', priceDelta: 5 },
        ],
      },
    ],
  },
  {
    id: 'dish-smashed-cucumber',
    name: 'Smoked Garlic Persian Cucumber',
    chineseName: '手拍黄瓜',
    category: 'signature-starters',
    description: 'Chilled heirloom cucumbers gently bruised and dressed with cold-pressed toasted sesame oil, white balsamic vinegar, and crisp roasted chili flakes.',
    price: 14,
    artVariant: 'celadon',
    ingredients: ['Persian cucumber', 'Black garlic', 'Toasted sesame oil', 'Chinkiang vinegar', 'Chili threads'],
    dietary: ['Vegetarian', 'Vegan', 'Gluten-Free'],
    spiceLevel: 1,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 8,
  },
  {
    id: 'dish-drunken-abalone',
    name: 'Shaoxing Drunken Abalone',
    chineseName: '花雕醉鲍鱼',
    category: 'signature-starters',
    description: 'Wild Pacific abalone poached gently and cured overnight in 15-year aged Shaoxing yellow wine, goji berry, and citrus peel.',
    price: 34,
    artVariant: 'porcelain',
    ingredients: ['Wild abalone', '15-year Shaoxing wine', 'Goji berry', 'Tangerine peel', 'Rock sugar'],
    dietary: ['Shellfish', 'Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: true,
    available: true,
    prepTimeMins: 10,
  },
  {
    id: 'dish-matsutake-consomme',
    name: 'Double-Boiled Matsutake Broth',
    chineseName: '松茸清鸡汤',
    category: 'traditional-soups',
    description: 'Crystal-clear chicken consommé steamed for six hours in Yixing clay with Yunnan matsutake mushrooms and lotus seed.',
    price: 26,
    artVariant: 'tea',
    ingredients: ['Yunnan matsutake', 'Free-range hen', 'Lotus seed', 'Dried scallop', 'Mountain spring water'],
    dietary: ['Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: true,
    available: true,
    prepTimeMins: 12,
  },
  {
    id: 'dish-hot-sour-soup',
    name: 'Imperial Black Pepper Soup',
    chineseName: '琥珀酸辣羹',
    category: 'traditional-soups',
    description: 'Silken ribbons of bamboo shoot, wood-ear mushroom, heirloom tofu, and poached egg finished with aged Shanxi vinegar and freshly cracked white pepper.',
    price: 18,
    artVariant: 'lacquer',
    ingredients: ['Bamboo shoots', 'Black wood-ear', 'Silken tofu', 'Shanxi mature vinegar', 'White pepper'],
    dietary: ['Vegetarian'],
    spiceLevel: 1,
    featured: false,
    popular: false,
    seasonal: false,
    available: true,
    prepTimeMins: 10,
  },
  {
    id: 'dish-truffle-har-gow',
    name: 'Black Truffle Crystal Har Gow',
    chineseName: '黑松露虾饺',
    category: 'handmade-dumplings',
    description: 'Delicate jade-tinted starch parcels filled with wild sweet shrimp, crisp water chestnut, and shaved Perigord truffle.',
    price: 24,
    artVariant: 'porcelain',
    ingredients: ['Wild shrimp', 'Black truffle', 'Water chestnut', 'Wheat starch', 'Bamboo shoot'],
    dietary: ['Shellfish'],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 14,
  },
  {
    id: 'dish-dan-dan',
    name: 'Hand-Cut Sesame Dan Dan',
    chineseName: '手工担担面',
    category: 'wok-fried-noodles',
    description: 'Alkaline house noodles cloaked in stone-ground white sesame paste, crispy preserved mustard greens, roasted peanut crumble, and fragrant chili oil.',
    price: 21,
    artVariant: 'plum',
    ingredients: ['Hand-cut wheat noodles', 'White sesame paste', 'Ya cai mustard greens', 'Peanut', 'Sichuan chili oil'],
    dietary: ['Vegetarian', 'Contains Nuts'],
    spiceLevel: 2,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 12,
  },
  {
    id: 'dish-yangzhou-rice',
    name: 'Golden Egg & Conpoy Fried Rice',
    chineseName: '瑶柱金银炒饭',
    category: 'signature-fried-rice',
    description: 'Each grain of heirloom jasmine rice gilded in free-range duck egg yolk and wok-seared with Hokkaido dried scallop, snow pea tips, and spring onion.',
    price: 26,
    artVariant: 'bamboo',
    ingredients: ['Jasmine rice', 'Hokkaido conpoy', 'Duck egg yolk', 'Snow pea shoots', 'Shallot'],
    dietary: ['Shellfish', 'Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 14,
  },
  {
    id: 'dish-truffle-rice',
    name: 'Wild Morel Claypot Rice',
    chineseName: '羊肚菌煲仔饭',
    category: 'signature-fried-rice',
    description: 'Crisped golden crust at the base of a stoneware pot layered with braised morels, king oyster mushrooms, and sweet soy emulsion.',
    price: 29,
    artVariant: 'tea',
    ingredients: ['Morel mushrooms', 'King oyster', 'Claypot rice', 'Baby greens', 'Sweet aged soy'],
    dietary: ['Vegetarian', 'Vegan'],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: true,
    available: true,
    prepTimeMins: 22,
  },
  {
    id: 'dish-tea-smoked-chicken',
    name: 'Longjing Tea-Smoked Chicken',
    chineseName: '龙井茶香鸡',
    category: 'chinese-chicken',
    description: 'Heritage pasture chicken gently steamed then cold-smoked over West Lake Dragon Well tea leaves and cedarwood shavings.',
    price: 34,
    discountPrice: 29,
    artVariant: 'celadon',
    ingredients: ['Pasture chicken', 'Longjing tea leaves', 'Cedar smoke', 'Star anise', 'Five-spice salt'],
    dietary: ['Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 18,
  },
  {
    id: 'dish-kung-pao-chicken',
    name: 'Lychee & Cashew Kung Pao',
    chineseName: '荔枝宫保鸡丁',
    category: 'chinese-chicken',
    description: 'Velveted chicken thigh charred over high flame with sun-dried Facing Heaven chilies, roasted heirloom cashews, and black-vinegar lychee glaze.',
    price: 28,
    artVariant: 'lacquer',
    ingredients: ['Chicken thigh', 'Roasted cashews', 'Facing Heaven chilies', 'Lychee glaze', 'Scallion whites'],
    dietary: ['Contains Nuts'],
    spiceLevel: 2,
    featured: false,
    popular: false,
    seasonal: false,
    available: true,
    prepTimeMins: 15,
  },
  {
    id: 'dish-black-pepper-short-rib',
    name: 'Charcoal Black Pepper Short Rib',
    chineseName: '黑椒雪花牛小排',
    category: 'premium-beef',
    description: 'Slow-braised boneless beef short rib finished on binchotan charcoal with Sarawak cracked black peppercorn, roasted garlic, and Shaoxing reduction.',
    price: 49,
    artVariant: 'lacquer',
    ingredients: ['Prime beef short rib', 'Sarawak black pepper', 'Binchotan char', 'Shaoxing reduction', 'Honey shallots'],
    dietary: [],
    spiceLevel: 1,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 22,
  },
  {
    id: 'dish-steamed-turbot',
    name: 'Cantonese Steamed Wild Turbot',
    chineseName: '清蒸多宝鱼',
    category: 'seafood-selection',
    description: 'Fillet of coastal wild turbot steamed precisely with julienned spring ginger, mountain scallions, and sizzling cold-pressed peanut oil.',
    price: 56,
    artVariant: 'porcelain',
    ingredients: ['Wild turbot', 'Young ginger', 'Spring scallion', 'First-press soy', 'Coriander stem'],
    dietary: ['Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: true,
    available: true,
    prepTimeMins: 20,
  },
  {
    id: 'dish-braised-eggplant',
    name: 'Aged Vinegar Charred Eggplant',
    chineseName: '鱼香炭烤茄子',
    category: 'vegetarian-collection',
    description: 'Silken Japanese eggplant blistered whole and glazed with aromatic sweet-sour garlic reduction, pickled chili, and fresh Thai basil.',
    price: 20,
    artVariant: 'plum',
    ingredients: ['Japanese eggplant', 'Pickled red chili', 'Sweet black vinegar', 'Garlic confit', 'Thai basil'],
    dietary: ['Vegetarian', 'Vegan', 'Gluten-Free'],
    spiceLevel: 1,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 14,
  },
  {
    id: 'dish-jade-bok-choy',
    name: 'Wok-Blistered Baby Bok Choy',
    chineseName: '蒜蓉蚝油菜心',
    category: 'vegetarian-collection',
    description: 'Organic courtyard bok choy seared in garlic-infused oil and finished with delicate shiitake essence.',
    price: 16,
    artVariant: 'bamboo',
    ingredients: ['Baby bok choy', 'Crisped garlic', 'Shiitake essence', 'Cold-pressed oil'],
    dietary: ['Vegetarian', 'Vegan', 'Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: false,
    available: true,
    prepTimeMins: 8,
  },
  {
    id: 'dish-osmanthus-jelly',
    name: 'Osmanthus & Pear Chilled Jelly',
    chineseName: '桂花雪梨冻',
    category: 'desserts',
    description: 'Translucent autumn osmanthus blossom gel suspending poached Asian pear ribbons and toasted white almond milk cream.',
    price: 14,
    artVariant: 'porcelain',
    ingredients: ['Osmanthus blossoms', 'Asian pear', 'Raw honey', 'Sweet almond cream'],
    dietary: ['Vegetarian', 'Gluten-Free', 'Contains Nuts'],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: true,
    available: true,
    prepTimeMins: 6,
  },
  {
    id: 'dish-sesame-tangyuan',
    name: 'Warm Black Sesame Tangyuan',
    chineseName: '黑芝麻汤圆',
    category: 'desserts',
    description: 'Hand-rolled glutinous rice pearls filled with molten roasted black sesame praline, bathed in lightly spiced ginger-rock sugar tea.',
    price: 13,
    artVariant: 'lacquer',
    ingredients: ['Black sesame', 'Glutinous rice flour', 'Old ginger', 'Amber rock sugar'],
    dietary: ['Vegetarian', 'Vegan', 'Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: false,
    available: true,
    prepTimeMins: 10,
  },
  {
    id: 'dish-phoenix-oolong',
    name: 'Phoenix Honey Orchid Oolong',
    chineseName: '凤凰单丛',
    category: 'beverages',
    description: 'Single-estate Guangdong mountain oolong steeped gongfu style, expressing notes of wild lychee, roasted orchid, and warm stone.',
    price: 15,
    artVariant: 'tea',
    ingredients: ['Whole-leaf Fenghuang Dancong', 'Filtered mountain spring water'],
    dietary: ['Vegetarian', 'Vegan', 'Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 5,
  },
  {
    id: 'dish-yuzu-plum-fizz',
    name: 'Smoked Plum & Yuzu Spritz',
    chineseName: '酸梅柚子饮',
    category: 'beverages',
    description: 'House-brewed sour smoked plum elixir balanced with cold-pressed yuzu juice, green shiso leaf, and fine sparkling mineral water.',
    price: 12,
    artVariant: 'celadon',
    ingredients: ['Smoked umeboshi plum', 'Yuzu juice', 'Green shiso', 'Sparkling water'],
    dietary: ['Vegetarian', 'Vegan', 'Gluten-Free'],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: true,
    available: true,
    prepTimeMins: 4,
  },
];

const INITIAL_TABLES: DiningTable[] = [
  { id: 't-1', code: 'C1', name: 'Bamboo Window Two-Top', zone: 'Courtyard', capacity: 2, available: true },
  { id: 't-2', code: 'C2', name: 'Garden Lantern Table', zone: 'Courtyard', capacity: 4, available: true },
  { id: 't-3', code: 'C3', name: 'Reflecting Pool Four-Top', zone: 'Courtyard', capacity: 4, available: true },
  { id: 't-4', code: 'M1', name: 'Celadon Gallery Table', zone: 'Main Hall', capacity: 4, available: true },
  { id: 't-5', code: 'M2', name: 'Chef Counter Seating', zone: 'Main Hall', capacity: 2, available: true },
  { id: 't-6', code: 'M3', name: 'Smoked Oak Round Table', zone: 'Main Hall', capacity: 6, available: true },
  { id: 't-7', code: 'T1', name: 'Oolong Pavilion Alcove', zone: 'Tea Room', capacity: 4, available: true },
  { id: 't-8', code: 'P1', name: 'The Jade Salon (Private)', zone: 'Private Suite', capacity: 10, available: true },
];

const INITIAL_COUPONS: CouponRecord[] = [
  {
    id: 'cp-1',
    code: 'AUTUMN15',
    description: '15% off seasonal tasting & online orders over $60',
    type: 'percent',
    value: 15,
    minOrder: 60,
    active: true,
    usageCount: 24,
    expiresAt: daysAheadDate(60),
  },
  {
    id: 'cp-2',
    code: 'COURTYARD20',
    description: '$20 off your first dining house delivery over $100',
    type: 'fixed',
    value: 20,
    minOrder: 100,
    active: true,
    usageCount: 11,
    expiresAt: daysAheadDate(90),
  },
];

const INITIAL_SETTINGS: RestaurantSettings = {
  name: 'Qīnglín House',
  chineseName: '青林轩',
  tagline: 'Contemporary Cantonese & Huaiyang Dining House',
  address: '418 Mercer Courtyard, West SoHo',
  city: 'New York, NY 10012',
  phone: '+1 (212) 555-0194',
  email: 'reservations@qinglinhouse.com',
  currency: 'USD',
  taxRate: 0.08875,
  deliveryFee: 8,
  freeDeliveryThreshold: 95,
  hours: {
    morning: '08:00 – 11:30 (Dim Sum & Tea)',
    lunch: '12:00 – 16:30 (Courtyard Lunch)',
    evening: '17:00 – 22:30 (Evening Tasting)',
    weekend: '09:00 – 23:00 (All-Day Service)',
  },
  promoBanner: {
    enabled: true,
    headline: 'Autumn Harvest Menu Now Serving',
    subtext: 'Complimentary Phoenix Oolong pairing on evening reservations, or 15% off pickup over $60 with AUTUMN15.',
    couponCode: 'AUTUMN15',
  },
};

function createSeedStore(): StoreSchema {
  const sampleOrders: OrderRecord[] = [
    {
      id: 'ord-seed-1',
      orderNumber: 'QL-1041',
      customerName: 'Evelyn Chen',
      customerEmail: 'evelyn.chen@example.com',
      customerPhone: '+1 (212) 555-0122',
      type: 'delivery',
      address: '82 Crosby St, Apt 4B, New York, NY',
      items: [
        { menuItemId: 'dish-peking-duck', name: 'Orchard-Wood Peking Duck', unitPrice: 88, quantity: 1, selectedOptions: { Service: 'Half Duck' } },
        { menuItemId: 'dish-xiaolongbao', name: 'Crab Roe Xiaolongbao', unitPrice: 22, quantity: 2, selectedOptions: { Basket: '6 Pieces' } },
      ],
      subtotal: 132,
      discount: 0,
      deliveryFee: 0,
      tax: 11.72,
      total: 143.72,
      paymentMethod: 'card',
      paymentStatus: 'paid',
      status: 'completed',
      createdAt: daysAgoIso(6, 19, 10),
      updatedAt: daysAgoIso(6, 20, 5),
    },
    {
      id: 'ord-seed-2',
      orderNumber: 'QL-1042',
      customerName: 'Marcus Vance',
      customerEmail: 'marcus.v@example.com',
      customerPhone: '+1 (212) 555-0138',
      type: 'pickup',
      items: [
        { menuItemId: 'dish-lobster-noodles', name: 'Braised Lobster Yi Mein', unitPrice: 54, quantity: 1, selectedOptions: {} },
        { menuItemId: 'dish-wagyu-mapo', name: 'Seared Wagyu Mapo Tofu', unitPrice: 42, quantity: 1, selectedOptions: {} },
        { menuItemId: 'dish-phoenix-oolong', name: 'Phoenix Honey Orchid Oolong', unitPrice: 15, quantity: 2, selectedOptions: {} },
      ],
      subtotal: 126,
      discount: 18.9,
      couponCode: 'AUTUMN15',
      deliveryFee: 0,
      tax: 9.51,
      total: 116.61,
      paymentMethod: 'apple_pay',
      paymentStatus: 'paid',
      status: 'completed',
      createdAt: daysAgoIso(4, 18, 40),
      updatedAt: daysAgoIso(4, 19, 12),
    },
    {
      id: 'ord-seed-3',
      orderNumber: 'QL-1043',
      customerName: 'Sora Takahashi',
      customerEmail: 'sora.t@example.com',
      customerPhone: '+1 (212) 555-0164',
      type: 'delivery',
      address: '215 Lafayette St, New York, NY',
      items: [
        { menuItemId: 'dish-black-pepper-short-rib', name: 'Charcoal Black Pepper Short Rib', unitPrice: 49, quantity: 1, selectedOptions: {} },
        { menuItemId: 'dish-yangzhou-rice', name: 'Golden Egg & Conpoy Fried Rice', unitPrice: 26, quantity: 1, selectedOptions: {} },
        { menuItemId: 'dish-osmanthus-jelly', name: 'Osmanthus & Pear Chilled Jelly', unitPrice: 14, quantity: 2, selectedOptions: {} },
      ],
      subtotal: 103,
      discount: 0,
      deliveryFee: 0,
      tax: 9.14,
      total: 112.14,
      paymentMethod: 'card',
      paymentStatus: 'paid',
      status: 'completed',
      createdAt: daysAgoIso(2, 20, 15),
      updatedAt: daysAgoIso(2, 21, 0),
    },
    {
      id: 'ord-seed-4',
      orderNumber: 'QL-1044',
      customerName: 'Clara Lindqvist',
      customerEmail: 'clara.l@example.com',
      customerPhone: '+1 (212) 555-0177',
      type: 'pickup',
      items: [
        { menuItemId: 'dish-xiaolongbao', name: 'Crab Roe Xiaolongbao', unitPrice: 22, quantity: 2, selectedOptions: {} },
        { menuItemId: 'dish-tea-smoked-chicken', name: 'Longjing Tea-Smoked Chicken', unitPrice: 29, quantity: 1, selectedOptions: {} },
        { menuItemId: 'dish-braised-eggplant', name: 'Aged Vinegar Charred Eggplant', unitPrice: 20, quantity: 1, selectedOptions: {} },
      ],
      subtotal: 93,
      discount: 0,
      deliveryFee: 0,
      tax: 8.25,
      total: 101.25,
      paymentMethod: 'card',
      paymentStatus: 'paid',
      status: 'preparing',
      createdAt: daysAgoIso(0, 12, 20),
      updatedAt: daysAgoIso(0, 12, 25),
    },
    {
      id: 'ord-seed-5',
      orderNumber: 'QL-1045',
      customerName: 'Daniel Park',
      customerEmail: 'daniel.park@example.com',
      customerPhone: '+1 (212) 555-0181',
      type: 'delivery',
      address: '140 Wooster St, New York, NY',
      items: [
        { menuItemId: 'dish-peking-duck', name: 'Orchard-Wood Peking Duck', unitPrice: 156, quantity: 1, selectedOptions: { Service: 'Whole Duck' } },
        { menuItemId: 'dish-lobster-noodles', name: 'Braised Lobster Yi Mein', unitPrice: 54, quantity: 1, selectedOptions: {} },
      ],
      subtotal: 210,
      discount: 0,
      deliveryFee: 0,
      tax: 18.64,
      total: 228.64,
      paymentMethod: 'card',
      paymentStatus: 'paid',
      status: 'pending',
      createdAt: daysAgoIso(0, 13, 5),
      updatedAt: daysAgoIso(0, 13, 5),
    },
  ];

  const sampleReservations: ReservationRecord[] = [
    {
      id: 'res-seed-1',
      confirmationCode: 'QLR-8821',
      guestName: 'Hannah Wu',
      guestEmail: 'hannah.wu@example.com',
      guestPhone: '+1 (212) 555-0141',
      date: daysAheadDate(0),
      time: '19:00',
      guests: 4,
      tableId: 't-2',
      tableName: 'Garden Lantern Table',
      zone: 'Courtyard',
      occasion: 'Anniversary',
      specialRequests: 'Window seat near the bamboo courtyard if possible.',
      status: 'confirmed',
      createdAt: daysAgoIso(2, 14, 0),
    },
    {
      id: 'res-seed-2',
      confirmationCode: 'QLR-8822',
      guestName: 'Arthur Pendelton',
      guestEmail: 'arthur.p@example.com',
      guestPhone: '+1 (212) 555-0155',
      date: daysAheadDate(1),
      time: '20:00',
      guests: 2,
      tableId: 't-1',
      tableName: 'Bamboo Window Two-Top',
      zone: 'Courtyard',
      specialRequests: 'Oolong tea pairing requested.',
      status: 'confirmed',
      createdAt: daysAgoIso(1, 16, 30),
    },
    {
      id: 'res-seed-3',
      confirmationCode: 'QLR-8823',
      guestName: 'Mei-Ling Zhou',
      guestEmail: 'meiling.z@example.com',
      guestPhone: '+1 (212) 555-0188',
      date: daysAheadDate(2),
      time: '18:30',
      guests: 8,
      tableId: 't-8',
      tableName: 'The Jade Salon (Private)',
      zone: 'Private Suite',
      occasion: 'Private Dinner',
      specialRequests: 'Pre-order 2 whole Orchard-Wood Peking Ducks.',
      status: 'pending',
      createdAt: daysAgoIso(0, 10, 15),
    },
  ];

  const initialCms = createDefaultCmsConfig();
  const initialMenu = INITIAL_MENU.map((item) => ({
    ...item,
    costPrice: item.costPrice ?? estimateDishCost(item),
  }));

  return {
    adminCredentialHash: null,
    adminStaff: [],
    categories: INITIAL_CATEGORIES,
    menu: initialMenu,
    users: [],
    orders: sampleOrders,
    tables: INITIAL_TABLES,
    reservations: sampleReservations,
    coupons: INITIAL_COUPONS,
    settings: INITIAL_SETTINGS,
    systemConfig: createDefaultSystemConfig(),
    messages: [],
    ingredients: createSeedIngredients(),
    suppliers: createSeedSuppliers(),
    purchases: createSeedPurchases(),
    reviews: createSeedReviews(),
    expenses: createSeedExpenses(),
    refunds: createSeedRefunds(),
    campaigns: createSeedCampaigns(),
    newsletter: createSeedNewsletter(),
    loyaltyMembers: createSeedLoyalty(),
    mediaLibrary: createSeedMediaLibrary(),
    notifications: createSeedNotifications(),
    auditLogs: createSeedAuditLogs(),
    cmsDraft: structuredClone(initialCms),
    cmsPublished: structuredClone(initialCms),
    cmsVersions: [
      {
        id: 'ver-1',
        version: 1,
        label: 'Initial Courtyard Launch',
        author: 'System Bootstrap',
        createdAt: new Date().toISOString(),
        snapshot: structuredClone(initialCms),
      },
    ],
  };
}

function hydrateStore(parsed: Partial<StoreSchema>): StoreSchema {
  let dirty = false;
  const seed = createSeedStore();

  const ensure = <K extends keyof StoreSchema>(key: K, fallback: StoreSchema[K]): StoreSchema[K] => {
    const val = parsed[key];
    if (val === undefined || val === null) {
      dirty = true;
      return fallback;
    }
    return val as StoreSchema[K];
  };

  const menu = ensure('menu', seed.menu).map((item) => {
    if (typeof item.costPrice !== 'number') {
      dirty = true;
      return { ...item, costPrice: estimateDishCost(item) };
    }
    return item;
  });

  const cmsPublished = ensure('cmsPublished', seed.cmsPublished);
  const cmsDraft = ensure('cmsDraft', structuredClone(cmsPublished));

  const hydrated: StoreSchema = {
    adminCredentialHash: parsed.adminCredentialHash ?? null,
    adminStaff: ensure('adminStaff', []),
    categories: ensure('categories', seed.categories),
    menu,
    users: ensure('users', []),
    orders: ensure('orders', seed.orders),
    tables: ensure('tables', seed.tables),
    reservations: ensure('reservations', seed.reservations),
    coupons: ensure('coupons', seed.coupons),
    settings: ensure('settings', seed.settings),
    systemConfig: ensure('systemConfig', seed.systemConfig),
    messages: ensure('messages', []),
    ingredients: ensure('ingredients', seed.ingredients),
    suppliers: ensure('suppliers', seed.suppliers),
    purchases: ensure('purchases', seed.purchases),
    reviews: ensure('reviews', seed.reviews),
    expenses: ensure('expenses', seed.expenses),
    refunds: ensure('refunds', seed.refunds),
    campaigns: ensure('campaigns', seed.campaigns),
    newsletter: ensure('newsletter', seed.newsletter),
    loyaltyMembers: ensure('loyaltyMembers', seed.loyaltyMembers),
    mediaLibrary: ensure('mediaLibrary', seed.mediaLibrary),
    notifications: ensure('notifications', seed.notifications),
    auditLogs: ensure('auditLogs', seed.auditLogs),
    cmsDraft,
    cmsPublished,
    cmsVersions: ensure('cmsVersions', seed.cmsVersions),
  };

  if (dirty) {
    saveStore(hydrated);
  }
  return hydrated;
}

let cachedStore: StoreSchema | null = null;

export function loadStore(): StoreSchema {
  if (cachedStore) return cachedStore;
  try {
    const sourcePath = fs.existsSync(STORE_PATH)
      ? STORE_PATH
      : IS_VERCEL && fs.existsSync(SEED_STORE_PATH)
        ? SEED_STORE_PATH
        : null;
    if (sourcePath) {
      const raw = fs.readFileSync(sourcePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreSchema>;
      if (parsed && Array.isArray(parsed.menu) && parsed.settings) {
        cachedStore = hydrateStore(parsed);
        if (sourcePath !== STORE_PATH) saveStore(cachedStore);
        return cachedStore;
      }
    }
  } catch (err) {
    console.error('Failed to read store.json, initializing fresh store:', err);
  }
  cachedStore = createSeedStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: StoreSchema): void {
  cachedStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store.json:', err);
  }
}

export function toPublicStaff(s: StoredAdminStaff) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
    permissions: s.permissions,
    active: s.active,
    lastLoginAt: s.lastLoginAt ?? null,
    createdAt: s.createdAt,
  };
}

export function recordAudit(
  store: StoreSchema,
  entry: {
    actorId: string;
    actorName: string;
    actorRole: AdminRole;
    action: string;
    entity: string;
    entityId?: string;
    details: string;
  }
): void {
  const log: AuditLogEntry = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    ...entry,
    createdAt: new Date().toISOString(),
  };
  store.auditLogs.unshift(log);
  if (store.auditLogs.length > 500) {
    store.auditLogs = store.auditLogs.slice(0, 500);
  }
  broadcastAdminEvent('audit', log);
}

export function pushNotification(
  store: StoreSchema,
  note: {
    category: AdminNotification['category'];
    severity: AdminNotification['severity'];
    title: string;
    message: string;
    entityRoute?: string;
  }
): void {
  const item: AdminNotification = {
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    ...note,
    read: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(item);
  if (store.notifications.length > 200) {
    store.notifications = store.notifications.slice(0, 200);
  }
  broadcastAdminEvent('notification', item);
}

export function syncIngredientAvailability(store: StoreSchema, ingredientId: string): string[] {
  const ing = store.ingredients.find((i) => i.id === ingredientId);
  if (!ing) return [];
  const disabledDishes: string[] = [];

  if (ing.stockQty <= 0 && ing.autoDisableDish) {
    for (const dishId of ing.linkedDishIds) {
      const dish = store.menu.find((m) => m.id === dishId);
      if (dish && dish.available) {
        dish.available = false;
        disabledDishes.push(dish.name);
      }
    }
    pushNotification(store, {
      category: 'inventory',
      severity: 'critical',
      title: `Out of Stock: ${ing.name}`,
      message:
        disabledDishes.length > 0
          ? `Stock reached 0. Automatically paused: ${disabledDishes.join(', ')}.`
          : 'Stock reached 0. Immediate restock needed.',
      entityRoute: 'inventory',
    });
  } else if (ing.stockQty <= ing.reorderLevel) {
    pushNotification(store, {
      category: 'inventory',
      severity: 'warning',
      title: `Low Stock: ${ing.name}`,
      message: `${ing.stockQty} ${ing.unit} remaining (reorder at ${ing.reorderLevel} ${ing.unit}).`,
      entityRoute: 'inventory',
    });
  }
  return disabledDishes;
}

