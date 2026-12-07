import { request } from '@datadog/action-catalog/http/http';

import { extractRecipe, itemsFromIngredients, type GeneratedList } from './connectors/recipes';

function parseRecipeUrl(url: unknown): string {
    if (typeof url !== 'string') {
        throw new Error('Enter a recipe link.');
    }
    let parsed: URL;
    try {
        parsed = new URL(url.trim());
    } catch {
        throw new Error('That doesn’t look like a link. Paste the full address, starting with https://.');
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Only http and https recipe links are supported.');
    }
    return parsed.toString();
}

// Fetches a recipe page and turns its ingredient list into grocery items.
export async function listFromRecipeUrl(url: string): Promise<GeneratedList> {
    const response = await request({
        inputs: {
            verb: 'GET',
            url: parseRecipeUrl(url),
            followRedirect: true,
            responseParsing: 'raw',
            responseEncoding: 'utf8',
            requestHeaders: [
                { key: 'Accept', value: ['text/html,application/xhtml+xml'] },
                { key: 'User-Agent', value: ['Mozilla/5.0 (compatible; GroceryListApp/1.0)'] },
            ],
        },
    });
    if (response.status >= 400) {
        throw new Error(`The recipe site answered with status ${response.status}.`);
    }
    const html = typeof response.body === 'string' ? response.body : JSON.stringify(response.body ?? '');
    const recipe = extractRecipe(html);
    if (!recipe || recipe.ingredients.length === 0) {
        throw new Error(
            'Couldn’t find a recipe on that page. Copy the ingredient list and use “Paste recipe” instead.',
        );
    }
    return itemsFromIngredients(recipe.title, recipe.ingredients);
}
