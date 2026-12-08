import { findProduct, priceAt, resolveProduct } from './connectors/catalog';
import { isPreference, type Preference } from './connectors/preferences';
import { getKrogerToken, isKrogerLocationId, searchProduct, type KrogerProduct } from './connectors/kroger';
import { getStore, isStoreId } from './connectors/stores';
import type {
    ListItemRequest,
    PricedItem,
    PriceListResult,
    StoreId,
    StoreOffer,
    StoreTotal,
} from './connectors/types';

const MAX_ITEMS = 100;
const MAX_QUANTITY = 99;

function roundCents(value: number): number {
    return Math.round(value * 100) / 100;
}

function sanitizeItems(items: unknown): ListItemRequest[] {
    if (!Array.isArray(items)) {
        throw new Error('items must be an array');
    }
    return items.slice(0, MAX_ITEMS).flatMap((item: unknown) => {
        if (typeof item !== 'object' || item === null) {
            return [];
        }
        const { name, quantity } = item as Record<string, unknown>;
        if (typeof name !== 'string' || !name.trim()) {
            return [];
        }
        const qty = typeof quantity === 'number' && Number.isFinite(quantity) ? quantity : 1;
        return [
            {
                name: name.trim().slice(0, 80),
                quantity: Math.min(MAX_QUANTITY, Math.max(1, Math.round(qty))),
            },
        ];
    });
}

function sanitizeStores(storeIds: unknown): StoreId[] {
    if (!Array.isArray(storeIds)) {
        throw new Error('storeIds must be an array');
    }
    return [...new Set(storeIds.filter(isStoreId))];
}

function sanitizePreferences(preferences: unknown): Preference[] {
    return Array.isArray(preferences) ? [...new Set(preferences.filter(isPreference))] : [];
}

// Looks up every term at one Kroger store. Terms Kroger doesn't carry map to
// undefined.
async function krogerProducts(terms: string[], locationId: string): Promise<Map<string, KrogerProduct | undefined>> {
    const token = await getKrogerToken();
    const unique = [...new Set(terms)];
    const results = await Promise.all(unique.map((term) => searchProduct(token, term, locationId)));
    return new Map(unique.map((term, index) => [term, results[index]]));
}

// Prices a grocery list at every enabled store connector and works out the
// cheapest single store and the cheapest split across stores. Dietary
// preferences swap in substitutes and organic versions before pricing. With a
// Kroger store selected, Kroger prices come live from that store.
export async function priceList(
    items: ListItemRequest[],
    storeIds: StoreId[],
    preferences: Preference[] = [],
    krogerLocationId?: string,
): Promise<PriceListResult> {
    const requests = sanitizeItems(items);
    const stores = sanitizeStores(storeIds);
    const activePreferences = sanitizePreferences(preferences);

    const resolvedItems = requests.map((request) => {
        const matched = findProduct(request.name);
        return { request, resolved: matched ? resolveProduct(matched, activePreferences) : undefined };
    });
    const termFor = ({ product, isOrganic }: { product: { name: string }; isOrganic: boolean }) =>
        isOrganic ? `Organic ${product.name}` : product.name;

    let kroger: PriceListResult['kroger'];
    let live: Map<string, KrogerProduct | undefined> | undefined;
    if (stores.includes('kroger') && isKrogerLocationId(krogerLocationId)) {
        kroger = { locationId: krogerLocationId };
        try {
            const terms = resolvedItems.flatMap(({ resolved }) => (resolved ? [termFor(resolved)] : []));
            live = await krogerProducts(terms, krogerLocationId);
        } catch (error) {
            kroger.error = error instanceof Error ? error.message : 'The Kroger lookup failed.';
        }
    }

    const pricedItems: PricedItem[] = resolvedItems.map(({ request, resolved }) => {
        if (!resolved) {
            return { request, offers: [] };
        }
        const { product, isOrganic } = resolved;
        const offers: StoreOffer[] = stores.map((storeId) => {
            if (storeId === 'kroger' && live) {
                const match = live.get(termFor(resolved));
                if (!match?.inStock || match.unitPrice === undefined) {
                    return { storeId, available: false, isLive: true, productId: match?.productId };
                }
                return {
                    storeId,
                    available: true,
                    isLive: true,
                    brand: match.brand,
                    productId: match.productId,
                    description: [match.description, match.size].filter(Boolean).join(' · '),
                    unitPrice: match.unitPrice,
                    linePrice: roundCents(match.unitPrice * request.quantity),
                };
            }
            const price = priceAt(product, storeId, isOrganic);
            if (!price) {
                return { storeId, available: false };
            }
            return {
                storeId,
                available: true,
                brand: price.brand,
                unitPrice: price.unitPrice,
                linePrice: roundCents(price.unitPrice * request.quantity),
            };
        });
        const cheapest = offers
            .filter((offer) => offer.available)
            .sort((a, b) => (a.linePrice ?? 0) - (b.linePrice ?? 0))[0];
        return {
            request,
            productName: isOrganic ? `Organic ${product.name}` : product.name,
            size: product.size,
            substitutedFrom: resolved.substitutedFrom?.name,
            isOrganic,
            noOrganicOption: resolved.noOrganicOption || undefined,
            unmetPreferences: resolved.unmetPreferences.length > 0 ? resolved.unmetPreferences : undefined,
            offers,
            cheapestStoreId: cheapest?.storeId,
        };
    });

    const matchedCount = pricedItems.filter((item) => item.productName).length;

    const totals: StoreTotal[] = stores.map((storeId) => {
        const store = getStore(storeId);
        let subtotal = 0;
        let itemsAvailable = 0;
        for (const item of pricedItems) {
            const offer = item.offers.find((candidate) => candidate.storeId === storeId);
            if (offer?.available && offer.linePrice !== undefined) {
                subtotal += offer.linePrice;
                itemsAvailable += 1;
            }
        }
        const deliveryFee = subtotal === 0 || subtotal >= store.freeDeliveryMinimum ? 0 : store.deliveryFee;
        const serviceFee = roundCents(subtotal * store.serviceFeeRate);
        return {
            storeId,
            itemsAvailable,
            subtotal: roundCents(subtotal),
            deliveryFee,
            serviceFee,
            total: roundCents(subtotal + deliveryFee + serviceFee),
        };
    });

    const bestStore = totals
        .filter((total) => matchedCount > 0 && total.itemsAvailable === matchedCount)
        .sort((a, b) => a.total - b.total)[0];

    const splitLines = pricedItems.flatMap((item) => {
        const offer = item.offers.find((candidate) => candidate.storeId === item.cheapestStoreId);
        if (!item.productName || !offer?.linePrice) {
            return [];
        }
        return [{ itemName: item.productName, storeId: offer.storeId, linePrice: offer.linePrice }];
    });

    return {
        items: pricedItems,
        totals,
        bestStoreId: bestStore?.storeId,
        kroger,
        splitCart: {
            lines: splitLines,
            subtotal: roundCents(splitLines.reduce((sum, line) => sum + line.linePrice, 0)),
        },
    };
}
