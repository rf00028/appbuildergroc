import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@datadog/druids/pills/Badge';
import { Button } from '@datadog/druids/form/Button';
import { Checkbox } from '@datadog/druids/form/Checkbox';
import { InputText } from '@datadog/druids/form/InputText';
import { ToggleButtons } from '@datadog/druids/form/ToggleButtons';
import { ToggleSwitch } from '@datadog/druids/form/ToggleSwitch';
import { MessageBox } from '@datadog/druids/misc/MessageBox';
import { Spacing } from '@datadog/druids/layout/Spacing';
import { Text } from '@datadog/druids/typography/Text';
import { MinusIcon } from '@datadog/druids/icons/Minus';
import { PlusIcon } from '@datadog/druids/icons/Plus';
import { TrashIcon } from '@datadog/druids/icons/Trash';

import './App.css';
import { POPULAR_ITEMS, findProduct } from './connectors/catalog';
import { PREFERENCES, isPreference, preferenceLabel, type Preference } from './connectors/preferences';
import { STORE_CONNECTORS, STORE_IDS, getStore } from './connectors/stores';
import type { ListItemRequest, PriceListResult, StoreId } from './connectors/types';
import { ListGenerator } from './ListGenerator';
import { priceList } from './priceList.backend';

interface ListItem {
    id: string;
    name: string;
    quantity: number;
    isDone: boolean;
}

const STORAGE_KEY = 'grocery-list:v1';
const PREFERENCES_KEY = 'grocery-list:preferences';

const STARTER_LIST: ListItem[] = [
    { id: 'starter-1', name: 'Bananas', quantity: 2, isDone: false },
    { id: 'starter-2', name: 'Milk', quantity: 1, isDone: false },
    { id: 'starter-3', name: 'Eggs', quantity: 1, isDone: false },
    { id: 'starter-4', name: 'Avocados', quantity: 1, isDone: false },
    { id: 'starter-5', name: 'Pasta', quantity: 2, isDone: false },
    { id: 'starter-6', name: 'Oat milk', quantity: 1, isDone: false },
];

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function formatPrice(value: number | undefined): string {
    return value === undefined ? '—' : currency.format(value);
}

// Browser storage can be blocked in the sandboxed iframe, so fall back to the
// starter list and keep working in memory.
function loadList(): ListItem[] {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed: unknown = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                return parsed as ListItem[];
            }
        }
    } catch {
        // Ignore unreadable storage.
    }
    return STARTER_LIST;
}

function saveList(items: ListItem[]) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
        // Ignore blocked storage.
    }
}

function loadPreferences(): Preference[] {
    try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(PREFERENCES_KEY) ?? '[]');
        return Array.isArray(parsed) ? parsed.filter(isPreference) : [];
    } catch {
        return [];
    }
}

function savePreferences(preferences: Preference[]) {
    try {
        window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    } catch {
        // Ignore blocked storage.
    }
}

function newId(): string {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function StoreName({ storeId }: { storeId: StoreId }) {
    const store = getStore(storeId);
    return (
        <span className="store-name">
            <span className="store-dot" style={{ backgroundColor: store.color }} />
            {store.name}
        </span>
    );
}

type OrderPlan = 'best' | 'split';

interface OrderLine {
    productName: string;
    quantity: number;
    linePrice: number;
}

interface StoreOrder {
    storeId: StoreId;
    lines: OrderLine[];
    subtotal: number;
}

// Groups the list by the store each item is bought from: the best single store
// for every item, or each item's cheapest store.
function buildOrders(result: PriceListResult, plan: OrderPlan): StoreOrder[] {
    const orders = new Map<StoreId, StoreOrder>();
    for (const item of result.items) {
        const storeId = plan === 'best' ? result.bestStoreId : item.cheapestStoreId;
        const offer = item.offers.find((candidate) => candidate.storeId === storeId);
        if (!storeId || !item.productName || !offer?.available || offer.linePrice === undefined) {
            continue;
        }
        const order = orders.get(storeId) ?? { storeId, lines: [], subtotal: 0 };
        order.lines.push({ productName: item.productName, quantity: item.request.quantity, linePrice: offer.linePrice });
        order.subtotal = Math.round((order.subtotal + offer.linePrice) * 100) / 100;
        orders.set(storeId, order);
    }
    return STORE_IDS.flatMap((id) => orders.get(id) ?? []);
}

function App() {
    const [items, setItems] = useState<ListItem[]>(loadList);
    const [draft, setDraft] = useState('');
    const [enabledStores, setEnabledStores] = useState<StoreId[]>(STORE_IDS);
    const [preferences, setPreferences] = useState<Preference[]>(loadPreferences);
    const [orderPlan, setOrderPlan] = useState<OrderPlan>('best');
    // Lines the user has added to the retailer's cart, keyed by store and product.
    const [addedLines, setAddedLines] = useState<Record<string, boolean>>({});

    useEffect(() => saveList(items), [items]);
    useEffect(() => savePreferences(preferences), [preferences]);

    // Items already in the cart don't need pricing.
    const toBuy = useMemo(
        () => items.filter((item) => !item.isDone).map(({ name, quantity }) => ({ name, quantity })),
        [items],
    );

    const pricing = useQuery({
        queryKey: ['priceList', toBuy, enabledStores, preferences],
        queryFn: () => priceList(toBuy, enabledStores, preferences),
        placeholderData: keepPreviousData,
    });

    const addItem = (name: string) => {
        const trimmed = name.trim();
        if (!trimmed) {
            return;
        }
        setItems((current) => {
            const existing = current.find((item) => item.name.toLowerCase() === trimmed.toLowerCase());
            if (existing) {
                return current.map((item) =>
                    item.id === existing.id ? { ...item, quantity: item.quantity + 1, isDone: false } : item,
                );
            }
            return [...current, { id: newId(), name: trimmed, quantity: 1, isDone: false }];
        });
        setDraft('');
    };

    // Merges generated items into the list, adding quantities for items that
    // match the same product ("Eggs" and "Large Eggs"), or replaces the list.
    const addItems = (generated: ListItemRequest[], replace: boolean) =>
        setItems((current) => {
            const next = replace ? [] : [...current];
            const productKey = (name: string) => findProduct(name)?.name ?? name.toLowerCase();
            for (const { name, quantity } of generated) {
                const index = next.findIndex((item) => productKey(item.name) === productKey(name));
                const existing = next[index];
                if (existing) {
                    next[index] = { ...existing, quantity: Math.min(99, existing.quantity + quantity), isDone: false };
                } else {
                    next.push({ id: newId(), name, quantity, isDone: false });
                }
            }
            return next;
        });

    const updateItem = (id: string, change: Partial<ListItem>) =>
        setItems((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));

    const removeItem = (id: string) => setItems((current) => current.filter((item) => item.id !== id));

    const toggleStore = (storeId: StoreId) =>
        setEnabledStores((current) =>
            current.includes(storeId)
                ? current.filter((id) => id !== storeId)
                : STORE_IDS.filter((id) => id === storeId || current.includes(id)),
        );

    const result = pricing.data;
    const pricedByName = new Map(result?.items.map((priced) => [priced.request.name, priced]));
    const visibleStores = STORE_IDS.filter((id) => enabledStores.includes(id));
    const bestTotal = result?.totals.find((total) => total.storeId === result.bestStoreId);
    const unmatched = result?.items.filter((priced) => !priced.productName) ?? [];
    const activePlan: OrderPlan = result?.bestStoreId ? orderPlan : 'split';
    const orders = result && visibleStores.length > 0 ? buildOrders(result, activePlan) : [];
    const toggleAdded = (key: string) => setAddedLines((current) => ({ ...current, [key]: !current[key] }));

    return (
        <Spacing as="main" padding="lg" className="grocery-app">
            <Text as="h1" size="xl" weight="bold" marginBottom="xs">
                🛒 Grocery List
            </Text>
            <Text as="p" size="md" variant="secondary" marginBottom="lg">
                Build a list once, compare it across Walmart+, Instacart, Kroger, Aldi and Amazon Fresh, then order from the cheapest.
            </Text>

            <section className="panel">
                <div className="panel-header">
                    <Text as="h2" size="lg" weight="bold">
                        Store connectors
                    </Text>
                    <Badge label="Demo data" size="sm" />
                </div>
                <div className="connector-grid">
                    {STORE_CONNECTORS.map((store) => {
                        const isEnabled = enabledStores.includes(store.id);
                        return (
                            <div
                                key={store.id}
                                className={`connector-card${isEnabled ? '' : ' is-disabled'}`}
                                style={{ borderTopColor: store.color }}
                            >
                                <div className="connector-title">
                                    <Text as="span" size="md" weight="bold">
                                        {store.name}
                                    </Text>
                                    <ToggleSwitch
                                        isChecked={isEnabled}
                                        ariaLabel={`Use ${store.name}`}
                                        onChange={() => toggleStore(store.id)}
                                    />
                                </div>
                                <Text as="p" size="sm" variant="secondary">
                                    {store.tagline}
                                </Text>
                                <div className="connector-footer">
                                    <Text as="span" size="sm" variant={isEnabled ? 'success' : 'tertiary'}>
                                        {isEnabled ? '● Comparing' : '○ Off'}
                                    </Text>
                                    <Button
                                        label="Sign in"
                                        size="xs"
                                        isSoft
                                        href={store.signInUrl}
                                        isExternal
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            <section className="panel">
                <div className="panel-header">
                    <Text as="h2" size="lg" weight="bold">
                        Dietary preferences
                    </Text>
                </div>
                <div className="preferences">
                    <ToggleButtons<Preference, true, true>
                        size="sm"
                        isMultiSelect
                        canBeEmpty
                        value={preferences}
                        options={PREFERENCES.map(({ id, label }) => ({ value: id, label }))}
                        onChange={(value) => setPreferences(value ?? [])}
                    />
                </div>
                <Text as="p" size="sm" variant="secondary" marginTop="xs">
                    Items that don’t fit are swapped for a product that does, and Organic prices the organic
                    version. Dietary details are typical for each product type: check the label, especially for
                    allergies, kosher and halal.
                </Text>
            </section>

            <ListGenerator onAdd={addItems} />

            <section className="panel">
                <Text as="h2" size="lg" weight="bold" marginBottom="sm">
                    My list
                </Text>
                <div className="add-row">
                    <InputText
                        value={draft}
                        placeholder="Add an item, e.g. strawberries"
                        onChange={(event) => setDraft(event.target.value)}
                        onReturn={() => addItem(draft)}
                        isFullWidth
                    />
                    <Button label="Add" icon={PlusIcon} isPrimary onClick={() => addItem(draft)} />
                </div>
                <div className="quick-add">
                    <Text as="span" size="sm" variant="secondary">
                        Quick add:
                    </Text>
                    {POPULAR_ITEMS.map((name) => (
                        <Button key={name} label={name} size="xs" isSoft onClick={() => addItem(name)} />
                    ))}
                </div>

                {items.length === 0 ? (
                    <Text as="p" size="md" variant="secondary">
                        Your list is empty. Add something tasty above.
                    </Text>
                ) : (
                    <div className="table-wrap">
                        <table className="price-table">
                            <thead>
                                <tr>
                                    <th className="col-check" aria-label="In cart" />
                                    <th>Item</th>
                                    <th className="col-qty">Qty</th>
                                    {visibleStores.map((storeId) => (
                                        <th key={storeId} className="col-price">
                                            <StoreName storeId={storeId} />
                                        </th>
                                    ))}
                                    <th className="col-actions" aria-label="Actions" />
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => {
                                    const priced = item.isDone ? undefined : pricedByName.get(item.name);
                                    return (
                                        <tr key={item.id} className={item.isDone ? 'is-done' : undefined}>
                                            <td className="col-check">
                                                <Checkbox
                                                    isChecked={item.isDone}
                                                    ariaLabel={`Mark ${item.name} as in cart`}
                                                    onChange={() => updateItem(item.id, { isDone: !item.isDone })}
                                                />
                                            </td>
                                            <td>
                                                <div className="item-name">{item.name}</div>
                                                {priced?.productName && (
                                                    <div className="item-match">
                                                        {priced.productName} · {priced.size}
                                                    </div>
                                                )}
                                                {priced?.substitutedFrom && (
                                                    <div className="item-match is-swap">
                                                        Swapped from {priced.substitutedFrom}
                                                    </div>
                                                )}
                                                {priced?.unmetPreferences && (
                                                    <div className="item-match is-missing">
                                                        Not{' '}
                                                        {priced.unmetPreferences
                                                            .map((preference) => preferenceLabel(preference).toLowerCase())
                                                            .join(' or ')}
                                                        : no substitute in the catalog
                                                    </div>
                                                )}
                                                {priced?.noOrganicOption && (
                                                    <div className="item-match">No organic version</div>
                                                )}
                                                {priced && !priced.productName && (
                                                    <div className="item-match is-missing">Not in catalog</div>
                                                )}
                                            </td>
                                            <td className="col-qty">
                                                <div className="qty">
                                                    <Button
                                                        icon={MinusIcon}
                                                        ariaLabel={`Fewer ${item.name}`}
                                                        size="xs"
                                                        isNaked
                                                        isDisabled={item.quantity <= 1}
                                                        onClick={() =>
                                                            updateItem(item.id, { quantity: item.quantity - 1 })
                                                        }
                                                    />
                                                    <span>{item.quantity}</span>
                                                    <Button
                                                        icon={PlusIcon}
                                                        ariaLabel={`More ${item.name}`}
                                                        size="xs"
                                                        isNaked
                                                        isDisabled={item.quantity >= 99}
                                                        onClick={() =>
                                                            updateItem(item.id, { quantity: item.quantity + 1 })
                                                        }
                                                    />
                                                </div>
                                            </td>
                                            {visibleStores.map((storeId) => {
                                                const offer = priced?.offers.find(
                                                    (candidate) => candidate.storeId === storeId,
                                                );
                                                const isCheapest = priced?.cheapestStoreId === storeId;
                                                return (
                                                    <td
                                                        key={storeId}
                                                        className={`col-price${isCheapest ? ' is-cheapest' : ''}`}
                                                        title={offer?.brand}
                                                    >
                                                        {item.isDone
                                                            ? ''
                                                            : offer?.available
                                                              ? formatPrice(offer.linePrice)
                                                              : offer
                                                                ? 'Out of stock'
                                                                : '—'}
                                                    </td>
                                                );
                                            })}
                                            <td className="col-actions">
                                                <Button
                                                    icon={TrashIcon}
                                                    ariaLabel={`Remove ${item.name}`}
                                                    size="xs"
                                                    isNaked
                                                    onClick={() => removeItem(item.id)}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                            {result && visibleStores.length > 0 && (
                                <tfoot>
                                    {(['subtotal', 'deliveryFee', 'serviceFee', 'total'] as const).map((key) => (
                                        <tr key={key} className={`row-${key}`}>
                                            <td />
                                            <td colSpan={2}>
                                                {
                                                    {
                                                        subtotal: 'Subtotal',
                                                        deliveryFee: 'Delivery fee',
                                                        serviceFee: 'Service fee',
                                                        total: 'Total',
                                                    }[key]
                                                }
                                            </td>
                                            {visibleStores.map((storeId) => {
                                                const total = result.totals.find(
                                                    (candidate) => candidate.storeId === storeId,
                                                );
                                                const isBest = key === 'total' && result.bestStoreId === storeId;
                                                return (
                                                    <td
                                                        key={storeId}
                                                        className={`col-price${isBest ? ' is-cheapest' : ''}`}
                                                    >
                                                        {formatPrice(total?.[key])}
                                                    </td>
                                                );
                                            })}
                                            <td />
                                        </tr>
                                    ))}
                                </tfoot>
                            )}
                        </table>
                    </div>
                )}
                {pricing.isError && (
                    <MessageBox level="danger" title="Couldn't price your list" marginTop="md">
                        The pricing backend function failed. Backend functions run when the app is previewed or deployed in Datadog.
                    </MessageBox>
                )}
                {visibleStores.length === 0 && (
                    <MessageBox level="warning" title="No stores connected" marginTop="md">
                        Turn on at least one store connector to compare prices.
                    </MessageBox>
                )}
                {unmatched.length > 0 && (
                    <Text as="p" size="sm" variant="secondary" marginTop="sm">
                        No catalog match for {unmatched.map((priced) => `"${priced.request.name}"`).join(', ')}.
                    </Text>
                )}
            </section>

            {result && result.splitCart.lines.length > 0 && visibleStores.length > 0 && (
                <section className="summary-grid">
                    <div className="panel summary-card">
                        <Text as="h2" size="lg" weight="bold" marginBottom="sm">
                            Best single store
                        </Text>
                        {bestTotal ? (
                            <>
                                <Text as="p" size="xl" weight="bold">
                                    <StoreName storeId={bestTotal.storeId} />
                                </Text>
                                <Text as="p" size="md">
                                    {formatPrice(bestTotal.total)} including fees
                                </Text>
                            </>
                        ) : (
                            <Text as="p" size="md" variant="secondary">
                                No connected store carries every item. Try the split cart.
                            </Text>
                        )}
                    </div>
                    <div className="panel summary-card">
                        <Text as="h2" size="lg" weight="bold" marginBottom="sm">
                            Split cart (cheapest per item)
                        </Text>
                        <ul className="split-list">
                            {result.splitCart.lines.map((line) => (
                                <li key={line.itemName}>
                                    <span>{line.itemName}</span>
                                    <StoreName storeId={line.storeId} />
                                    <span className="split-price">{formatPrice(line.linePrice)}</span>
                                </li>
                            ))}
                        </ul>
                        <Text as="p" size="md" weight="bold" marginTop="sm">
                            {formatPrice(result.splitCart.subtotal)} before fees
                        </Text>
                    </div>
                </section>
            )}

            {orders.length > 0 && (
                <section className="panel">
                    <div className="panel-header order-header">
                        <Text as="h2" size="lg" weight="bold">
                            Place your order
                        </Text>
                        <ToggleButtons<OrderPlan>
                            size="sm"
                            value={activePlan}
                            onChange={setOrderPlan}
                            options={[
                                {
                                    value: 'best',
                                    label: 'Best single store',
                                    isDisabled: !result?.bestStoreId,
                                },
                                { value: 'split', label: 'Split cart' },
                            ]}
                        />
                    </div>
                    <Text as="p" size="sm" variant="secondary" marginBottom="md">
                        Sign in and check out on each retailer's site with your own account; this app never sees
                        your password or payment details. For each item, open it at the store, add it to your
                        cart, and tick it off here. The retailer's cart shows the real price, which can differ
                        from these estimates.
                    </Text>
                    <div className="order-grid">
                        {orders.map((order) => {
                            const store = getStore(order.storeId);
                            const addedCount = order.lines.filter(
                                (line) => addedLines[`${order.storeId}:${line.productName}`],
                            ).length;
                            return (
                                <div
                                    key={order.storeId}
                                    className="order-card"
                                    style={{ borderTopColor: store.color }}
                                >
                                    <div className="connector-title">
                                        <Text as="span" size="md" weight="bold">
                                            <StoreName storeId={order.storeId} />
                                        </Text>
                                        <Button label="Sign in" size="xs" isSoft href={store.signInUrl} isExternal />
                                    </div>
                                    <ul className="order-lines">
                                        {order.lines.map((line) => {
                                            const key = `${order.storeId}:${line.productName}`;
                                            return (
                                                <li key={key} className={addedLines[key] ? 'is-added' : undefined}>
                                                    <Checkbox
                                                        isChecked={Boolean(addedLines[key])}
                                                        ariaLabel={`${line.productName} added to ${store.name} cart`}
                                                        onChange={() => toggleAdded(key)}
                                                    />
                                                    <span className="order-item">
                                                        {line.quantity} × {line.productName}
                                                    </span>
                                                    <span className="split-price">{formatPrice(line.linePrice)}</span>
                                                    <Button
                                                        label="Find"
                                                        size="xs"
                                                        isNaked
                                                        href={store.searchUrl(line.productName)}
                                                        isExternal
                                                    />
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <div className="connector-footer">
                                        <Text as="span" size="sm" variant="secondary">
                                            {addedCount} of {order.lines.length} added · {formatPrice(order.subtotal)}{' '}
                                            est.
                                        </Text>
                                        <Button
                                            label={`Check out at ${store.name}`}
                                            size="sm"
                                            isPrimary={addedCount === order.lines.length}
                                            href={store.cartUrl}
                                            isExternal
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <Text as="p" size="sm" variant="tertiary" marginTop="sm">
                        Links open in a new tab. If nothing opens, your browser blocked the new tab from this
                        embedded app.
                    </Text>
                </section>
            )}
        </Spacing>
    );
}

export default App;
