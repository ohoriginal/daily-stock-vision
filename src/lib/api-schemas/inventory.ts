import { z } from "zod/v4";

export const MobileProduct = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  price: z.number(),
  stock: z.number(),
  ideal: z.number(),
  alertPct: z.number(),
});
export const MobileCustomer = z.object({ id: z.string(), name: z.string() });
export const MobileRestockItem = z.object({
  id: z.string(),
  productId: z.string(),
  name: z.string(),
  category: z.string(),
  qty: z.number(),
});
export const MobileSale = z.object({
  id: z.string(),
  date: z.iso.datetime({ offset: true }),
  total: z.number(),
  payment: z.string(),
  customerName: z.string().nullable(),
  items: z.array(z.object({ name: z.string(), qty: z.number() })),
});
export const Inventory = z.object({
  products: z.array(MobileProduct),
  customers: z.array(MobileCustomer),
  restock: z.array(MobileRestockItem),
  recentSales: z.array(MobileSale),
});
