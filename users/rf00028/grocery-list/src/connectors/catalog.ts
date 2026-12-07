import type { DietaryPreference, Preference } from './preferences';
import type { StoreId } from './types';

// What a product contains, for dietary checks.
type Contains = 'meat' | 'pork' | 'fish' | 'dairy' | 'egg' | 'gluten' | 'nuts' | 'gelatin';

// Sample catalog the demo connectors price from. Prices are illustrative,
// not quotes from the retailers, and dietary details are typical for the
// product type, not checked against a label.
export interface CatalogProduct {
    name: string;
    aliases: string[];
    size: string;
    basePrice: number;
    // Stores that do not stock the product.
    unavailableAt?: StoreId[];
    contains?: Contains[];
    // Override the kosher or halal status derived from `contains`.
    kosher?: boolean;
    halal?: boolean;
    // The product has an organic version.
    organic?: boolean;
    // Products to swap in, in order, when this one doesn't meet a preference.
    substitutes?: string[];
    // Household items that dietary preferences don't apply to.
    nonFood?: boolean;
}

export const CATALOG: CatalogProduct[] = [
    // Produce
    { name: 'Bananas', aliases: ['banana'], size: '1 lb', basePrice: 0.62, organic: true },
    { name: 'Gala Apples', aliases: ['apple', 'apples'], size: '3 lb bag', basePrice: 4.49, organic: true },
    { name: 'Avocados', aliases: ['avocado', 'avo'], size: '4 ct', basePrice: 4.99, organic: true },
    { name: 'Strawberries', aliases: ['strawberry', 'berries'], size: '1 lb', basePrice: 3.99, organic: true },
    { name: 'Red Grapes', aliases: ['grapes', 'grape'], size: '2 lb', basePrice: 4.99, organic: true },
    { name: 'Baby Spinach', aliases: ['spinach'], size: '5 oz', basePrice: 3.29, organic: true },
    { name: 'Romaine Hearts', aliases: ['romaine', 'lettuce', 'salad'], size: '3 ct', basePrice: 3.79, organic: true },
    { name: 'Yellow Onions', aliases: ['onion', 'onions', 'shallot'], size: '3 lb bag', basePrice: 3.49, organic: true },
    { name: 'Russet Potatoes', aliases: ['potato', 'potatoes'], size: '5 lb bag', basePrice: 4.29, organic: true },
    { name: 'Roma Tomatoes', aliases: ['tomato', 'tomatoes'], size: '1 lb', basePrice: 1.79, organic: true },
    { name: 'Garlic', aliases: ['garlic clove', 'garlic cloves'], size: '3 ct', basePrice: 1.49, organic: true },
    { name: 'Limes', aliases: ['lime', 'lime juice'], size: '1 lb bag', basePrice: 2.99, organic: true },
    { name: 'Lemons', aliases: ['lemon', 'lemon juice', 'lemon zest'], size: '2 lb bag', basePrice: 4.49, organic: true },
    { name: 'Carrots', aliases: ['carrot', 'baby carrots'], size: '2 lb bag', basePrice: 1.99, organic: true },
    { name: 'Celery', aliases: ['celery stalk', 'celery stalks'], size: '1 bunch', basePrice: 1.99, organic: true },
    { name: 'Bell Peppers', aliases: ['bell pepper', 'red pepper', 'green pepper', 'peppers'], size: '3 ct', basePrice: 4.49, organic: true },
    { name: 'Cilantro', aliases: ['coriander leaves'], size: '1 bunch', basePrice: 0.99, organic: true },
    { name: 'Fresh Ginger', aliases: ['ginger', 'ginger root'], size: '4 oz', basePrice: 1.29, organic: true },
    { name: 'Broccoli Crowns', aliases: ['broccoli'], size: '1 lb', basePrice: 2.49, organic: true },
    { name: 'Corn on the Cob', aliases: ['corn', 'sweet corn'], size: '4 ct', basePrice: 2.99, organic: true },

    // Dairy, eggs and alternatives
    { name: 'Whole Milk', aliases: ['milk'], size: '1 gal', basePrice: 3.89, contains: ['dairy'], organic: true, substitutes: ['Oat Milk'] },
    { name: 'Oat Milk', aliases: ['oatmilk'], size: '64 oz', basePrice: 4.79, unavailableAt: ['aldi'], organic: true },
    { name: 'Large Eggs', aliases: ['egg', 'eggs'], size: '12 ct', basePrice: 3.49, contains: ['egg'], organic: true, substitutes: ['Plant-Based Egg'] },
    { name: 'Plant-Based Egg', aliases: ['vegan egg', 'egg substitute'], size: '12 oz', basePrice: 5.99, unavailableAt: ['aldi'] },
    { name: 'Salted Butter', aliases: ['butter', 'unsalted butter'], size: '16 oz', basePrice: 4.69, contains: ['dairy'], organic: true, substitutes: ['Plant-Based Butter'] },
    { name: 'Plant-Based Butter', aliases: ['vegan butter', 'dairy free butter'], size: '15 oz', basePrice: 5.49 },
    { name: 'Heavy Cream', aliases: ['heavy whipping cream', 'whipping cream', 'cream'], size: '16 oz', basePrice: 3.99, contains: ['dairy'], organic: true, substitutes: ['Coconut Milk'] },
    { name: 'Sour Cream', aliases: [], size: '16 oz', basePrice: 2.29, contains: ['dairy'], organic: true, substitutes: ['Dairy-Free Yogurt'] },
    { name: 'Cream Cheese', aliases: [], size: '8 oz', basePrice: 2.49, contains: ['dairy'], organic: true, substitutes: ['Dairy-Free Cream Cheese'] },
    { name: 'Dairy-Free Cream Cheese', aliases: ['vegan cream cheese'], size: '8 oz', basePrice: 4.99, unavailableAt: ['aldi'] },
    { name: 'Greek Yogurt', aliases: ['yogurt', 'yoghurt'], size: '32 oz', basePrice: 5.49, contains: ['dairy'], organic: true, substitutes: ['Dairy-Free Yogurt'] },
    { name: 'Dairy-Free Yogurt', aliases: ['vegan yogurt', 'oat yogurt'], size: '24 oz', basePrice: 5.99 },
    { name: 'Cheddar Cheese', aliases: ['cheese', 'cheddar'], size: '8 oz block', basePrice: 2.99, contains: ['dairy'], kosher: false, organic: true, substitutes: ['Kosher Cheddar Cheese', 'Dairy-Free Cheese Shreds'] },
    { name: 'Kosher Cheddar Cheese', aliases: ['kosher cheese'], size: '8 oz', basePrice: 5.49, contains: ['dairy'], kosher: true, unavailableAt: ['aldi'] },
    { name: 'Shredded Mozzarella', aliases: ['mozzarella'], size: '16 oz', basePrice: 4.49, contains: ['dairy'], kosher: false, organic: true, substitutes: ['Kosher Cheddar Cheese', 'Dairy-Free Cheese Shreds'] },
    { name: 'Grated Parmesan', aliases: ['parmesan', 'parmigiano', 'parmesan cheese'], size: '8 oz', basePrice: 4.29, contains: ['dairy'], kosher: false, substitutes: ['Nutritional Yeast'] },
    { name: 'Dairy-Free Cheese Shreds', aliases: ['vegan cheese', 'dairy free cheese'], size: '7 oz', basePrice: 4.99 },
    { name: 'Nutritional Yeast', aliases: ['nooch'], size: '4.5 oz', basePrice: 5.49, unavailableAt: ['aldi'] },

    // Meat, fish and alternatives
    { name: 'Chicken Breast', aliases: ['chicken', 'chicken breasts', 'chicken thighs'], size: '2.5 lb', basePrice: 9.99, contains: ['meat'], organic: true, substitutes: ['Kosher Chicken Breast', 'Halal Chicken Breast', 'Plant-Based Chicken Strips', 'Firm Tofu'] },
    { name: 'Whole Turkey', aliases: ['turkey'], size: '12 lb', basePrice: 19.99, contains: ['meat'], organic: true, substitutes: ['Kosher Chicken Breast', 'Halal Chicken Breast', 'Plant-Based Chicken Strips'] },
    { name: 'Kosher Chicken Breast', aliases: ['kosher chicken'], size: '2 lb', basePrice: 13.99, contains: ['meat'], kosher: true, unavailableAt: ['aldi'] },
    { name: 'Halal Chicken Breast', aliases: ['halal chicken'], size: '2 lb', basePrice: 11.99, contains: ['meat'], halal: true, unavailableAt: ['aldi', 'kroger'] },
    { name: 'Plant-Based Chicken Strips', aliases: ['vegan chicken', 'meatless chicken'], size: '8 oz', basePrice: 5.99 },
    { name: 'Ground Beef 80/20', aliases: ['ground beef', 'beef', 'hamburger', 'burger patties'], size: '1 lb', basePrice: 5.49, contains: ['meat'], organic: true, substitutes: ['Kosher Ground Beef', 'Halal Ground Beef', 'Plant-Based Ground'] },
    { name: 'Kosher Ground Beef', aliases: ['kosher beef'], size: '1 lb', basePrice: 8.99, contains: ['meat'], kosher: true, unavailableAt: ['aldi'] },
    { name: 'Halal Ground Beef', aliases: ['halal beef'], size: '1 lb', basePrice: 7.49, contains: ['meat'], halal: true, unavailableAt: ['aldi', 'kroger'] },
    { name: 'Plant-Based Ground', aliases: ['plant based ground', 'meatless ground', 'veggie ground'], size: '16 oz', basePrice: 7.99 },
    { name: 'Beef Hot Dogs', aliases: ['hot dog', 'hot dogs', 'franks'], size: '8 ct', basePrice: 4.99, contains: ['meat'], kosher: true, substitutes: ['Plant-Based Hot Dogs'] },
    { name: 'Plant-Based Hot Dogs', aliases: ['veggie dogs', 'vegan hot dogs'], size: '6 ct', basePrice: 5.49, unavailableAt: ['aldi'] },
    { name: 'Atlantic Salmon Fillet', aliases: ['salmon', 'fish'], size: '1 lb', basePrice: 10.99, contains: ['fish'], kosher: true, halal: true, substitutes: ['Firm Tofu'] },
    { name: 'Thick-Cut Bacon', aliases: ['bacon'], size: '16 oz', basePrice: 6.99, contains: ['pork'], substitutes: ['Turkey Bacon', 'Plant-Based Bacon'] },
    { name: 'Turkey Bacon', aliases: [], size: '12 oz', basePrice: 4.99, contains: ['meat'], halal: true },
    { name: 'Plant-Based Bacon', aliases: ['vegan bacon', 'tempeh bacon'], size: '5 oz', basePrice: 5.49, unavailableAt: ['aldi'] },
    { name: 'Firm Tofu', aliases: ['tofu'], size: '14 oz', basePrice: 2.29, unavailableAt: ['aldi'], organic: true },

    // Bakery, grains and pantry
    { name: 'Whole Wheat Bread', aliases: ['bread', 'loaf', 'sandwich bread'], size: '20 oz', basePrice: 2.99, contains: ['gluten'], organic: true, substitutes: ['Gluten-Free Bread'] },
    { name: 'Gluten-Free Bread', aliases: ['gf bread', 'gluten free bread'], size: '18 oz', basePrice: 5.99 },
    { name: 'Hamburger Buns', aliases: ['buns', 'hot dog buns', 'burger buns'], size: '8 ct', basePrice: 2.49, contains: ['gluten'], substitutes: ['Gluten-Free Buns'] },
    { name: 'Gluten-Free Buns', aliases: ['gluten free buns'], size: '4 ct', basePrice: 5.99, unavailableAt: ['aldi'] },
    { name: 'Flour Tortillas', aliases: ['tortilla', 'tortillas'], size: '10 ct', basePrice: 2.79, contains: ['gluten'], substitutes: ['Corn Tortillas'] },
    { name: 'Corn Tortillas', aliases: ['corn tortilla', 'taco shells'], size: '30 ct', basePrice: 2.49 },
    { name: 'Spaghetti', aliases: ['pasta', 'noodles', 'penne'], size: '16 oz', basePrice: 1.39, contains: ['gluten'], organic: true, substitutes: ['Chickpea Pasta'] },
    { name: 'Chickpea Pasta', aliases: ['gluten free pasta', 'gf pasta'], size: '8 oz', basePrice: 3.29 },
    { name: 'All-Purpose Flour', aliases: ['flour', 'plain flour'], size: '5 lb', basePrice: 3.49, contains: ['gluten'], organic: true, substitutes: ['Gluten-Free Flour Blend'] },
    { name: 'Gluten-Free Flour Blend', aliases: ['gluten free flour', 'gf flour'], size: '22 oz', basePrice: 6.99 },
    { name: 'Granulated Sugar', aliases: ['sugar', 'white sugar'], size: '4 lb', basePrice: 3.49, organic: true },
    { name: 'Brown Sugar', aliases: ['light brown sugar', 'dark brown sugar'], size: '2 lb', basePrice: 2.49, organic: true },
    { name: 'Powdered Sugar', aliases: ['confectioners sugar', 'icing sugar'], size: '2 lb', basePrice: 2.29 },
    { name: 'Baking Powder', aliases: [], size: '8.1 oz', basePrice: 2.49 },
    { name: 'Baking Soda', aliases: ['bicarbonate of soda'], size: '16 oz', basePrice: 1.29 },
    { name: 'Vanilla Extract', aliases: ['vanilla'], size: '2 oz', basePrice: 5.99, organic: true },
    { name: 'Semi-Sweet Chocolate Chips', aliases: ['chocolate chips', 'chocolate'], size: '12 oz', basePrice: 3.49, contains: ['dairy'], substitutes: ['Dairy-Free Chocolate Chips'] },
    { name: 'Dairy-Free Chocolate Chips', aliases: ['vegan chocolate chips'], size: '9 oz', basePrice: 4.99, unavailableAt: ['aldi'] },
    { name: 'Cocoa Powder', aliases: ['cocoa', 'unsweetened cocoa'], size: '8 oz', basePrice: 3.99, organic: true },
    { name: 'Kosher Salt', aliases: ['salt', 'sea salt'], size: '3 lb', basePrice: 2.99 },
    { name: 'Black Pepper', aliases: ['pepper', 'ground black pepper'], size: '3 oz', basePrice: 3.49, organic: true },
    { name: 'Ground Cumin', aliases: ['cumin'], size: '2 oz', basePrice: 2.99 },
    { name: 'Chili Powder', aliases: ['taco seasoning'], size: '2.5 oz', basePrice: 2.49 },
    { name: 'Extra Virgin Olive Oil', aliases: ['olive oil', 'evoo'], size: '17 oz', basePrice: 7.99, organic: true },
    { name: 'Vegetable Oil', aliases: ['canola oil', 'oil', 'cooking spray'], size: '48 oz', basePrice: 4.49 },
    { name: 'Honey', aliases: [], size: '12 oz', basePrice: 4.99, organic: true, substitutes: ['Maple Syrup'] },
    { name: 'Maple Syrup', aliases: ['syrup', 'pancake syrup'], size: '12 oz', basePrice: 6.99, organic: true },
    { name: 'Soy Sauce', aliases: ['tamari'], size: '15 oz', basePrice: 2.99, contains: ['gluten'], substitutes: ['Gluten-Free Tamari'] },
    { name: 'Gluten-Free Tamari', aliases: ['gluten free soy sauce'], size: '10 oz', basePrice: 4.49, unavailableAt: ['aldi'] },
    { name: 'Chicken Broth', aliases: ['chicken stock', 'broth', 'stock'], size: '32 oz', basePrice: 2.49, contains: ['meat'], organic: true, substitutes: ['Vegetable Broth'] },
    { name: 'Vegetable Broth', aliases: ['vegetable stock', 'veggie broth'], size: '32 oz', basePrice: 2.49, organic: true },
    { name: 'Coconut Milk', aliases: [], size: '13.5 oz can', basePrice: 2.29, organic: true },
    { name: 'Crushed Tomatoes', aliases: ['canned tomatoes', 'diced tomatoes', 'tomato paste', 'tomato sauce'], size: '28 oz can', basePrice: 1.99, organic: true },
    { name: 'Marinara Sauce', aliases: ['pasta sauce', 'sauce', 'marinara'], size: '24 oz', basePrice: 3.49, organic: true },
    { name: 'Jasmine Rice', aliases: ['rice', 'white rice', 'basmati rice'], size: '2 lb', basePrice: 3.99, organic: true },
    { name: 'Black Beans', aliases: ['beans', 'black bean', 'pinto beans', 'kidney beans'], size: '15 oz can', basePrice: 0.99, organic: true },
    { name: 'Rolled Oats', aliases: ['oats', 'oatmeal', 'old fashioned oats'], size: '42 oz', basePrice: 4.49, contains: ['gluten'], organic: true, substitutes: ['Gluten-Free Rolled Oats'] },
    { name: 'Gluten-Free Rolled Oats', aliases: ['gluten free oats', 'gf oats'], size: '32 oz', basePrice: 6.49 },
    { name: 'Peanut Butter', aliases: ['pb', 'peanuts'], size: '16 oz', basePrice: 2.89, contains: ['nuts'], organic: true, substitutes: ['Sunflower Seed Butter'] },
    { name: 'Walnuts', aliases: ['walnut', 'chopped walnuts'], size: '16 oz', basePrice: 8.99, contains: ['nuts'], organic: true, substitutes: ['Sunflower Seeds'] },
    { name: 'Almonds', aliases: ['almond', 'sliced almonds', 'nuts', 'mixed nuts'], size: '16 oz', basePrice: 7.99, contains: ['nuts'], organic: true, substitutes: ['Sunflower Seeds'] },
    { name: 'Pecans', aliases: ['pecan', 'pecan halves'], size: '12 oz', basePrice: 9.49, contains: ['nuts'], substitutes: ['Sunflower Seeds'] },
    { name: 'Sunflower Seeds', aliases: ['sunflower seed', 'seeds'], size: '16 oz', basePrice: 4.49, organic: true },
    { name: 'Sunflower Seed Butter', aliases: ['sunbutter', 'seed butter'], size: '16 oz', basePrice: 5.99, unavailableAt: ['aldi'] },
    { name: 'Ketchup', aliases: ['catsup'], size: '32 oz', basePrice: 2.99, organic: true },
    { name: 'Yellow Mustard', aliases: ['mustard'], size: '14 oz', basePrice: 1.29 },

    // Snacks, party and drinks
    { name: 'Tortilla Chips', aliases: ['chips'], size: '13 oz', basePrice: 3.99, organic: true },
    { name: 'Potato Chips', aliases: ['crisps'], size: '8 oz', basePrice: 4.29 },
    { name: 'Microwave Popcorn', aliases: ['popcorn'], size: '6 ct', basePrice: 3.99, organic: true },
    { name: 'Pretzels', aliases: ['pretzel'], size: '16 oz', basePrice: 2.99, contains: ['gluten'], substitutes: ['Gluten-Free Pretzels'] },
    { name: 'Gluten-Free Pretzels', aliases: ['gluten free pretzels'], size: '8 oz', basePrice: 4.99, unavailableAt: ['aldi'] },
    { name: 'Fruit Snacks', aliases: ['gummies', 'gummy bears'], size: '10 ct', basePrice: 3.49, contains: ['gelatin'], kosher: false, halal: false, substitutes: ['Vegan Fruit Snacks'] },
    { name: 'Vegan Fruit Snacks', aliases: ['gelatin free fruit snacks'], size: '10 ct', basePrice: 4.49, unavailableAt: ['aldi'] },
    { name: 'Salsa', aliases: [], size: '16 oz', basePrice: 3.29, organic: true },
    { name: 'Hummus', aliases: [], size: '10 oz', basePrice: 3.99, organic: true },
    { name: 'Vanilla Cake Mix', aliases: ['cake mix', 'cake', 'birthday cake'], size: '15 oz', basePrice: 1.99, contains: ['gluten', 'dairy'], substitutes: ['Gluten-Free Cake Mix'] },
    { name: 'Gluten-Free Cake Mix', aliases: ['gluten free cake mix'], size: '15 oz', basePrice: 4.99, unavailableAt: ['aldi'] },
    { name: 'Chocolate Frosting', aliases: ['frosting', 'icing', 'vanilla frosting'], size: '16 oz', basePrice: 2.29 },
    { name: 'Rainbow Sprinkles', aliases: ['sprinkles'], size: '3 oz', basePrice: 2.99 },
    { name: 'Sparkling Water', aliases: ['seltzer', 'la croix', 'water'], size: '12 pk', basePrice: 5.49 },
    { name: 'Orange Juice', aliases: ['oj', 'juice'], size: '52 oz', basePrice: 4.29, organic: true },
    { name: 'Juice Boxes', aliases: ['juice box', 'apple juice'], size: '8 pk', basePrice: 3.49, organic: true },
    { name: 'Lemonade', aliases: [], size: '52 oz', basePrice: 2.99, organic: true },
    { name: 'Cola', aliases: ['soda', 'pop', 'soft drinks'], size: '12 pk', basePrice: 6.99 },
    { name: 'Ground Coffee', aliases: ['coffee'], size: '12 oz', basePrice: 8.99, organic: true },
    { name: 'Frozen Pizza', aliases: ['pizza'], size: '1 ct', basePrice: 5.99, contains: ['gluten', 'dairy'], substitutes: ['Cauliflower Crust Pizza', 'Plant-Based Frozen Pizza'] },
    { name: 'Plant-Based Frozen Pizza', aliases: ['vegan pizza', 'dairy free pizza'], size: '1 ct', basePrice: 7.99, contains: ['gluten'], unavailableAt: ['aldi'] },
    { name: 'Cauliflower Crust Pizza', aliases: ['gluten free pizza'], size: '1 ct', basePrice: 8.99, contains: ['dairy'], unavailableAt: ['aldi'] },
    { name: 'Vanilla Ice Cream', aliases: ['ice cream'], size: '48 oz', basePrice: 4.99, contains: ['dairy', 'egg'], organic: true, substitutes: ['Dairy-Free Frozen Dessert'] },
    { name: 'Dairy-Free Frozen Dessert', aliases: ['vegan ice cream', 'non dairy ice cream'], size: '16 oz', basePrice: 5.49 },

    // Household and party supplies
    { name: 'Paper Towels', aliases: ['paper towel'], size: '6 rolls', basePrice: 9.49, nonFood: true },
    { name: 'Dish Soap', aliases: ['soap'], size: '19 oz', basePrice: 3.29, nonFood: true },
    { name: 'Paper Plates', aliases: ['plates', 'party plates'], size: '50 ct', basePrice: 4.99, nonFood: true },
    { name: 'Paper Napkins', aliases: ['napkins'], size: '200 ct', basePrice: 3.49, nonFood: true },
    { name: 'Plastic Cups', aliases: ['cups', 'party cups'], size: '50 ct', basePrice: 3.99, nonFood: true },
    { name: 'Birthday Candles', aliases: ['candles'], size: '24 ct', basePrice: 1.99, nonFood: true },
    { name: 'Party Balloons', aliases: ['balloons', 'balloon'], size: '15 ct', basePrice: 4.99, nonFood: true },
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

const STORE_ORGANIC_BRAND: Record<StoreId, string> = {
    walmart: 'Great Value Organic',
    instacart: 'Name brand organic',
    kroger: 'Simple Truth Organic',
    aldi: 'Simply Nature Organic',
    amazonfresh: '365 by Whole Foods Market Organic',
};

// Typical premium for the organic version of a product.
const ORGANIC_PREMIUM = 1.35;

function normalize(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function productByName(name: string): CatalogProduct | undefined {
    return CATALOG.find((product) => product.name === name);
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
    // Prefer the longest matching term, so "gluten free bread" finds
    // Gluten-Free Bread rather than Whole Wheat Bread through "bread".
    let best: { product: CatalogProduct; length: number } | undefined;
    for (const product of CATALOG) {
        for (const term of [product.name, ...product.aliases]) {
            const normalizedTerm = normalize(term);
            const isMatch =
                new RegExp(`(^| )${normalizedTerm}( |$)`).test(needle) ||
                (needle.length >= 3 && normalizedTerm.includes(needle));
            if (isMatch && normalizedTerm.length > (best?.length ?? 0)) {
                best = { product, length: normalizedTerm.length };
            }
        }
    }
    return best?.product;
}

// Whether a product meets one dietary preference.
export function meetsPreference(product: CatalogProduct, preference: DietaryPreference): boolean {
    if (product.nonFood) {
        return true;
    }
    const contains = new Set(product.contains ?? []);
    const hasMeat = contains.has('meat') || contains.has('pork');
    switch (preference) {
        case 'glutenFree':
            return !contains.has('gluten');
        case 'vegetarian':
            return !hasMeat && !contains.has('fish') && !contains.has('gelatin');
        case 'vegan':
            return (
                !hasMeat &&
                !contains.has('fish') &&
                !contains.has('gelatin') &&
                !contains.has('dairy') &&
                !contains.has('egg') &&
                product.name !== 'Honey'
            );
        case 'dairyFree':
            return !contains.has('dairy');
        case 'nutFree':
            return !contains.has('nuts');
        case 'kosher':
            return product.kosher ?? !hasMeat;
        case 'halal':
            return product.halal ?? (!hasMeat && !contains.has('gelatin'));
    }
}

export interface ResolvedProduct {
    product: CatalogProduct;
    substitutedFrom?: CatalogProduct;
    isOrganic: boolean;
    noOrganicOption: boolean;
    unmetPreferences: DietaryPreference[];
}

// Applies the shopper's preferences to a matched product: swaps in the first
// substitute that meets every dietary preference, and picks the organic
// version when one exists.
export function resolveProduct(product: CatalogProduct, preferences: Preference[]): ResolvedProduct {
    const dietary = preferences.filter((preference): preference is DietaryPreference => preference !== 'organic');
    const meetsAll = (candidate: CatalogProduct) => dietary.every((preference) => meetsPreference(candidate, preference));

    let chosen = product;
    let substitutedFrom: CatalogProduct | undefined;
    if (!meetsAll(product)) {
        const substitute = (product.substitutes ?? [])
            .map(productByName)
            .find((candidate): candidate is CatalogProduct => candidate !== undefined && meetsAll(candidate));
        if (substitute) {
            chosen = substitute;
            substitutedFrom = product;
        }
    }

    const wantsOrganic = preferences.includes('organic') && !chosen.nonFood;
    return {
        product: chosen,
        substitutedFrom,
        isOrganic: wantsOrganic && Boolean(chosen.organic),
        noOrganicOption: wantsOrganic && !chosen.organic,
        unmetPreferences: dietary.filter((preference) => !meetsPreference(chosen, preference)),
    };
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
    isOrganic = false,
): { unitPrice: number; brand: string } | undefined {
    if (product.unavailableAt?.includes(storeId)) {
        return undefined;
    }
    const key = isOrganic ? `Organic ${product.name}` : product.name;
    const premium = isOrganic ? ORGANIC_PREMIUM : 1;
    const raw = product.basePrice * premium * STORE_PRICE_LEVEL[storeId] * variation(key, storeId);
    // Round to retail-style prices ending in 9.
    const unitPrice = Math.max(0.29, Math.floor(raw * 10) / 10 + 0.09);
    return {
        unitPrice: Number(unitPrice.toFixed(2)),
        brand: isOrganic ? STORE_ORGANIC_BRAND[storeId] : STORE_BRAND[storeId],
    };
}
