import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@datadog/druids/form/Button';
import { InputText } from '@datadog/druids/form/InputText';
import { MessageBox } from '@datadog/druids/misc/MessageBox';

import type { KrogerLocation } from './connectors/types';
import { findKrogerStores } from './kroger.backend';

type Near = { zipCode: string } | { latitude: number; longitude: number };

// Browsers often block geolocation in embedded apps, so the ZIP code is the
// main path and "Use my location" is a shortcut when it's allowed.
function currentPosition(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Your browser can’t share your location here. Enter your ZIP code instead.'));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
            () => reject(new Error('Location access is blocked in this embedded app. Enter your ZIP code instead.')),
            { timeout: 10000, maximumAge: 600000 },
        );
    });
}

// Finds the Kroger stores near the user and selects the closest one.
export function KrogerStorePicker({
    store,
    onSelect,
}: {
    store?: KrogerLocation;
    onSelect: (store: KrogerLocation) => void;
}) {
    const [zipCode, setZipCode] = useState('');
    const [isEditing, setIsEditing] = useState(!store);
    const [nearby, setNearby] = useState<KrogerLocation[]>([]);

    const search = useMutation({
        mutationFn: async (near: Near | 'here') => findKrogerStores(near === 'here' ? await currentPosition() : near),
        onSuccess: (locations) => {
            setNearby(locations);
            const [closest] = locations;
            if (closest) {
                onSelect(closest);
            }
        },
    });

    const findByZip = () => {
        if (/^\d{5}$/.test(zipCode.trim())) {
            search.mutate({ zipCode: zipCode.trim() });
        }
    };

    if (store && !isEditing) {
        return (
            <div className="kroger-store">
                <span className="kroger-pin" aria-hidden>
                    📍
                </span>
                <div className="kroger-store-text">
                    <span className="kroger-store-name">
                        {store.name} <span className="live-pill">Live prices</span>
                    </span>
                    <span className="hint">{store.address}</span>
                </div>
                <Button label="Change store" size="sm" isNaked onClick={() => setIsEditing(true)} />
            </div>
        );
    }

    return (
        <div className="kroger-picker">
            <div className="kroger-picker-header">
                <span className="kroger-store-name">📍 Find your nearest Kroger</span>
                <span className="hint">Prices and stock come live from the store you pick.</span>
            </div>
            <div className="add-row">
                <InputText
                    value={zipCode}
                    placeholder="ZIP code, e.g. 45202"
                    onChange={(event) => setZipCode(event.target.value.replace(/\D/g, '').slice(0, 5))}
                    onReturn={findByZip}
                    isFullWidth
                />
                <Button
                    label="Find stores"
                    isPrimary
                    onClick={findByZip}
                    isDisabled={zipCode.length !== 5}
                    isLoading={search.isPending && search.variables !== 'here'}
                />
                <Button
                    label="Use my location"
                    onClick={() => search.mutate('here')}
                    isLoading={search.isPending && search.variables === 'here'}
                />
                {store && <Button label="Cancel" isNaked onClick={() => setIsEditing(false)} />}
            </div>
            {search.isError && (
                <MessageBox level="danger" title="Couldn't find Kroger stores" marginTop="sm">
                    {search.error instanceof Error ? search.error.message : 'The Kroger lookup failed.'}
                </MessageBox>
            )}
            {search.isSuccess && nearby.length === 0 && (
                <p className="hint">No Kroger-family stores within 50 miles of there.</p>
            )}
            {nearby.length > 0 && (
                <ul className="kroger-results">
                    {nearby.map((location, index) => {
                        const isSelected = location.locationId === store?.locationId;
                        return (
                            <li key={location.locationId}>
                                <button
                                    type="button"
                                    className={`kroger-result${isSelected ? ' is-selected' : ''}`}
                                    onClick={() => {
                                        onSelect(location);
                                        setIsEditing(false);
                                    }}
                                >
                                    <span className="kroger-store-name">
                                        {location.name}
                                        {index === 0 && <span className="live-pill">Closest</span>}
                                    </span>
                                    <span className="hint">{location.address}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
            {nearby.length > 0 && store && (
                <Button label="Use this store" size="sm" isPrimary marginTop="sm" onClick={() => setIsEditing(false)} />
            )}
        </div>
    );
}
