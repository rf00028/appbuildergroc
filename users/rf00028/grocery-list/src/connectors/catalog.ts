import type { StoreId } from './types';

// Sample catalog the demo connectors price from. Prices are illustrative,
// not quotes from the retailers.
interface CatalogProduct {
    name: string;
    aliases: string[];
    size: string;
    basePrice: number;
    // Stores that do not stock the product.
    unavailableAt?: StoreId[];
}

export const CATALOG: CatalogProduct[] = [
    { name: 'Bananas', aliases: ['banana'], size: '1 lb', basePrice: 0.62 },
    { name: 'Gala Apples', aliases: ['apple', 'apples'], size: '3 lb bag', basePrice: 4.49 },
    { name: 'Avocados', aliases: ['avocado', 'avo'], size: '4 ct', basePrice: 4.99 },
    { name: 'Strawberries', aliases: ['strawberry', 'berries'], size: '1 lb', basePrice: 3.99 },
    { name: 'Baby Spinach', aliases: ['spinach'], size: '5 oz', basePrice: 3.29 },
    { name: 'Romaine Hearts', aliases: ['romaine', 'lettuce', 'salad'], size: '3 ct', basePrice: 3.79 },
    { name: 'Yellow Onions', aliases: ['onion', 'onions'], size: '3 lb bag', basePrice: 3.49 },
    { name: 'Russet Potatoes', aliases: ['potato', 'potatoes'], size: '5 lb bag', basePrice: 4.29 },
    { name: 'Roma Tomatoes', aliases: ['tomato', 'tomatoes'], size: '1 lb', basePrice: 1.79 },
    { name: 'Garlic', aliases: [], size: '3 ct', basePrice: 1.49 },
    { name: 'Limes', aliases: ['lime'], size: '1 lb bag', basePrice: 2.99 },
    { name: 'Whole Milk', aliases: ['milk'], size: '1 gal', basePrice: 3.89 },
    { name: 'Oat Milk', aliases: ['oatmilk'], size: '64 oz', basePrice: 4.79, unavailableAt: ['aldi'] },
    { name: 'Large Eggs', aliases: ['egg', 'eggs'], size: '12 ct', basePrice: 3.49 },
    { name: 'Salted Butter', aliases: ['butter'], size: '16 oz', basePrice: 4.69 },
    { name: 'Greek Yogurt', aliases: ['yogurt', 'yoghurt'], size: '32 oz', basePrice: 5.49 },
    { name: 'Cheddar Cheese', aliases: ['cheese', 'cheddar'], size: '8 oz block', basePrice: 2.99 },
    { name: 'Shredded Mozzarella', aliases: ['mozzarella'], size: '16 oz', basePrice: 4.49 },
    { name: 'Chicken Breast', aliases: ['chicken'], size: '2.5 lb', basePrice: 9.99 },
    { name: 'Ground Beef 80/20', aliases: ['ground beef', 'beef', 'hamburger'], size: '1 lb', basePrice: 5.49 },
    { name: 'Atlantic Salmon Fillet', aliases: ['salmon', 'fish'], size: '1 lb', basePrice: 10.99 },
    { name: 'Thick-Cut Bacon', aliases: ['bacon'], size: '16 oz', basePrice: 6.99 },
    { name: 'Firm Tofu', aliases: ['tofu'], size: '14 oz', basePrice: 2.29, unavailableAt: ['aldi'] },
    { name: 'Whole Wheat Bread', aliases: ['bread', 'loaf'], size: '20 oz', basePrice: 2.99 },
    { name: 'Flour Tortillas', aliases: ['tortilla', 'tortillas'], size: '10 ct', basePrice: 2.79 },
    { name: 'Spaghetti', aliases: ['pasta', 'noodles'], size: '16 oz', basePrice: 1.39 },
    { name: 'Marinara Sauce', aliases: ['pasta sauce', 'sauce', 'marinara'], size: '24 oz', basePrice: 3.49 },
    { name: 'Jasmine Rice', aliases: ['rice'], size: '2 lb', basePrice: 3.99 },
    { name: 'Black Beans', aliases: ['beans', 'black bean'], size: '15 oz can', basePrice: 0.99 },
    { name: 'Rolled Oats', aliases: ['oats', 'oatmeal'], size: '42 oz', basePrice: 4.49 },
    { name: 'Peanut Butter', aliases: ['pb'], size: '16 oz', basePrice: 2.89 },
    { name: 'Ground Coffee', aliases: ['coffee'], size: '12 oz', basePrice: 8.99 },
    { name: 'Tortilla Chips', aliases: ['chips'], size: '13 oz', basePrice: 3.99 },
    { name: 'Salsa', aliases: [], size: '16 oz', basePrice: 3.29 },
    { name: 'Sparkling Water', aliases: ['seltzer', 'la croix', 'water'], size: '12 pk', basePrice: 5.49 },
    { name: 'Orange Juice', aliases: ['oj', 'juice'], size: '52 oz', basePrice: 4.29 },
    { name: 'Frozen Pizza', aliases: ['pizza'], size: '1 ct', basePrice: 5.99 },
    { name: 'Vanilla Ice Cream', aliases: ['ice cream'], size: '48 oz', basePrice: 4.99 },
    { name: 'Paper Towels', aliases: ['paper towel'], size: '6 rolls', basePrice: 9.49 },
    { name: 'Dish Soap', aliases: ['soap'], size: '19 oz', basePrice: 3.29 },
];

export const POPULAR_ITEMS = [
    'Bananas',
    'Whole Milk',
    'Large Eggs',
    'Avocados',
    'Chicken Breast',
    'Whole Wheat Bread',
    'Ground Coffee',
    'Spaghetti',
];

// Each store's typical price level relative to the catalog's base price.
const STORE_PRICE_LEVEL: Record<StoreId, number> = {
    walmart: 0.94,
    instacart: 1.12,
    kroger: 1.0,
    aldi: 0.84,
    amazonfresh: 1.03,
};

const STORE_BRAND: Record<StoreId, string> = {
    walmart: 'Great Value',
    instacart: 'Name brand',
    kroger: 'Kroger',
    aldi: 'Simply Nature',
    amazonfresh: 'Amazon Fresh',
};

function normalize(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// Resolves free text like "2% milk" or "eggs" to the closest catalog product.
export function findProduct(query: string): CatalogProduct | undefined {
    const needle = normalize(query);
    if (!needle) {
        return undefined;
    }
    const exact = CATALOG.find(
        (product) =>
            normalize(product.name) === needle ||
            product.aliases.some((alias) => normalize(alias) === needle),
    );
    if (exact) {
        return exact;
    }
    return CATALOG.find((product) =>
        [product.name, ...product.aliases].some((term) => {
            const normalizedTerm = normalize(term);
            return needle.includes(normalizedTerm) || normalizedTerm.includes(needle);
        }),
    );
}

// Deterministic per-product, per-store variation so the cheapest store differs
// between products instead of one store always winning.
function variation(productName: string, storeId: StoreId): number {
    let hash = 0;
    for (const char of `${productName}:${storeId}`) {
        hash = (hash * 31 + char.charCodeAt(0)) | 0;
    }
    return 0.9 + (Math.abs(hash) % 21) / 100;
}

export function priceAt(
    product: CatalogProduct,
    storeId: StoreId,
): { unitPrice: number; brand: string } | undefined {
    if (product.unavailableAt?.includes(storeId)) {
        return undefined;
    }
    const raw = product.basePrice * STORE_PRICE_LEVEL[storeId] * variation(product.name, storeId);
    // Round to retail-style prices ending in 9.
    const unitPrice = Math.max(0.29, Math.floor(raw * 10) / 10 + 0.09);
    return { unitPrice: Number(unitPrice.toFixed(2)), brand: STORE_BRAND[storeId] };
}
