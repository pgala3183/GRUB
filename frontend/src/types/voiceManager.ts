export type VoiceManagerIntent =
  | "add_to_cart"
  | "remove_from_cart"
  | "update_quantity"
  | "clear_cart"
  | "view_cart"
  | "checkout"
  | "special_request"
  | "off_menu"
  | "menu_question"
  | "greeting"
  | "farewell"
  | "clarify";

export interface VoiceCustomization {
  variant: string | null;
  modifiers: string[];
  notes: string | null;
}

export interface VoiceCartLineItem {
  id: string;
  name: string;
  quantity: number;
  unit_price: number;
  currency: "USD";
  customization: VoiceCustomization;
}

export type CartActionKind = "add" | "remove" | "update_quantity" | "clear";

export interface VoiceCartAction {
  action: CartActionKind;
  item: VoiceCartLineItem;
}

export interface VoiceSpecialRequest {
  type: "allergy" | "table_note" | "split_bill" | "call_waiter" | "special_occasion" | "other";
  details: string;
  urgency: "low" | "normal" | "high";
}

export type UiHintAction =
  | "navigate_to_order"
  | "navigate_to_menu"
  | "scroll_to_category"
  | "highlight_item"
  | "open_checkout"
  | "none";

export interface VoiceUiHint {
  action: UiHintAction;
  target: string | null;
}

export interface VoiceManagerMetadata {
  raw_transcript: string;
  customer_name: string | null;
  table_number: string | null;
  session_id: string | null;
  /** Catalogue ids (snake_case) the model suggested during clarify / menu_question; optional, up to ~12. */
  menu_suggestions?: string[];
  /** When the customer asks a prep note about one item, optional catalogue id for that item (e.g. retro_iced_tea). */
  note_target_catalog_id?: string | null;
}

/** Response body from POST /api/voice/manager/process */
export interface VoiceManagerEnvelope {
  intent: VoiceManagerIntent;
  confidence: number;
  response_text: string;
  cart_actions: VoiceCartAction[];
  special_request: VoiceSpecialRequest | null;
  ui_hint: VoiceUiHint | null;
  metadata: VoiceManagerMetadata;
}
