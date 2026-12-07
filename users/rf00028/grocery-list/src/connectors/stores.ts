import type { StoreConnector, StoreId } from './types';

export const STORE_CONNECTORS: StoreConnector[] = [
    {
        id: 'walmart',
        name: 'Walmart+',
        tagline: 'Free delivery on $35+ for members',
        color: '#0071dc',
        freeDeliveryMinimum: 35,
        deliveryFee: 9.95,
        serviceFeeRate: 0,
        mode: 'demo',
        signInUrl: 'https://www.walmart.com/account/login',
        cartUrl: 'https://www.walmart.com/cart',
        searchUrl: (query) => `https://www.walmart.com/search?q=${encodeURIComponent(query)}`,
    },
    {
        id: 'instacart',
        name: 'Instacart',
        tagline: 'Same-day delivery from local stores',
        color: '#0aad0a',
        freeDeliveryMinimum: 35,
        deliveryFee: 3.99,
        serviceFeeRate: 0.05,
        mode: 'demo',
        signInUrl: 'https://www.instacart.com/login',
        cartUrl: 'https://www.instacart.com/store',
        searchUrl: (query) => `https://www.instacart.com/store/s?k=${encodeURIComponent(query)}`,
    },
    {
        id: 'kroger',
        name: 'Kroger',
        tagline: 'Pickup and delivery with Boost',
        color: '#21409a',
        freeDeliveryMinimum: 35,
        deliveryFee: 6.95,
        serviceFeeRate: 0,
        mode: 'demo',
        signInUrl: 'https://www.kroger.com/signin',
        cartUrl: 'https://www.kroger.com/cart',
        searchUrl: (query) => `https://www.kroger.com/search?query=${encodeURIComponent(query)}`,
    },
    {
        id: 'aldi',
        name: 'Aldi',
        tagline: 'Store brands with free curbside pickup',
        color: '#f26c21',
        freeDeliveryMinimum: 0,
        deliveryFee: 0,
        serviceFeeRate: 0,
        mode: 'demo',
        signInUrl: 'https://www.aldi.us/',
        cartUrl: 'https://www.aldi.us/',
        searchUrl: (query) => `https://www.aldi.us/results?q=${encodeURIComponent(query)}`,
    },
    {
        id: 'amazonfresh',
        name: 'Amazon Fresh',
        tagline: 'Prime delivery, free on $150+',
        color: '#232f3e',
        freeDeliveryMinimum: 150,
        deliveryFee: 9.95,
        serviceFeeRate: 0,
        mode: 'demo',
        signInUrl: 'https://www.amazon.com/gp/css/homepage.html',
        cartUrl: 'https://www.amazon.com/gp/cart/view.html',
        searchUrl: (query) => `https://www.amazon.com/s?k=${encodeURIComponent(query)}&i=amazonfresh`,
    },
];

export const STORE_IDS = STORE_CONNECTORS.map((store) => store.id);

export function getStore(id: StoreId): StoreConnector {
    const store = STORE_CONNECTORS.find((candidate) => candidate.id === id);
    if (!store) {
        throw new Error(`Unknown store: ${id}`);
    }
    return store;
}

export function isStoreId(value: unknown): value is StoreId {
    return typeof value === 'string' && STORE_IDS.includes(value as StoreId);
}
