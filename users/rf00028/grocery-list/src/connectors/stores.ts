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
