import type { ListItemRequest } from './types';

interface TemplateItem {
    name: string;
    // One package per this many guests; 0 means one package regardless.
    guestsPerUnit: number;
}

interface EventTemplate {
    id: string;
    label: string;
    keywords: RegExp;
    // Only used when the event is for children.
    forKids?: boolean;
    items: TemplateItem[];
}

const fixed = (name: string): TemplateItem => ({ name, guestsPerUnit: 0 });
const per = (guestsPerUnit: number, name: string): TemplateItem => ({ name, guestsPerUnit });

const PARTY_SUPPLIES = [per(25, 'Paper Plates'), per(50, 'Paper Napkins'), per(25, 'Plastic Cups')];

// Checked in order; the first template whose keywords match wins.
const EVENT_TEMPLATES: EventTemplate[] = [
    {
        id: 'kidsBirthday',
        label: "Kids' birthday party",
        keywords: /birthday|b-?day|party/,
        forKids: true,
        items: [
            per(3, 'Frozen Pizza'),
            per(12, 'Vanilla Cake Mix'),
            per(12, 'Chocolate Frosting'),
            per(12, 'Large Eggs'),
            fixed('Vegetable Oil'),
            fixed('Rainbow Sprinkles'),
            fixed('Birthday Candles'),
            per(8, 'Vanilla Ice Cream'),
            per(4, 'Juice Boxes'),
            per(10, 'Fruit Snacks'),
            per(8, 'Red Grapes'),
            per(10, 'Carrots'),
            per(10, 'Hummus'),
            per(8, 'Potato Chips'),
            per(12, 'Microwave Popcorn'),
            fixed('Party Balloons'),
            ...PARTY_SUPPLIES,
        ],
    },
    {
        id: 'birthday',
        label: 'Birthday party',
        keywords: /birthday|b-?day/,
        items: [
            per(12, 'Vanilla Cake Mix'),
            per(12, 'Chocolate Frosting'),
            per(12, 'Large Eggs'),
            fixed('Vegetable Oil'),
            fixed('Birthday Candles'),
            per(4, 'Frozen Pizza'),
            per(6, 'Tortilla Chips'),
            per(8, 'Salsa'),
            per(8, 'Hummus'),
            per(10, 'Carrots'),
            per(8, 'Vanilla Ice Cream'),
            per(6, 'Sparkling Water'),
            per(8, 'Cola'),
            fixed('Party Balloons'),
            ...PARTY_SUPPLIES,
        ],
    },
    {
        id: 'bbq',
        label: 'BBQ / cookout',
        keywords: /bbq|barbe?cue|cook ?out|grill|4th of july|fourth of july|memorial day|labor day/,
        items: [
            per(3, 'Ground Beef 80/20'),
            per(6, 'Beef Hot Dogs'),
            per(4, 'Hamburger Buns'),
            per(8, 'Cheddar Cheese'),
            per(10, 'Romaine Hearts'),
            per(8, 'Roma Tomatoes'),
            fixed('Yellow Onions'),
            fixed('Ketchup'),
            fixed('Yellow Mustard'),
            per(3, 'Corn on the Cob'),
            per(6, 'Potato Chips'),
            per(4, 'Lemonade'),
            per(8, 'Cola'),
            per(8, 'Vanilla Ice Cream'),
            ...PARTY_SUPPLIES,
        ],
    },
    {
        id: 'tacoNight',
        label: 'Taco night',
        keywords: /taco|mexican|fiesta|cinco de mayo|burrito/,
        items: [
            per(3, 'Ground Beef 80/20'),
            per(10, 'Corn Tortillas'),
            per(4, 'Flour Tortillas'),
            per(6, 'Cheddar Cheese'),
            per(8, 'Romaine Hearts'),
            per(6, 'Roma Tomatoes'),
            per(4, 'Avocados'),
            fixed('Limes'),
            fixed('Cilantro'),
            per(8, 'Sour Cream'),
            per(6, 'Salsa'),
            per(5, 'Tortilla Chips'),
            per(4, 'Black Beans'),
            per(8, 'Jasmine Rice'),
            fixed('Chili Powder'),
            fixed('Ground Cumin'),
        ],
    },
    {
        id: 'gameDay',
        label: 'Game day / watch party',
        keywords: /game|super ?bowl|football|watch party|tailgate|playoff/,
        items: [
            per(3, 'Frozen Pizza'),
            per(4, 'Chicken Breast'),
            per(5, 'Tortilla Chips'),
            per(6, 'Salsa'),
            per(6, 'Potato Chips'),
            per(8, 'Pretzels'),
            per(8, 'Hummus'),
            per(10, 'Carrots'),
            per(10, 'Celery'),
            per(6, 'Cola'),
            per(8, 'Sparkling Water'),
            ...PARTY_SUPPLIES,
        ],
    },
    {
        id: 'brunch',
        label: 'Brunch',
        keywords: /brunch|breakfast|mother'?s day|father'?s day/,
        items: [
            per(4, 'Large Eggs'),
            per(4, 'Thick-Cut Bacon'),
            fixed('All-Purpose Flour'),
            fixed('Baking Powder'),
            per(8, 'Whole Milk'),
            fixed('Salted Butter'),
            fixed('Maple Syrup'),
            per(6, 'Whole Wheat Bread'),
            per(4, 'Strawberries'),
            per(6, 'Bananas'),
            per(6, 'Greek Yogurt'),
            per(4, 'Orange Juice'),
            per(12, 'Ground Coffee'),
            per(25, 'Paper Napkins'),
        ],
    },
    {
        id: 'holidayDinner',
        label: 'Holiday dinner',
        keywords: /thanksgiving|christmas|holiday|easter|passover|hanukkah|eid|friendsgiving|dinner party|dinner/,
        items: [
            per(10, 'Whole Turkey'),
            per(6, 'Russet Potatoes'),
            per(8, 'Salted Butter'),
            per(8, 'Heavy Cream'),
            per(4, 'Broccoli Crowns'),
            per(6, 'Carrots'),
            fixed('Celery'),
            fixed('Yellow Onions'),
            fixed('Garlic'),
            per(6, 'Chicken Broth'),
            per(6, 'Whole Wheat Bread'),
            per(6, 'Romaine Hearts'),
            fixed('All-Purpose Flour'),
            fixed('Brown Sugar'),
            per(8, 'Vanilla Ice Cream'),
            per(6, 'Sparkling Water'),
        ],
    },
    {
        id: 'picnic',
        label: 'Picnic / potluck',
        keywords: /picnic|beach|park|potluck|lunch|road trip/,
        items: [
            per(4, 'Whole Wheat Bread'),
            per(6, 'Cheddar Cheese'),
            per(8, 'Peanut Butter'),
            per(4, 'Strawberries'),
            per(4, 'Red Grapes'),
            per(6, 'Gala Apples'),
            per(5, 'Potato Chips'),
            per(6, 'Hummus'),
            per(6, 'Carrots'),
            per(4, 'Lemonade'),
            per(6, 'Sparkling Water'),
            ...PARTY_SUPPLIES,
        ],
    },
];

// Used when the description matches no template.
const GET_TOGETHER: EventTemplate = {
    id: 'getTogether',
    label: 'Get-together',
    keywords: /$^/,
    items: [
        per(4, 'Frozen Pizza'),
        per(5, 'Tortilla Chips'),
        per(6, 'Salsa'),
        per(6, 'Hummus'),
        per(8, 'Carrots'),
        per(6, 'Red Grapes'),
        per(8, 'Vanilla Ice Cream'),
        per(6, 'Sparkling Water'),
        per(8, 'Cola'),
        ...PARTY_SUPPLIES,
    ],
};

const MAX_GUESTS = 200;

export interface EventPlan {
    label: string;
    guests: number;
    isForKids: boolean;
    // False when the description matched no template and a generic one was used.
    isMatched: boolean;
    items: ListItemRequest[];
}

function readAge(text: string): number | undefined {
    const match = /(\d{1,2})\s*(?:-|\s)?\s*(?:years?|yrs?|yo)\b|(\d{1,2})(?:st|nd|rd|th)\s+(?:birthday|bday)/.exec(text);
    const age = Number(match?.[1] ?? match?.[2]);
    return Number.isFinite(age) && age > 0 ? age : undefined;
}

function readGuests(text: string): number | undefined {
    const match =
        /(\d{1,3})\s*(?:people|persons?|guests?|kids|children|adults|friends|girls|boys|ppl|attendees|family members)\b/.exec(
            text,
        ) ?? /\bfor\s+(\d{1,3})\b(?!\s*(?:years?|yrs?|yo|st|nd|rd|th))/.exec(text);
    const guests = Number(match?.[1]);
    return Number.isFinite(guests) && guests > 0 ? Math.min(MAX_GUESTS, guests) : undefined;
}

// Builds a shopping list from a description like "10 year old girl's
// birthday for 12 kids" by picking an event template and scaling it.
export function planEvent(description: string, guestOverride?: number): EventPlan {
    const text = description.toLowerCase();
    const age = readAge(text);
    const isForKids =
        /\b(kids?|child|children|girls?|boys?|toddlers?|preschool|class)\b|\b(daughter|son)'?s?\b/.test(text) ||
        (age !== undefined && age < 13);
    const template =
        EVENT_TEMPLATES.find((candidate) => candidate.keywords.test(text) && (!candidate.forKids || isForKids)) ??
        GET_TOGETHER;
    const guests = guestOverride ?? readGuests(text) ?? (isForKids ? 10 : 8);
    return {
        label: template.label,
        guests,
        isForKids,
        isMatched: template !== GET_TOGETHER,
        items: template.items.map((item) => ({
            name: item.name,
            quantity: item.guestsPerUnit === 0 ? 1 : Math.max(1, Math.ceil(guests / item.guestsPerUnit)),
        })),
    };
}
