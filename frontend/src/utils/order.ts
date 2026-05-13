import { Order, OrderItem } from "../types";

const round = (v: number) => Number(v.toFixed(2));

export const recalculateOrder = (order: Order): Order => {
  const subtotal = round(order.items.reduce((sum, item) => sum + item.totalPrice, 0));
  const tax = round(subtotal * 0.085);
  return {
    ...order,
    subtotal,
    tax,
    total: round(subtotal + tax)
  };
};

export const recalculateOrderItem = (item: OrderItem): OrderItem => {
  const unitPrice = round(item.unitPrice);
  const totalPrice = round(unitPrice * item.quantity);
  return {
    ...item,
    unitPrice,
    totalPrice
  };
};
