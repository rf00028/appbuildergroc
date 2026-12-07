import { findProduct } from './catalog';
import type { ListItemRequest } from './types';

export interface GeneratedList {
    title: string;
    items: ListItemRequest[];
    // Ingredient lines no catalog product matched. They're added to the list
    // as written so nothing is lost.
    unmatched: string[];
}

const UNITS = [
    'cups?', 'c', 'tablespoons?', 'tbsps?', 'tbs', 'teaspoons?', 'tsps?', 'ounces?', 'oz', 'fl oz', 'pounds?', 'lbs?',
    'grams?', 'g', 'kg', 'kilograms?', 'ml', 'milliliters?', 'l', 'liters?', 'litres?', 'quarts?', 'qt', 'pints?',
    'pinch(es)?', 'dash(es)?', 'cloves?', 'cans?', 'packages?', 'pkgs?', 'sticks?', 'slices?', 'bunch(es)?',
    'handfuls?', 'jars?', 'bottles?', 'containers?', 'boxes', 'box', 'bags?', 'sprigs?', 'heads?', 'pieces?',
    'stalks?', 'whole', 'large', 'medium', 'small', 'extra large', 'heaping', 'level', 'scant',
];

const DESCRIPTORS = [
    'fresh(ly)?', 'chopped', 'diced', 'minced', 'sliced', 'grated', 'crushed', 'ground', 'finely', 'roughly',
    'thinly', 'coarsely', 'divided', 'softened', 'melted', 'room temperature', 'at room temperature', 'cold',
    'warm', 'packed', 'lightly', 'firmly', 'beaten', 'peeled', 'seeded', 'cubed', 'halved', 'quartered',
    'boneless', 'skinless', 'to taste', 'optional', 'for serving', 'for garnish', 'plus more', 'or more', 'about',
    'approximately', 'of',
];

const UNIT_PATTERN = new RegExp(`^(${UNITS.join('|')})\\b\\.?\\s*`, 'i');
const DESCRIPTOR_PATTERN = new RegExp(`\\b(${DESCRIPTORS.join('|')})\\b`, 'gi');
const QUANTITY_PATTERN = /^[\d\s./½¼¾⅓⅔⅛⅜⅝⅞-]+(to\s+[\d./½¼¾⅓⅔⅛]+\s*)?/;
const WATER_PATTERN = /^((warm|cold|hot|boiling|ice|filtered|tap) )?water$|^ice( cubes)?$/;

// Turns "2 1/2 cups all-purpose flour, sifted" into "all-purpose flour".
export function ingredientName(line: string): string {
    let text = line
        .replace(/<[^>]*>/g, ' ')
        .replace(/\([^)]*\)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    // Drop preparation notes after the first comma.
    text = text.split(',')[0] ?? text;
    text = text.replace(QUANTITY_PATTERN, '').trim();
    for (let i = 0; i < 3; i += 1) {
        text = text.replace(UNIT_PATTERN, '').replace(QUANTITY_PATTERN, '').trim();
    }
    return text.replace(DESCRIPTOR_PATTERN, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

// Matches ingredient lines to catalog products, one package per product.
export function itemsFromIngredients(title: string, lines: string[]): GeneratedList {
    const items = new Map<string, ListItemRequest>();
    const unmatched: string[] = [];
    for (const line of lines.slice(0, 100)) {
        const name = ingredientName(line);
        if (!name || WATER_PATTERN.test(name)) {
            continue;
        }
        // "salt and pepper" names two products; "mac and cheese" may name one.
        const parts = findProduct(name) ? [name] : name.split(/\s+(?:and|or|&)\s+/);
        for (const part of parts) {
            const product = findProduct(part);
            const key = product?.name ?? part;
            if (!product && WATER_PATTERN.test(part)) {
                continue;
            }
            if (!product && !unmatched.includes(part)) {
                unmatched.push(part);
            }
            if (!items.has(key)) {
                items.set(key, { name: key, quantity: 1 });
            }
        }
    }
    return { title, items: [...items.values()], unmatched };
}

function decodeEntities(text: string): string {
    return text
        .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
        .replace(/&quot;/g, '"')
        .replace(/&apos;|&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

function findRecipeNode(node: unknown): Record<string, unknown> | undefined {
    if (Array.isArray(node)) {
        for (const child of node) {
            const found = findRecipeNode(child);
            if (found) {
                return found;
            }
        }
        return undefined;
    }
    if (typeof node !== 'object' || node === null) {
        return undefined;
    }
    const record = node as Record<string, unknown>;
    const type = record['@type'];
    const types = Array.isArray(type) ? type : [type];
    if (types.includes('Recipe')) {
        return record;
    }
    return findRecipeNode(record['@graph']) ?? findRecipeNode(record.mainEntity);
}

// Reads the schema.org Recipe that most recipe sites embed as JSON-LD.
export function extractRecipe(html: string): { title: string; ingredients: string[] } | undefined {
    const scripts = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
    for (const [, json] of scripts) {
        let parsed: unknown;
        try {
            parsed = JSON.parse(json ?? '');
        } catch {
            continue;
        }
        const recipe = findRecipeNode(parsed);
        const ingredients = recipe?.recipeIngredient ?? recipe?.ingredients;
        if (recipe && Array.isArray(ingredients)) {
            return {
                title: typeof recipe.name === 'string' ? decodeEntities(recipe.name) : 'Recipe',
                ingredients: ingredients
                    .filter((line): line is string => typeof line === 'string')
                    .map(decodeEntities),
            };
        }
    }
    return undefined;
}

const MAX_TEXT_LENGTH = 20_000;

// Turns pasted recipe text, one ingredient per line, into grocery items.
export function itemsFromRecipeText(text: string): GeneratedList {
    const lines = text
        .slice(0, MAX_TEXT_LENGTH)
        .split(/\r?\n/)
        .map((line) => line.replace(/^\s*(?:[-*•▢□]|\d+[.)])\s+/, '').trim())
        // Skip headings like "Ingredients" or "For the frosting:".
        .filter((line) => line && !/^(ingredients|directions|instructions|method|steps)\b|:$/i.test(line));
    return itemsFromIngredients('Pasted recipe', lines);
}
