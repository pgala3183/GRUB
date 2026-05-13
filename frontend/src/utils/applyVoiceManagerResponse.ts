import { Alert } from "react-native";
import type { MenuItem, Order, OrderItem } from "../types";
import type { VoiceCartAction, VoiceManagerEnvelope, VoiceSpecialRequest } from "../types/voiceManager";
import { catalogToMenuId, menuToCatalogId } from "../constants/voiceCatalogMap";

export interface VoiceManagerApplyContext {
  navigation: { navigate: (name: string, params?: Record<string, unknown>) => void };
  menuItems: MenuItem[];
  getOrder: () => Order;
  createOrderItemFromMenu: (params: {
    menuItem: MenuItem;
    quantity: number;
    selectedOptions: OrderItem["selectedOptions"];
    existingId?: string;
  }) => OrderItem;
  addItem: (item: OrderItem) => Promise<void>;
  updateItem: (itemId: string, updates: Partial<OrderItem>) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
}

function customizationToSelectedOptions(menuItem: MenuItem, c: VoiceCartAction["item"]["customization"]): OrderItem["selectedOptions"] {
  const variant = c?.variant?.trim();
  const modifiers = Array.isArray(c?.modifiers) ? c.modifiers : [];
  const notes = c?.notes?.trim();

  if (menuItem.id === "salad-garden") {
    const baseGroup = menuItem.optionGroups.find((g) => g.id === "base");
    const pool = [variant, ...modifiers, notes].filter(Boolean).map((s) => String(s).toLowerCase());
    for (const opt of baseGroup?.options ?? []) {
      const labelLow = opt.label.toLowerCase();
      if (pool.some((p) => p.includes(labelLow) || labelLow.includes(p) || p.replace(/\s+/g, "") === labelLow.replace(/\s+/g, ""))) {
        return [
          {
            groupId: "base",
            groupLabel: baseGroup!.label,
            optionIds: [opt.id],
            optionLabels: [opt.label]
          }
        ];
      }
    }
    if (baseGroup?.options.length) {
      const first = baseGroup.options[0];
      return [{ groupId: "base", groupLabel: baseGroup.label, optionIds: [first.id], optionLabels: [first.label] }];
    }
  }

  const bits = [variant, ...modifiers, notes].filter(Boolean) as string[];
  if (!bits.length) return [];
  return [{ groupId: "voice", groupLabel: "From voice", optionIds: [], optionLabels: bits }];
}

function findLinesByCatalogId(order: Order, catalogId: string): OrderItem[] {
  const menuId = catalogToMenuId(catalogId);
  if (!menuId) return [];
  return order.items.filter((i) => i.menuItemId === menuId);
}

function alertCriticalSpecialRequest(sr: VoiceSpecialRequest | null) {
  if (!sr) return;
  const title =
    sr.type === "allergy"
      ? "Allergy note"
      : sr.type === "call_waiter"
        ? "Staff request"
        : "Special request";
  if (sr.type === "allergy" || sr.type === "call_waiter" || sr.urgency === "high") {
    Alert.alert(title, sr.details);
  }
}

function specialRequestShouldAttachLineNote(sr: VoiceSpecialRequest): boolean {
  return (
    sr.type === "table_note" ||
    sr.type === "other" ||
    sr.type === "special_occasion" ||
    sr.type === "split_bill" ||
    sr.type === "allergy"
  );
}

/** Best-effort: match a prep note to one cart line using catalogue hint or wording. */
function pickOrderLineForNote(details: string, order: Order, menuItems: MenuItem[]): OrderItem | null {
  const d = details.toLowerCase();
  if (order.items.length === 0) return null;
  if (order.items.length === 1) return order.items[0];

  let best: OrderItem | null = null;
  let bestScore = 0;
  for (const item of order.items) {
    const menu = menuItems.find((m) => m.id === item.menuItemId);
    if (!menu) continue;
    let score = 0;
    const name = menu.name.toLowerCase();
    const id = menu.id.toLowerCase();
    if ((d.includes("iced tea") || d.includes("ice tea")) && (name.includes("tea") || id.includes("tea"))) score += 12;
    if (d.includes("tea") && name.includes("tea")) score += 6;
    if (d.includes("coffee") && name.includes("coffee")) score += 8;
    if (d.includes("burger") && menu.category === "burger") score += 5;
    if (d.includes("salad") && menu.category === "salad") score += 5;
    if (d.includes("sandwich") && menu.category === "sandwich") score += 5;
    if (d.includes("fries") && name.includes("fries")) score += 8;
    if (d.includes("shake") && name.includes("shake")) score += 8;
    if (d.includes("mac") && name.includes("mac")) score += 6;
    const tokens = name.split(/\s+/).filter((w) => w.length > 3);
    for (const w of tokens) {
      if (d.includes(w)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  if (best && bestScore >= 3) return best;

  const drinks = order.items.filter((i) => menuItems.find((m) => m.id === i.menuItemId)?.category === "drinks");
  if (drinks.length === 1 && /\b(sugar|sweet|ice|tea|coffee|drink|soda|lemon)\b/.test(d)) return drinks[0];

  return null;
}

async function applySpecialRequestLineNote(env: VoiceManagerEnvelope, ctx: VoiceManagerApplyContext): Promise<void> {
  if (!Number.isFinite(env.confidence) || env.confidence < 0.6) return;
  const sr = env.special_request;
  if (!sr || !specialRequestShouldAttachLineNote(sr)) return;
  const details = sr.details?.trim();
  if (!details) return;

  const order = ctx.getOrder();
  if (order.items.length === 0) return;

  const hint = env.metadata?.note_target_catalog_id?.trim();
  let target: OrderItem | null = null;
  if (hint) {
    const menuId = catalogToMenuId(hint);
    if (menuId) {
      const matches = order.items.filter((i) => i.menuItemId === menuId);
      if (matches.length) target = matches[matches.length - 1];
    }
  }
  if (!target) target = pickOrderLineForNote(details, order, ctx.menuItems);
  if (!target) return;

  const prev = target.lineNote?.trim();
  const nextNote = prev ? `${prev}; ${details}` : details;
  await ctx.updateItem(target.id, { lineNote: nextNote });
}

export function applyVoiceManagerUiHint(
  ui: VoiceManagerEnvelope["ui_hint"],
  navigation: VoiceManagerApplyContext["navigation"]
): void {
  if (!ui || ui.action === "none") return;
  switch (ui.action) {
    case "navigate_to_order":
    case "open_checkout":
      navigation.navigate("Root", { screen: "Order" });
      break;
    case "navigate_to_menu":
    case "scroll_to_category":
    case "highlight_item":
      navigation.navigate("Root", { screen: "Menu", params: ui.target ? { voiceHighlight: ui.target } : undefined });
      break;
    default:
      break;
  }
}

export type ApplyVoiceManagerOptions = {
  /** When true, skip navigation ui_hint (caller can run `applyVoiceManagerUiHint` after TTS). */
  skipUiHint?: boolean;
};

/**
 * Applies voice manager `cart_actions` to local order (and API via store methods).
 */
export async function applyVoiceManagerEnvelope(
  env: VoiceManagerEnvelope,
  ctx: VoiceManagerApplyContext,
  opts?: ApplyVoiceManagerOptions
): Promise<void> {
  alertCriticalSpecialRequest(env.special_request);

  const { menuItems, getOrder, createOrderItemFromMenu, addItem, updateItem, removeItem } = ctx;

  for (const row of env.cart_actions ?? []) {
    const { action, item } = row;
    const order = getOrder();

    if (action === "clear") {
      const ids = [...order.items.map((i) => i.id)];
      for (const id of ids) {
        await removeItem(id);
      }
      continue;
    }
    if (!item) continue;

    if (action === "add") {
      const menuId = catalogToMenuId(item.id);
      if (!menuId) continue;
      const menuItem = menuItems.find((m) => m.id === menuId);
      if (!menuItem) continue;
      const selectedOptions = customizationToSelectedOptions(menuItem, item.customization);
      const line = createOrderItemFromMenu({
        menuItem,
        quantity: item.quantity,
        selectedOptions
      });
      await addItem(line);
      continue;
    }

    if (action === "remove") {
      const matches = findLinesByCatalogId(getOrder(), item.id);
      const target = matches[0];
      if (target) await removeItem(target.id);
      continue;
    }

    if (action === "update_quantity") {
      const matches = findLinesByCatalogId(getOrder(), item.id);
      const target = matches[0];
      if (target && Number.isInteger(item.quantity) && item.quantity >= 1) {
        await updateItem(target.id, { quantity: item.quantity });
      }
    }
  }

  await applySpecialRequestLineNote(env, ctx);

  if (!opts?.skipUiHint) {
    applyVoiceManagerUiHint(env.ui_hint, ctx.navigation);
  }
}

export function orderToVoiceManagerCart(order: Order): Array<Record<string, unknown>> {
  return order.items.map((i) => ({
    line_id: i.id,
    id: menuToCatalogId(i.menuItemId) ?? i.menuItemId,
    name: i.name,
    quantity: i.quantity,
    unit_price: i.unitPrice,
    currency: "USD",
    ...(i.lineNote ? { line_note: i.lineNote } : {})
  }));
}
