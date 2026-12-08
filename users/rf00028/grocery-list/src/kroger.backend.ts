import { getKrogerToken, searchLocations } from './connectors/kroger';
import type { KrogerLocation } from './connectors/types';

// Finds the Kroger-family stores nearest a US ZIP code or a position.
export async function findKrogerStores(
    near: { zipCode: string } | { latitude: number; longitude: number },
): Promise<KrogerLocation[]> {
    if (typeof near !== 'object' || near === null) {
        throw new Error('Enter a ZIP code.');
    }
    if ('zipCode' in near) {
        const zipCode = String(near.zipCode).trim();
        if (!/^\d{5}$/.test(zipCode)) {
            throw new Error('Enter a 5-digit ZIP code.');
        }
        return searchLocations(await getKrogerToken(), { zipCode });
    }
    const { latitude, longitude } = near;
    if (
        typeof latitude !== 'number' ||
        typeof longitude !== 'number' ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180
    ) {
        throw new Error('That location isn’t valid.');
    }
    return searchLocations(await getKrogerToken(), {
        latitude: Number(latitude.toFixed(4)),
        longitude: Number(longitude.toFixed(4)),
    });
}
