/** Voice manager catalogue ids ↔ app menu ids (backend `grub_catalogue.json` vs `menu.json` / fallbackMenu). */
export const CATALOG_TO_MENU_ID: Record<string, string> = {
  club_sandwich: "sandwich-club",
  reuben_melt: "sandwich-reuben",
  blt_stack: "sandwich-blt",
  smash_burger: "burger-smash",
  mushroom_swiss_burger: "burger-mushroom",
  jalapeno_smokehouse: "burger-jalapeno",
  garden_bowl: "salad-garden",
  caesar_sidekick: "salad-caesar",
  cobb_classic: "salad-cobb",
  fries: "sides-fries",
  onion_rings: "sides-rings",
  buffalo_cauli_bites: "sides-cauliflower",
  mac_cheese_cup: "sides-mac",
  soft_drink: "drinks-soft",
  hand_spun_shake: "drinks-shake",
  retro_iced_tea: "drinks-tea",
  diner_coffee: "drinks-coffee"
};

const MENU_TO_CATALOG: Record<string, string> = Object.fromEntries(
  Object.entries(CATALOG_TO_MENU_ID).map(([cat, menu]) => [menu, cat])
);

export function catalogToMenuId(catalogId: string): string | null {
  return CATALOG_TO_MENU_ID[catalogId] ?? null;
}

export function menuToCatalogId(menuId: string): string | null {
  return MENU_TO_CATALOG[menuId] ?? null;
}
