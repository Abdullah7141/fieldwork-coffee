import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  alias: text("alias").notNull(),
  items: text("items").notNull(),
  total: integer("total").notNull(),
  step: integer("step").notNull().default(0),
  payment: text("payment").notNull().default("pickup"),
  created: integer("created").notNull(),
});
export const stock = sqliteTable("stock", {
  sku: integer("sku").primaryKey(),
  sold: integer("sold").notNull(),
});
