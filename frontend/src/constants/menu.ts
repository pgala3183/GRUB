import { MenuItem } from "../types";

export const fallbackMenu: MenuItem[] = [
  {
    id: "sandwich-club",
    name: "Club Sandwich",
    emoji: "🥪",
    iconTint: "#2a1f10",
    category: "sandwich",
    basePrice: 8.5,
    description: "Stacked classic with your choice of bread and fillings.",
    optionGroups: []
  },
  {
    id: "sandwich-reuben",
    name: "Reuben Melt",
    emoji: "🥙",
    iconTint: "#2c1810",
    category: "sandwich",
    basePrice: 11.5,
    description: "Corned beef vibe, kraut, Swiss, and retro rye spirit — diner pressed.",
    optionGroups: [
      {
        id: "melt",
        label: "Melt style",
        type: "single",
        required: true,
        options: [
          { id: "classic-melt", label: "Classic Melt", priceModifier: 0 },
          { id: "extra-kraut", label: "Extra Kraut", priceModifier: 0.5 }
        ]
      }
    ]
  },
  {
    id: "sandwich-blt",
    name: "BLT Retro Stack",
    emoji: "🥓",
    iconTint: "#3a2018",
    category: "sandwich",
    basePrice: 7.5,
    description: "Crisp bacon, lettuce, tomato, mayo — tall stack, short wait.",
    optionGroups: []
  },
  {
    id: "burger-smash",
    name: "Smash Burger",
    emoji: "🍔",
    iconTint: "#251510",
    category: "burger",
    basePrice: 9.5,
    description: "Crispy-edge smash burger with customizable stack.",
    optionGroups: []
  },
  {
    id: "burger-mushroom",
    name: "Mushroom Swiss Retro",
    emoji: "🍄",
    iconTint: "#241a12",
    category: "burger",
    basePrice: 10.5,
    description: "Sautéed mushrooms, Swiss, and a savory brown-butter note.",
    optionGroups: []
  },
  {
    id: "burger-jalapeno",
    name: "Jalapeño Smokehouse",
    emoji: "🌶️",
    iconTint: "#301810",
    category: "burger",
    basePrice: 11,
    description: "Smoky heat, pepper jack optional energy, char-kissed patty.",
    optionGroups: [
      {
        id: "heat",
        label: "Heat",
        type: "single",
        required: true,
        options: [
          { id: "mild-smoke", label: "Mild Smoke", priceModifier: 0 },
          { id: "extra-fire", label: "Extra Fire", priceModifier: 0.75 }
        ]
      }
    ]
  },
  {
    id: "salad-garden",
    name: "Garden Bowl",
    emoji: "🥗",
    iconTint: "#101f14",
    category: "salad",
    basePrice: 10,
    description: "Pick your base, protein and dressing.",
    optionGroups: [
      {
        id: "base",
        label: "Base",
        type: "single",
        required: true,
        options: [
          { id: "mixed-greens", label: "Mixed Greens", priceModifier: 0 },
          { id: "spinach", label: "Spinach", priceModifier: 0 }
        ]
      }
    ]
  },
  {
    id: "salad-caesar",
    name: "Caesar Sidekick",
    emoji: "🥬",
    iconTint: "#142018",
    category: "salad",
    basePrice: 8,
    description: "Romaine, parmesan dust, crouton crunch, classic Caesar.",
    optionGroups: [
      {
        id: "size",
        label: "Size",
        type: "single",
        required: true,
        options: [
          { id: "side", label: "Side", priceModifier: 0 },
          { id: "meal", label: "Meal", priceModifier: 3 }
        ]
      }
    ]
  },
  {
    id: "salad-cobb",
    name: "Cobb Diner Classic",
    emoji: "🍗",
    iconTint: "#15221a",
    category: "salad",
    basePrice: 12,
    description: "Rows of egg, blue, bacon, tomato — pick your protein lane.",
    optionGroups: [
      {
        id: "protein",
        label: "Protein",
        type: "single",
        required: true,
        options: [
          { id: "grilled-chicken", label: "Grilled Chicken", priceModifier: 0 },
          { id: "crispy-bacon", label: "Crispy Bacon", priceModifier: 0 },
          { id: "smoked-tofu", label: "Smoked Tofu", priceModifier: 0 }
        ]
      }
    ]
  },
  {
    id: "sides-fries",
    name: "Fries",
    emoji: "🍟",
    iconTint: "#1a1510",
    category: "sides",
    basePrice: 2.5,
    description: "Crispy fries with seasoning.",
    optionGroups: []
  },
  {
    id: "sides-rings",
    name: "Crispy Onion Rings",
    emoji: "🧅",
    iconTint: "#221a10",
    category: "sides",
    basePrice: 4,
    description: "Golden rings, malt-vinegar optional daydream.",
    optionGroups: []
  },
  {
    id: "sides-cauliflower",
    name: "Buffalo Cauli Bites",
    emoji: "🥦",
    iconTint: "#1e2818",
    category: "sides",
    basePrice: 6.5,
    description: "Wing-night energy, plant-forward crunch, cool ranch dip.",
    optionGroups: []
  },
  {
    id: "sides-mac",
    name: "Mac & Cheese Cup",
    emoji: "🧀",
    iconTint: "#2a2210",
    category: "sides",
    basePrice: 5,
    description: "Sharp cheddar béchamel, breadcrumb pixel top.",
    optionGroups: [
      {
        id: "mac-size",
        label: "Portion",
        type: "single",
        required: true,
        options: [
          { id: "cup", label: "Cup", priceModifier: 0 },
          { id: "bowl", label: "Bowl", priceModifier: 2.5 }
        ]
      }
    ]
  },
  {
    id: "drinks-soft",
    name: "Soft Drink",
    emoji: "🥤",
    iconTint: "#101520",
    category: "drinks",
    basePrice: 1.5,
    description: "Choose soda and size.",
    optionGroups: []
  },
  {
    id: "drinks-shake",
    name: "Hand-Spun Shake",
    emoji: "🍦",
    iconTint: "#2a1820",
    category: "drinks",
    basePrice: 4.5,
    description: "Thick, retro-parlor swirl — whipped optional.",
    optionGroups: [
      {
        id: "flavor",
        label: "Flavor",
        type: "single",
        required: true,
        options: [
          { id: "vanilla", label: "Vanilla", priceModifier: 0 },
          { id: "chocolate", label: "Chocolate", priceModifier: 0 },
          { id: "strawberry", label: "Strawberry", priceModifier: 0 }
        ]
      }
    ]
  },
  {
    id: "drinks-tea",
    name: "Retro Iced Tea",
    emoji: "🧊",
    iconTint: "#102018",
    category: "drinks",
    basePrice: 2,
    description: "Black tea, lemon wedge, porch-swing sweet.",
    optionGroups: []
  },
  {
    id: "drinks-coffee",
    name: "Bottomless Diner Coffee",
    emoji: "☕",
    iconTint: "#1a1410",
    category: "drinks",
    basePrice: 2.25,
    description: "Bold roast, endless refills while you stay.",
    optionGroups: []
  }
];
