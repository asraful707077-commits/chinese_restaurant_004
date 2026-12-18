import type { MenuItem } from '../types';

export interface EnrichedDishMeta {
  rating: number;
  reviewCount: number;
  technique: string;
  flavorProfile: string;
  isVeg: boolean;
  discountPercent: number | null;
}

const META_BY_ID: Record<string, { rating: number; reviewCount: number; technique: string; flavorProfile: string }> = {
  'dish-peking-duck': {
    rating: 4.9,
    reviewCount: 284,
    technique: '48-hour air dry · Applewood roast',
    flavorProfile: 'Crisp · Malty · Orchard smoke',
  },
  'dish-xiaolongbao': {
    rating: 4.9,
    reviewCount: 342,
    technique: '18-fold hand pleat · Bamboo steam',
    flavorProfile: 'Delicate · Briny · Aromatic',
  },
  'dish-lobster-noodles': {
    rating: 4.8,
    reviewCount: 196,
    technique: 'High-flame wok hei · Braised',
    flavorProfile: 'Savory · Scallion · Silky',
  },
  'dish-wagyu-mapo': {
    rating: 4.9,
    reviewCount: 229,
    technique: 'Binchotan sear · 3-year fermentation',
    flavorProfile: 'Numbing · Rich · Chili warmth',
  },
  'dish-smashed-cucumber': {
    rating: 4.7,
    reviewCount: 118,
    technique: 'Hand-bruised · Cold dressed',
    flavorProfile: 'Crisp · Tangy · Toasted sesame',
  },
  'dish-drunken-abalone': {
    rating: 4.8,
    reviewCount: 87,
    technique: 'Gentle poach · 15-year Shaoxing cure',
    flavorProfile: 'Floral · Umami · Chilled',
  },
  'dish-matsutake-consomme': {
    rating: 4.9,
    reviewCount: 154,
    technique: '6-hour Yixing clay double-boil',
    flavorProfile: 'Earthy · Clear · Restorative',
  },
  'dish-tea-smoked-chicken': {
    rating: 4.8,
    reviewCount: 163,
    technique: 'Steamed · Longjing tea cold-smoke',
    flavorProfile: 'Herbal · Delicate · Tender',
  },
  'dish-black-pepper-short-rib': {
    rating: 4.9,
    reviewCount: 205,
    technique: 'Slow braise · Charcoal glaze',
    flavorProfile: 'Peppery · Velvet · Deep soy',
  },
  'dish-steamed-turbot': {
    rating: 4.8,
    reviewCount: 94,
    technique: 'Precision steam · Hot oil flash',
    flavorProfile: 'Clean · Sweet ginger · Light',
  },
  'dish-osmanthus-jelly': {
    rating: 4.7,
    reviewCount: 132,
    technique: 'Chilled blossom infusion',
    flavorProfile: 'Floral · Crisp pear · Honeyed',
  },
  'dish-phoenix-oolong': {
    rating: 4.9,
    reviewCount: 141,
    technique: 'Gongfu high-mountain steep',
    flavorProfile: 'Orchid · Roasted lychee · Mineral',
  },
};

export function getDishMeta(dish: MenuItem): EnrichedDishMeta {
  const known = META_BY_ID[dish.id];
  const hash = dish.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const rating = known?.rating ?? Number((4.6 + (hash % 4) * 0.1).toFixed(1));
  const reviewCount = known?.reviewCount ?? 48 + (hash % 120);
  const technique =
    known?.technique ??
    (dish.category.includes('dumplings')
      ? 'Hand-folded daily · Bamboo steam'
      : dish.category.includes('noodles') || dish.category.includes('rice')
        ? 'High-heat wok tossing'
        : dish.category.includes('soups')
          ? 'Double-boiled clarification'
          : dish.category.includes('beverages')
            ? 'Small-batch infusion'
            : 'Regional house preparation');
  const flavorProfile =
    known?.flavorProfile ??
    (dish.spiceLevel >= 2
      ? 'Bold · Peppercorn · Warm'
      : dish.spiceLevel === 1
        ? 'Bright · Gently spiced'
        : dish.dietary.includes('Vegetarian')
          ? 'Garden-fresh · Balanced · Clean'
          : 'Savory · Refined · Aromatic');

  const isVeg = dish.dietary.includes('Vegetarian') || dish.dietary.includes('Vegan');
  const discountPercent =
    dish.discountPrice != null && dish.discountPrice < dish.price
      ? Math.round(((dish.price - dish.discountPrice) / dish.price) * 100)
      : null;

  return { rating, reviewCount, technique, flavorProfile, isVeg, discountPercent };
}
