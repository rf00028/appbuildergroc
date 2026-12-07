import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@datadog/druids/form/Button';
import { InputText } from '@datadog/druids/form/InputText';
import { TextArea } from '@datadog/druids/form/TextArea';
import { ToggleButtons } from '@datadog/druids/form/ToggleButtons';
import { MessageBox } from '@datadog/druids/misc/MessageBox';
import { Text } from '@datadog/druids/typography/Text';

import { planEvent } from './connectors/events';
import { itemsFromRecipeText, type GeneratedList } from './connectors/recipes';
import type { ListItemRequest } from './connectors/types';
import { listFromRecipeUrl } from './generateList.backend';

type Source = 'event' | 'recipeUrl' | 'recipeText';

interface Draft {
    title: string;
    detail?: string;
    items: ListItemRequest[];
    unmatched: string[];
}

const SOURCE_OPTIONS = [
    { value: 'event' as const, label: 'Event' },
    { value: 'recipeUrl' as const, label: 'Recipe link' },
    { value: 'recipeText' as const, label: 'Paste recipe' },
];

function fromRecipe(list: GeneratedList): Draft {
    return { title: list.title, items: list.items, unmatched: list.unmatched };
}

// Generates a shopping list from an event description or a recipe, and lets
// the user review it before adding it to their list.
export function ListGenerator({ onAdd }: { onAdd: (items: ListItemRequest[], replace: boolean) => void }) {
    const [source, setSource] = useState<Source>('event');
    const [eventText, setEventText] = useState('');
    const [recipeUrl, setRecipeUrl] = useState('');
    const [recipeText, setRecipeText] = useState('');
    const [draft, setDraft] = useState<Draft>();

    const fetchRecipe = useMutation({
        mutationFn: (url: string) => listFromRecipeUrl(url),
        onSuccess: (list) => setDraft(fromRecipe(list)),
    });

    const generate = () => {
        fetchRecipe.reset();
        if (source === 'event' && eventText.trim()) {
            const plan = planEvent(eventText);
            setDraft({
                title: plan.label,
                detail: `${plan.guests} ${plan.isForKids ? 'kids' : 'guests'}${
                    plan.isMatched ? '' : ' · no event type recognized, so this is a general party list'
                }`,
                items: plan.items,
                unmatched: [],
            });
        } else if (source === 'recipeUrl' && recipeUrl.trim()) {
            setDraft(undefined);
            fetchRecipe.mutate(recipeUrl);
        } else if (source === 'recipeText' && recipeText.trim()) {
            setDraft(fromRecipe(itemsFromRecipeText(recipeText)));
        }
    };

    const apply = (replace: boolean) => {
        if (draft) {
            onAdd(draft.items, replace);
            setDraft(undefined);
        }
    };

    return (
        <section className="panel">
            <div className="panel-header order-header">
                <Text as="h2" size="lg" weight="bold">
                    Generate a list
                </Text>
                <ToggleButtons<Source>
                    size="sm"
                    value={source}
                    options={SOURCE_OPTIONS}
                    onChange={(value) => {
                        setSource(value);
                        setDraft(undefined);
                        fetchRecipe.reset();
                    }}
                />
            </div>

            {source === 'event' && (
                <div className="add-row">
                    <InputText
                        value={eventText}
                        placeholder="Describe the event, e.g. 10 year old girl's birthday for 12 kids"
                        onChange={(event) => setEventText(event.target.value)}
                        onReturn={generate}
                        isFullWidth
                    />
                    <Button label="Generate" isPrimary onClick={generate} isDisabled={!eventText.trim()} />
                </div>
            )}
            {source === 'recipeUrl' && (
                <div className="add-row">
                    <InputText
                        value={recipeUrl}
                        placeholder="https://www.example.com/recipes/chocolate-chip-cookies"
                        onChange={(event) => setRecipeUrl(event.target.value)}
                        onReturn={generate}
                        isFullWidth
                    />
                    <Button
                        label="Get ingredients"
                        isPrimary
                        onClick={generate}
                        isDisabled={!recipeUrl.trim()}
                        isLoading={fetchRecipe.isPending}
                    />
                </div>
            )}
            {source === 'recipeText' && (
                <>
                    <TextArea
                        value={recipeText}
                        placeholder={'Paste the ingredients, one per line:\n2 cups all-purpose flour\n1 cup butter, softened\n3 large eggs'}
                        onChange={(event) => setRecipeText(event.target.value)}
                        defaultRows={6}
                        maxRows={14}
                        isFullWidth
                    />
                    <Button
                        label="Get ingredients"
                        isPrimary
                        onClick={generate}
                        isDisabled={!recipeText.trim()}
                        marginTop="sm"
                    />
                </>
            )}
            <Text as="p" size="sm" variant="secondary" marginTop="xs">
                {
                    {
                        event: 'Mention the occasion, the number of guests, and whether it’s for kids. Quantities scale with the guest count.',
                        recipeUrl: 'Works with recipe sites that publish their ingredients in the standard recipe format, which most do.',
                        recipeText: 'Copy the ingredient list from a recipe, a photo’s text or a cookbook.',
                    }[source]
                }
            </Text>

            {fetchRecipe.isError && (
                <MessageBox level="danger" title="Couldn't read that recipe" marginTop="md">
                    {fetchRecipe.error instanceof Error ? fetchRecipe.error.message : 'The recipe request failed.'}
                </MessageBox>
            )}

            {draft && (
                <div className="draft">
                    <Text as="p" size="md" weight="bold">
                        {draft.title} · {draft.items.length} items
                    </Text>
                    {draft.detail && (
                        <Text as="p" size="sm" variant="secondary">
                            {draft.detail}
                        </Text>
                    )}
                    <ul className="draft-items">
                        {draft.items.map((item) => (
                            <li key={item.name} className={draft.unmatched.includes(item.name) ? 'is-missing' : undefined}>
                                {item.quantity} × {item.name}
                            </li>
                        ))}
                    </ul>
                    {draft.unmatched.length > 0 && (
                        <Text as="p" size="sm" variant="secondary">
                            Not in the catalog, added as written: {draft.unmatched.join(', ')}.
                        </Text>
                    )}
                    <div className="draft-actions">
                        <Button label="Add to my list" isPrimary onClick={() => apply(false)} />
                        <Button label="Replace my list" onClick={() => apply(true)} />
                        <Button label="Discard" isNaked onClick={() => setDraft(undefined)} />
                    </div>
                </div>
            )}
        </section>
    );
}
