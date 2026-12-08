import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Badge } from '@datadog/druids/pills/Badge';
import { Button } from '@datadog/druids/form/Button';
import { Checkbox } from '@datadog/druids/form/Checkbox';
import { InputText } from '@datadog/druids/form/InputText';
import { ToggleButtons } from '@datadog/druids/form/ToggleButtons';
import { ToggleSwitch } from '@datadog/druids/form/ToggleSwitch';
import { MessageBox } from '@datadog/druids/misc/MessageBox';
import { MinusIcon } from '@datadog/druids/icons/Minus';
import { PlusIcon } from '@datadog/druids/icons/Plus';
import { TrashIcon } from '@datadog/druids/icons/Trash';

import './App.css';
import { POPULAR_ITEMS, findProduct } from './connectors/catalog';
import { PREFERENCES, isPreference, preferenceLabel, type Preference } from './connectors/preferences';
import { STORE_CONNECTORS, STORE_IDS, getStore } from './connectors/stores';
import type { KrogerLocation, ListItemRequest, PriceListResult, StoreId } from './connectors/types';
import { KrogerStorePicker } from './KrogerStorePicker';
import { ListGenerator } from './ListGenerator';
import { SectionHeader } from './SectionHeader';
import { priceList } from './priceList.backend';

interface ListItem {
    id: string;
    name: string;
    quantity: number;
    isDone: boolean;
}

const STORAGE_KEY = 'grocery-list:v1';
const PREFERENCES_KEY = 'grocery-list:preferences';
const KROGER_STORE_KEY = 'grocery-list:kroger-store';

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

function loadKrogerStore(): KrogerLocation | undefined {
    try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(KROGER_STORE_KEY) ?? 'null');
        if (parsed && typeof parsed === 'object' && typeof (parsed as KrogerLocation).locationId === 'string') {
            return parsed as KrogerLocation;
        }
    } catch {
        // Ignore unreadable storage.
    }
    return undefined;
}

function saveKrogerStore(store: KrogerLocation | undefined) {
    try {
        window.localStorage.setItem(KROGER_STORE_KEY, JSON.stringify(store ?? null));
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

function StoreLogo({ storeId }: { storeId: StoreId }) {
    const store = getStore(storeId);
    const initials = store.name
        .split(/[\s+]+/)
        .filter(Boolean)
        .map((word) => word[0])
        .join('')
        .slice(0, 2);
    return (
        <span className="store-logo" style={{ backgroundColor: store.color }} aria-hidden>
            {initials}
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
    const [krogerStore, setKrogerStore] = useState<KrogerLocation | undefined>(loadKrogerStore);
    const [orderPlan, setOrderPlan] = useState<OrderPlan>('best');
    // Lines the user has added to the retailer's cart, keyed by store and product.
    const [addedLines, setAddedLines] = useState<Record<string, boolean>>({});

    useEffect(() => saveList(items), [items]);
    useEffect(() => savePreferences(preferences), [preferences]);
    useEffect(() => saveKrogerStore(krogerStore), [krogerStore]);

    // Items already in the cart don't need pricing.
    const toBuy = useMemo(
        () => items.filter((item) => !item.isDone).map(({ name, quantity }) => ({ name, quantity })),
        [items],
    );

    const pricing = useQuery({
        queryKey: ['priceList', toBuy, enabledStores, preferences, krogerStore?.locationId],
        queryFn: () => priceList(toBuy, enabledStores, preferences, krogerStore?.locationId),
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

    const toBuyCount = items.filter((item) => !item.isDone).length;
    const inCartCount = items.length - toBuyCount;
    // What the best store saves over the priciest store that carries the same items.
    const comparableTotals = bestTotal
        ? (result?.totals.filter((total) => total.itemsAvailable === bestTotal.itemsAvailable) ?? [])
        : [];
    const savings =
        bestTotal && comparableTotals.length > 1
            ? Math.max(...comparableTotals.map((total) => total.total)) - bestTotal.total
            : undefined;

    return (
        <main className="grocery-app">
            <header className="hero">
                <div className="hero-copy">
                    <span className="hero-eyebrow">Compare · Save · Order</span>
                    <h1>
                        <span className="hero-emoji" aria-hidden>
                            🛒
                        </span>
                        Grocery List
                    </h1>
                    <p>
                        Build a list once, compare it across Walmart+, Instacart, Kroger, Aldi and Amazon Fresh, then
                        order from the cheapest.
                    </p>
                </div>
                <div className="hero-stats">
                    <div className="stat">
                        <span className="stat-label">To buy</span>
                        <span className="stat-value">{toBuyCount}</span>
                        <span className="stat-detail">
                            {inCartCount > 0 ? `${inCartCount} already in cart` : `item${toBuyCount === 1 ? '' : 's'} on your list`}
                        </span>
                    </div>
                    <div className="stat">
                        <span className="stat-label">Best total</span>
                        <span className="stat-value">{bestTotal ? formatPrice(bestTotal.total) : '—'}</span>
                        <span className="stat-detail">
                            {bestTotal ? `at ${getStore(bestTotal.storeId).name}` : 'add items to compare'}
                        </span>
                    </div>
                    <div className="stat is-highlight">
                        <span className="stat-label">You save</span>
                        <span className="stat-value">{savings !== undefined ? formatPrice(savings) : '—'}</span>
                        <span className="stat-detail">vs. the priciest store</span>
                    </div>
                </div>
            </header>

            <section className="panel">
                <SectionHeader
                    step={1}
                    title="Choose your stores"
                    subtitle={`Comparing ${visibleStores.length} of ${STORE_CONNECTORS.length} retailers`}
                >
                    <Badge label={krogerStore && enabledStores.includes('kroger') ? 'Kroger live · others demo' : 'Demo prices'} size="sm" />
                </SectionHeader>
                <div className="connector-grid">
                    {STORE_CONNECTORS.map((store) => {
                        const isEnabled = enabledStores.includes(store.id);
                        return (
                            <div
                                key={store.id}
                                className={`connector-card${isEnabled ? ' is-enabled' : ' is-disabled'}`}
                                style={{ '--store-color': store.color } as CSSProperties}
                            >
                                <div className="connector-title">
                                    <StoreLogo storeId={store.id} />
                                    <span className="connector-name">{store.name}</span>
                                    <ToggleSwitch
                                        isChecked={isEnabled}
                                        ariaLabel={`Use ${store.name}`}
                                        onChange={() => toggleStore(store.id)}
                                    />
                                </div>
                                <p className="connector-tagline">{store.tagline}</p>
                                <div className="connector-footer">
                                    <span className={`status-pill${isEnabled ? ' is-on' : ''}`}>
                                        {isEnabled ? 'Comparing' : 'Off'}
                                    </span>
                                    <Button
                                        label="Sign in"
                                        size="xs"
                                        isNaked
                                        href={store.signInUrl}
                                        isExternal
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
                {enabledStores.includes('kroger') && (
                    <KrogerStorePicker store={krogerStore} onSelect={setKrogerStore} />
                )}
            </section>

            <div className="setup-grid">
                <section className="panel">
                    <SectionHeader step={2} title="Dietary preferences" subtitle="Optional: swap items that don’t fit" />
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
                    <p className="hint">
                        Items that don’t fit are swapped for a product that does, and Organic prices the organic
                        version. Dietary details are typical for each product type: check the label, especially for
                        allergies, kosher and halal.
                    </p>
                </section>

                <ListGenerator onAdd={addItems} />
            </div>

            <section className="panel">
                <SectionHeader step={4} title="My list" subtitle="Prices per store, cheapest highlighted in green" />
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
                    <span className="quick-add-label">Quick add</span>
                    {POPULAR_ITEMS.map((name) => (
                        <button key={name} type="button" className="chip" onClick={() => addItem(name)}>
                            + {name}
                        </button>
                    ))}
                </div>

                {items.length === 0 ? (
                    <div className="empty-state">
                        <span className="empty-emoji" aria-hidden>
                            🥕
                        </span>
                        <p className="empty-title">Your list is empty</p>
                        <p className="hint">Add something tasty above, or generate a list from an event or recipe.</p>
                    </div>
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
                                            {storeId === 'kroger' && result?.kroger && !result.kroger.error && (
                                                <span className="live-pill">Live</span>
                                            )}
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
                                                        title={offer?.description ?? offer?.brand}
                                                    >
                                                        {item.isDone ? (
                                                            ''
                                                        ) : offer?.available ? (
                                                            <span className="price">{formatPrice(offer.linePrice)}</span>
                                                        ) : offer ? (
                                                            <span className="out-of-stock">Out of stock</span>
                                                        ) : (
                                                            '—'
                                                        )}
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
                                                        className={`col-price${isBest ? ' is-best' : ''}`}
                                                    >
                                                        {isBest ? (
                                                            <span className="best-total">
                                                                <span className="best-tag">Best</span>
                                                                {formatPrice(total?.[key])}
                                                            </span>
                                                        ) : (
                                                            formatPrice(total?.[key])
                                                        )}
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
                {result?.kroger?.error && (
                    <MessageBox level="warning" title="Showing demo Kroger prices" marginTop="md">
                        The live Kroger lookup failed ({result.kroger.error}). Check that the Kroger connection’s
                        client ID and secret are right and that the Kroger app has the Product scope.
                    </MessageBox>
                )}
                {visibleStores.length === 0 && (
                    <MessageBox level="warning" title="No stores connected" marginTop="md">
                        Turn on at least one store connector to compare prices.
                    </MessageBox>
                )}
                {unmatched.length > 0 && (
                    <p className="hint">
                        No catalog match for {unmatched.map((priced) => `"${priced.request.name}"`).join(', ')}.
                    </p>
                )}
            </section>

            {result && result.splitCart.lines.length > 0 && visibleStores.length > 0 && (
                <section className="summary-grid">
                    <div className="panel summary-card is-best">
                        <span className="summary-label">🏆 Best single store</span>
                        {bestTotal ? (
                            <>
                                <div className="summary-store">
                                    <StoreLogo storeId={bestTotal.storeId} />
                                    <span>{getStore(bestTotal.storeId).name}</span>
                                </div>
                                <span className="summary-price">{formatPrice(bestTotal.total)}</span>
                                <span className="hint">including delivery and service fees</span>
                            </>
                        ) : (
                            <p className="hint">No connected store carries every item. Try the split cart.</p>
                        )}
                    </div>
                    <div className="panel summary-card">
                        <span className="summary-label">✂️ Split cart · cheapest per item</span>
                        <ul className="split-list">
                            {result.splitCart.lines.map((line) => (
                                <li key={line.itemName}>
                                    <span>{line.itemName}</span>
                                    <StoreName storeId={line.storeId} />
                                    <span className="split-price">{formatPrice(line.linePrice)}</span>
                                </li>
                            ))}
                        </ul>
                        <div className="split-total">
                            <span>Before fees</span>
                            <span className="split-price">{formatPrice(result.splitCart.subtotal)}</span>
                        </div>
                    </div>
                </section>
            )}

            {orders.length > 0 && (
                <section className="panel">
                    <SectionHeader
                        step={5}
                        title="Place your order"
                        subtitle="Add each item to the retailer's cart, then check out there"
                    >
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
                    </SectionHeader>
                    <div className="notice">
                        <span aria-hidden>🔒</span>
                        <span>
                            Sign in and check out on each retailer's site with your own account; this app never sees
                            your password or payment details and can't place the order for you. For each item, open it
                            at the store, add it to your cart, and tick it off here. The retailer's cart shows the real
                            price, which can differ from these estimates.
                        </span>
                    </div>
                    <div className="order-grid">
                        {orders.map((order) => {
                            const store = getStore(order.storeId);
                            const addedCount = order.lines.filter(
                                (line) => addedLines[`${order.storeId}:${line.productName}`],
                            ).length;
                            const progress = Math.round((addedCount / order.lines.length) * 100);
                            return (
                                <div
                                    key={order.storeId}
                                    className="order-card"
                                    style={{ '--store-color': store.color } as CSSProperties}
                                >
                                    <div className="connector-title">
                                        <StoreLogo storeId={order.storeId} />
                                        <span className="connector-name">{store.name}</span>
                                        <Button label="Sign in" size="xs" isSoft href={store.signInUrl} isExternal />
                                    </div>
                                    <div className="progress" aria-hidden>
                                        <div className="progress-bar" style={{ width: `${progress}%` }} />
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
                                        <span className="hint">
                                            {addedCount} of {order.lines.length} added · {formatPrice(order.subtotal)} est.
                                        </span>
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
                    <p className="hint">
                        Links open in a new tab. If nothing opens, your browser blocked the new tab from this embedded
                        app.
                    </p>
                </section>
            )}
        </main>
    );
}

export default App;
