// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddRestockItemInput {
  requestId: string;
  productId: string;
  qty: number;
}
export interface AddRestockItemOutput {
  ok: true | "__unknown__";
}
/** Adds units of a product to the restock list without changing stock. */
export function addRestockItem(input: AddRestockItemInput): Promise<AddRestockItemOutput> {
  return api.post<AddRestockItemOutput>(`/api/public/restock`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as AddRestockItemOutput);
}

export interface DeleteAccountOutput {
  ok: true | "__unknown__";
}
/** Permanently deletes the signed-in account and every record saved under it. */
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteAccountOutput);
}

export interface GetInventoryOutput {
  products: {
    id: string;
    name: string;
    category: string;
    price: number;
    stock: number;
    ideal: number;
    alertPct: number;
  }[];
  customers: {
    id: string;
    name: string;
  }[];
  restock: {
    id: string;
    productId: string;
    name: string;
    category: string;
    qty: number;
  }[];
  recentSales: {
    id: string;
    date: string;
    total: number;
    payment: string;
    customerName: string | null;
    items: {
      name: string;
      qty: number;
    }[];
  }[];
}
/** Products, customers, restock list and the last week's sales of the signed-in account. */
export function getInventory(): Promise<GetInventoryOutput> {
  return api.get<GetInventoryOutput>(`/api/public/inventory`);
}

export interface RegisterSaleInput {
  requestId: string;
  /**
   * @minItems 1
   * @maxItems 100
   */
  items: {
    productId: string;
    qty: number;
  }[];
  payment: "dinheiro" | "pix" | "credito" | "debito" | "outro";
  customerId: string | null;
}
export interface RegisterSaleOutput {
  saleId: string;
  total: number;
}
/** Registers a sale: lowers stock and adds the sold items to the restock list, in one step. */
export function registerSale(input: RegisterSaleInput): Promise<RegisterSaleOutput> {
  return api.post<RegisterSaleOutput>(`/api/public/sales`, input);
}

export interface RemoveRestockItemInput {
  id: string;
}
export interface RemoveRestockItemOutput {
  ok: true | "__unknown__";
}
/** Removes one line from the restock list. */
export function removeRestockItem(input: RemoveRestockItemInput): Promise<RemoveRestockItemOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveRestockItemOutput>(`/api/public/restock/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as RemoveRestockItemOutput);
}
