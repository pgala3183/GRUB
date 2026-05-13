import axios from "axios";
import { create } from "zustand";
import { api } from "../services/api";
import { CustomerProfile, MenuItem, Order, OrderItem, PlaceOrderResponse } from "../types";
import { recalculateOrder, recalculateOrderItem } from "../utils/order";
import { fallbackMenu } from "../constants/menu";
import { createOrderItemId } from "../utils/createOrderItemId";

interface AppStore {
  customerProfile: CustomerProfile | null;
  setCustomerProfile: (profile: CustomerProfile) => void;
  menuItems: MenuItem[];
  order: Order;
  setMenuItems: (items: MenuItem[]) => void;
  hydrateMenu: () => Promise<void>;
  setOrder: (order: Order) => void;
  hydrateOrder: () => Promise<void>;
  createOrderItemFromMenu: (params: {
    menuItem: MenuItem;
    quantity: number;
    selectedOptions: OrderItem["selectedOptions"];
    existingId?: string;
  }) => OrderItem;
  addItem: (item: OrderItem) => Promise<void>;
  updateItem: (itemId: string, updates: Partial<OrderItem>) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearOrder: () => void;
  placeOrder: () => Promise<
    | { ok: true; receiptId: string; placedAt: string; emailSent: boolean; emailSkipped: boolean; emailError: string | null }
    | { ok: false; error: string }
  >;
}

const emptyOrder: Order = {
  id: "local-order",
  tableNumber: 12,
  items: [],
  subtotal: 0,
  tax: 0,
  total: 0
};

export const useAppStore = create<AppStore>((set, get) => ({
  customerProfile: null,
  setCustomerProfile: (customerProfile) => set({ customerProfile }),
  menuItems: fallbackMenu,
  order: emptyOrder,
  setMenuItems: (menuItems) => set({ menuItems }),
  hydrateMenu: async () => {
    try {
      const res = await api.get<MenuItem[]>("/menu");
      set({ menuItems: res.data });
    } catch {
      set({ menuItems: fallbackMenu });
    }
  },
  setOrder: (order) => set({ order: recalculateOrder(order) }),
  hydrateOrder: async () => {
    try {
      const res = await api.get<Order>("/order");
      set({ order: recalculateOrder(res.data) });
    } catch {
      set({ order: recalculateOrder(get().order) });
    }
  },
  createOrderItemFromMenu: ({ menuItem, quantity, selectedOptions, existingId }) => {
    const selectedIds = selectedOptions.flatMap((group) => group.optionIds);
    const optionMap = new Map(
      menuItem.optionGroups.flatMap((group) => group.options.map((option) => [option.id, option.priceModifier] as const))
    );
    const modifiers = selectedIds.reduce((sum, id) => sum + (optionMap.get(id) ?? 0), 0);
    const unitPrice = Number((menuItem.basePrice + modifiers).toFixed(2));
    return {
      id: existingId ?? createOrderItemId(),
      menuItemId: menuItem.id,
      name: menuItem.name,
      emoji: menuItem.emoji,
      selectedOptions,
      quantity,
      unitPrice,
      totalPrice: Number((unitPrice * quantity).toFixed(2))
    };
  },
  addItem: async (item) => {
    const nextItem = recalculateOrderItem(item);
    const nextOrder = recalculateOrder({ ...get().order, items: [...get().order.items, nextItem] });
    set({ order: nextOrder });
    try {
      await api.post("/order", nextItem);
    } catch {
      /* local-first */
    }
  },
  updateItem: async (itemId, updates) => {
    const nextItems = get().order.items.map((item) =>
      item.id === itemId ? recalculateOrderItem({ ...item, ...updates }) : item
    );
    const nextOrder = recalculateOrder({ ...get().order, items: nextItems });
    set({ order: nextOrder });
    try {
      await api.patch(`/order/${itemId}`, updates);
    } catch {
      /* non-blocking */
    }
  },
  removeItem: async (itemId) => {
    const nextOrder = recalculateOrder({
      ...get().order,
      items: get().order.items.filter((item) => item.id !== itemId)
    });
    set({ order: nextOrder });
    try {
      await api.delete(`/order/${itemId}`);
    } catch {
      /* non-blocking */
    }
  },
  clearOrder: () => set({ order: emptyOrder }),
  placeOrder: async () => {
    const { order, customerProfile } = get();
    if (order.items.length === 0) {
      return { ok: false as const, error: "empty" };
    }
    try {
      const res = await api.post<PlaceOrderResponse>("/order/submit", {
        customer: customerProfile,
        order
      });
      set({ order: recalculateOrder(res.data.order) });
      return {
        ok: true as const,
        receiptId: res.data.receiptId,
        placedAt: res.data.placedAt,
        emailSent: res.data.emailSent,
        emailSkipped: res.data.emailSkipped,
        emailError: res.data.emailError ?? null
      };
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 400) {
        const msg = (e.response.data as { message?: string })?.message;
        return { ok: false as const, error: msg || "invalid_order" };
      }
      const msg = axios.isAxiosError(e) ? e.response?.data?.error || e.message : String(e);
      return { ok: false as const, error: String(msg) };
    }
  }
}));
