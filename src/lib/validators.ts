import { z } from "zod";
import { isValidDate, isValidMonth } from "./dates";

export const FLOW_TYPES = ["income", "expense"] as const;
export const FREQUENCIES = ["weekly", "biweekly", "monthly", "quarterly", "yearly"] as const;
export const RULE_STATUSES = ["active", "paused"] as const;
export const THEMES = ["light", "dark", "system"] as const;
export const SORTS = ["date_desc", "date_asc", "amount_desc", "amount_asc"] as const;
export const PAYMENT_METHODS = ["Cash", "Debit Card", "Credit Card", "Bank Transfer"] as const;
export const MAX_NUMBER = 1_000_000_000;

/** Form inputs arrive as strings; an empty one stays empty and fails as "required". */
const numeric = (schema: z.ZodNumber) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : v),
    schema,
  );

export const amountSchema = numeric(
  z
    .number("Enter an amount")
    .gt(0, "Amount must be greater than 0")
    .lte(MAX_NUMBER, "Amount is too large")
    .refine((v) => v >= 0.005, "Amount must be at least 0.01"),
);
export const dateSchema = z.string().refine(isValidDate, "Use a valid date (YYYY-MM-DD)");
export const monthSchema = z.string().refine(isValidMonth, "Use YYYY-MM");
export const symbolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9.\-^=]{1,15}$/, "Invalid ticker symbol");
export const sharesSchema = numeric(
  z.number("Enter a share count").gte(0, "Shares cannot be negative").lte(MAX_NUMBER),
).transform((v) => Math.round(v * 1e6) / 1e6);
export const priceSchema = numeric(z.number().gt(0, "Price must be greater than 0").lte(MAX_NUMBER));
export const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code");

const idSchema = numeric(z.number("Choose a category").int().positive());
const title = z.string().trim().min(1, "Required").max(200);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null));
// Query strings and form fields send "" for "not set".
const blankToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

const transactionFields = {
  type: z.enum(FLOW_TYPES),
  title,
  amount: amountSchema,
  date: dateSchema,
  categoryId: idSchema,
  paymentMethod: optionalText(50),
  notes: optionalText(2000),
  excludeFromSpending: z.boolean(),
};
export const transactionCreateSchema = z.object({
  ...transactionFields,
  excludeFromSpending: z.boolean().default(false),
});
export const transactionUpdateSchema = z.object(transactionFields).partial();

export const transactionFilterSchema = z.object({
  q: blankToUndefined(z.string().trim().max(200)),
  type: blankToUndefined(z.enum(FLOW_TYPES)),
  categoryId: blankToUndefined(z.coerce.number().int().positive()),
  paymentMethod: blankToUndefined(z.string().max(50)),
  from: blankToUndefined(dateSchema),
  to: blankToUndefined(dateSchema),
  sort: z.enum(SORTS).default("date_desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export type TransactionFilters = z.infer<typeof transactionFilterSchema>;

const categoryFields = {
  name: z.string().trim().min(1, "Required").max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color"),
  icon: z.string().regex(/^[a-z0-9-]{1,40}$/),
  isSubscription: z.boolean(),
};
export const categoryCreateSchema = z.object({
  ...categoryFields,
  type: z.enum(FLOW_TYPES),
  icon: categoryFields.icon.default("tag"),
  isSubscription: z.boolean().default(false),
});
export const categoryUpdateSchema = z
  .object({ ...categoryFields, isArchived: z.boolean(), sortOrder: z.number().int() })
  .partial();

const ruleFields = {
  type: z.enum(FLOW_TYPES),
  name: title,
  amount: amountSchema,
  categoryId: idSchema,
  frequency: z.enum(FREQUENCIES),
  nextDueDate: dateSchema,
  status: z.enum(RULE_STATUSES),
  notes: optionalText(2000),
};
export const recurringCreateSchema = z.object({
  ...ruleFields,
  status: z.enum(RULE_STATUSES).default("active"),
});
export const recurringUpdateSchema = z.object(ruleFields).partial();
export const recurringPostSchema = z.object({
  amount: amountSchema.optional(),
  date: dateSchema.optional(),
  notes: optionalText(2000),
  expectedDueDate: dateSchema.optional(),
});
export const recurringSkipSchema = z.object({ expectedDueDate: dateSchema.optional() });

const optionalPrice = z.preprocess((v) => (v === "" ? null : v), priceSchema.nullish());
const holdingFields = {
  shares: sharesSchema,
  avgCost: optionalPrice,
  // "" or null means: take the currency from the quote.
  currency: z.preprocess((v) => (v === "" ? null : v), currencySchema.nullish()),
  displayName: optionalText(120),
  manualPrice: optionalPrice,
  notes: optionalText(2000),
};
export const holdingCreateSchema = z.object({ symbol: symbolSchema, ...holdingFields });
export const holdingUpdateSchema = z.object(holdingFields).partial();

export const settingsUpdateSchema = z.object({
  baseCurrency: currencySchema.optional(),
  priceTtlHours: numeric(z.number().int().min(1).max(720)).optional(),
  theme: z.enum(THEMES).optional(),
  fxRates: z
    .array(
      z.object({
        pair: z.string().regex(/^[A-Z]{3}_[A-Z]{3}$/),
        // null removes the override so the provider rate is used again.
        rate: numeric(z.number().gt(0)).nullable(),
      }),
    )
    .max(100)
    .optional(),
});
