import type { DietaryPreference } from './preferences';

export type StoreId = 'walmart' | 'instacart' | 'kroger' | 'aldi' | 'amazonfresh';

export interface StoreConnector {
    id: StoreId;
    name: string;
    tagline: string;
    color: string;
    // Orders at or above this subtotal skip the delivery fee.
    freeDeliveryMinimum: number;
    deliveryFee: number;
    // Fraction of the subtotal charged as a service fee.
    serviceFeeRate: number;
    // Demo connectors price from a sample catalog instead of a live retailer API.
    mode: 'demo';
    // Retailer pages the user opens in a new tab. Sign-in and checkout happen
    // on the retailer's site, so the app never handles account credentials.
    signInUrl: string;
    cartUrl: string;
    searchUrl: (query: string) => string;
}

export interface ListItemRequest {
    name: string;
    quantity: number;
}

export interface StoreOffer {
    storeId: StoreId;
    available: boolean;
    brand?: string;
    unitPrice?: number;
    linePrice?: number;
    // Set when the price comes from the retailer's live API instead of the
    // demo catalog.
    isLive?: boolean;
    // Retailer product the live price is for.
    productId?: string;
    description?: string;
}

export interface PricedItem {
    request: ListItemRequest;
    // Catalog product the free-text name resolved to, if any.
    productName?: string;
    size?: string;
    // Catalog product the name matched before a dietary substitute replaced it.
    substitutedFrom?: string;
    isOrganic?: boolean;
    // Organic was requested but the product has no organic version.
    noOrganicOption?: boolean;
    // Dietary preferences the priced product still doesn't meet.
    unmetPreferences?: DietaryPreference[];
    offers: StoreOffer[];
    cheapestStoreId?: StoreId;
}

export interface StoreTotal {
    storeId: StoreId;
    itemsAvailable: number;
    subtotal: number;
    deliveryFee: number;
    serviceFee: number;
    total: number;
}

export interface SplitCartLine {
    itemName: string;
    storeId: StoreId;
    linePrice: number;
}

export interface PriceListResult {
    items: PricedItem[];
    totals: StoreTotal[];
    // Store with the lowest total among those that carry every matched item.
    bestStoreId?: StoreId;
    splitCart: {
        lines: SplitCartLine[];
        subtotal: number;
    };
    // Kroger store the Kroger prices come from, when one is selected.
    kroger?: {
        locationId: string;
        // Set when the live lookup failed and Kroger fell back to demo prices.
        error?: string;
    };
}

export interface KrogerLocation {
    locationId: string;
    name: string;
    chain: string;
    address: string;
}
