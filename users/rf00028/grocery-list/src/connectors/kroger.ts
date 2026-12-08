import { request } from '@datadog/action-catalog/http/http';

import type { KrogerLocation } from './types';

// Server-side helpers for the Kroger public API. Import them only from backend
// functions: the Datadog HTTP connection holds the Kroger client ID and secret
// as Basic Auth, which is what Kroger's token endpoint expects.
const KROGER_CONNECTION_ID = 'c4158a42-3b06-44c3-bc09-94a6c49a72c0';
const API = 'https://api.kroger.com/v1';

export interface KrogerProduct {
    productId: string;
    description: string;
    brand?: string;
    size?: string;
    unitPrice?: number;
    inStock: boolean;
}

export function isKrogerLocationId(value: unknown): value is string {
    return typeof value === 'string' && /^[A-Za-z0-9]{8}$/.test(value);
}

function errorMessage(status: number, body: unknown): string {
    const detail =
        typeof body === 'object' && body !== null
            ? ((body as Record<string, unknown>).error_description ??
              (body as Record<string, unknown>).message ??
              (body as { errors?: { reason?: string } }).errors?.reason)
            : undefined;
    return `Kroger answered with status ${status}${typeof detail === 'string' ? `: ${detail}` : ''}`;
}

// Client-credentials token for product and location lookups. Each backend
// call runs in a fresh process, so the token isn't cached between calls.
export async function getKrogerToken(): Promise<string> {
    const response = await request({
        connectionId: KROGER_CONNECTION_ID,
        inputs: {
            verb: 'POST',
            url: `${API}/connect/oauth2/token`,
            requestHeaders: [{ key: 'Content-Type', value: ['application/x-www-form-urlencoded'] }],
            body: 'grant_type=client_credentials&scope=product.compact',
            responseParsing: 'json',
        },
    });
    const token = (response.body as { access_token?: unknown } | undefined)?.access_token;
    if (response.status >= 400 || typeof token !== 'string') {
        throw new Error(errorMessage(response.status, response.body));
    }
    return token;
}

async function get(token: string, path: string, params: Record<string, string>): Promise<unknown> {
    const response = await request({
        inputs: {
            verb: 'GET',
            url: `${API}${path}`,
            urlParams: Object.entries(params).map(([key, value]) => ({ key, value })),
            requestHeaders: [
                { key: 'Authorization', value: [`Bearer ${token}`] },
                { key: 'Accept', value: ['application/json'] },
            ],
            responseParsing: 'json',
        },
    });
    if (response.status >= 400) {
        throw new Error(errorMessage(response.status, response.body));
    }
    return response.body;
}

interface RawLocation {
    locationId?: string;
    name?: string;
    chain?: string;
    address?: { addressLine1?: string; city?: string; state?: string; zipCode?: string };
}

// Kroger lists the nearest stores first.
export async function searchLocations(
    token: string,
    near: { zipCode: string } | { latitude: number; longitude: number },
): Promise<KrogerLocation[]> {
    const params: Record<string, string> =
        'zipCode' in near
            ? { 'filter.zipCode.near': near.zipCode }
            : { 'filter.latLong.near': `${near.latitude},${near.longitude}` };
    const body = (await get(token, '/locations', {
        ...params,
        'filter.radiusInMiles': '50',
        'filter.limit': '8',
    })) as { data?: RawLocation[] } | undefined;
    return (body?.data ?? []).flatMap((location) => {
        if (!isKrogerLocationId(location.locationId)) {
            return [];
        }
        const { addressLine1, city, state, zipCode } = location.address ?? {};
        return [
            {
                locationId: location.locationId,
                name: location.name ?? 'Kroger',
                chain: location.chain ?? 'KROGER',
                address: [addressLine1, city, [state, zipCode].filter(Boolean).join(' ')].filter(Boolean).join(', '),
            },
        ];
    });
}

interface RawProduct {
    productId?: string;
    description?: string;
    brand?: string;
    items?: {
        size?: string;
        price?: { regular?: number; promo?: number };
        inventory?: { stockLevel?: string };
    }[];
}

// Best match for a search term at one store, with that store's price.
export async function searchProduct(
    token: string,
    term: string,
    locationId: string,
): Promise<KrogerProduct | undefined> {
    const body = (await get(token, '/products', {
        'filter.term': term,
        'filter.locationId': locationId,
        'filter.limit': '5',
    })) as { data?: RawProduct[] } | undefined;
    const products = body?.data ?? [];
    // Prefer the first result the store actually prices.
    const product = products.find((candidate) => candidate.items?.[0]?.price?.regular) ?? products[0];
    if (!product?.productId) {
        return undefined;
    }
    const item = product.items?.[0];
    const promo = item?.price?.promo;
    const regular = item?.price?.regular;
    const unitPrice = promo && promo > 0 ? promo : regular && regular > 0 ? regular : undefined;
    return {
        productId: product.productId,
        description: product.description ?? term,
        brand: product.brand,
        size: item?.size,
        unitPrice,
        inStock: unitPrice !== undefined && item?.inventory?.stockLevel !== 'TEMPORARILY_OUT_OF_STOCK',
    };
}
