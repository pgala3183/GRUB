export type MenuCategory = "sandwich" | "burger" | "salad" | "sides" | "drinks";

/** Collected before menu; used for greetings and order updates. */
export interface CustomerProfile {
  name: string;
  phone: string;
  email: string;
  guestCount: number;
}

export interface Option {
  id: string;
  label: string;
  priceModifier: number;
}

export interface OptionGroup {
  id: string;
  label: string;
  type: "single" | "multi";
  required: boolean;
  options: Option[];
}

export interface MenuItem {
  id: string;
  name: string;
  emoji: string;
  iconTint: string;
  category: MenuCategory;
  basePrice: number;
  description: string;
  optionGroups: OptionGroup[];
}

export interface SelectedOptionGroup {
  groupId: string;
  groupLabel: string;
  optionIds: string[];
  optionLabels: string[];
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  emoji: string;
  selectedOptions: SelectedOptionGroup[];
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  /** Free-text kitchen / customer note (e.g. from voice). */
  lineNote?: string;
}

export interface Order {
  id: string;
  tableNumber: number;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
}

/** Response from POST /api/order/submit */
export interface PlaceOrderResponse {
  receiptId: string;
  placedAt: string;
  emailSent: boolean;
  emailSkipped: boolean;
  emailError: string | null;
  order: Order;
}

/** One completed order in GET /api/order/history */
export interface OrderHistoryEntry {
  receiptId: string;
  placedAt: string;
  customer: CustomerProfile | null;
  order: Order;
}

export interface VoiceActionOptionSelection {
  groupId: string;
  optionId?: string;
  optionIds?: string[];
}

export interface VoiceAction {
  itemName?: string;
  menuItemId?: string;
  selectedOptions?: VoiceActionOptionSelection[];
  quantity?: number;
  targetItemId?: string;
}

export interface VoiceResult {
  intent: "ADD_ITEM" | "MODIFY_ITEM" | "REMOVE_ITEM" | "VIEW_ORDER" | "CONFIRM_ORDER" | "UNCLEAR";
  action: VoiceAction;
  reply: string;
}
