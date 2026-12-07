// Dietary preferences a shopper can turn on. Organic changes which version of
// a product is priced; the others rule products out and trigger substitutes.
export const PREFERENCES = [
    { id: 'organic', label: 'Organic' },
    { id: 'glutenFree', label: 'Gluten-free' },
    { id: 'vegetarian', label: 'Vegetarian' },
    { id: 'vegan', label: 'Vegan' },
    { id: 'dairyFree', label: 'Dairy-free' },
    { id: 'nutFree', label: 'Nut-free' },
    { id: 'kosher', label: 'Kosher' },
    { id: 'halal', label: 'Halal' },
] as const;

export type Preference = (typeof PREFERENCES)[number]['id'];

export type DietaryPreference = Exclude<Preference, 'organic'>;

export const PREFERENCE_IDS: Preference[] = PREFERENCES.map((preference) => preference.id);

export function isPreference(value: unknown): value is Preference {
    return typeof value === 'string' && PREFERENCE_IDS.includes(value as Preference);
}

export function preferenceLabel(id: Preference): string {
    return PREFERENCES.find((preference) => preference.id === id)?.label ?? id;
}
