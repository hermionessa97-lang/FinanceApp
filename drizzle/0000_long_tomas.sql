CREATE TABLE `categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`color` text NOT NULL,
	`icon` text DEFAULT 'tag' NOT NULL,
	`is_subscription` integer DEFAULT false NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_name_type_uq` ON `categories` (`name`,`type`);--> statement-breakpoint
CREATE TABLE `fx_rates` (
	`pair` text PRIMARY KEY NOT NULL,
	`rate` real NOT NULL,
	`is_manual` integer DEFAULT false NOT NULL,
	`fetched_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `holdings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`symbol` text NOT NULL,
	`display_name` text,
	`shares` real NOT NULL,
	`avg_cost_scaled` integer,
	`currency` text DEFAULT 'USD' NOT NULL,
	`currency_locked` integer DEFAULT false NOT NULL,
	`manual_price_scaled` integer,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `holdings_symbol_unique` ON `holdings` (`symbol`);--> statement-breakpoint
CREATE TABLE `portfolio_snapshots` (
	`date` text PRIMARY KEY NOT NULL,
	`total_value_cents` integer NOT NULL,
	`total_cost_cents` integer,
	`base_currency` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `price_cache` (
	`symbol` text PRIMARY KEY NOT NULL,
	`close_price_scaled` integer NOT NULL,
	`prev_close_scaled` integer,
	`currency` text NOT NULL,
	`price_date` text NOT NULL,
	`fetched_at` text NOT NULL,
	`provider` text NOT NULL,
	`last_error` text
);
--> statement-breakpoint
CREATE TABLE `recurring_rules` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`name` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`category_id` integer NOT NULL,
	`frequency` text NOT NULL,
	`anchor_day` integer NOT NULL,
	`next_due_date` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`last_posted_date` text,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "recurring_amount_positive" CHECK("recurring_rules"."amount_cents" > 0),
	CONSTRAINT "recurring_anchor_day" CHECK("recurring_rules"."anchor_day" between 1 and 31)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY DEFAULT 1 NOT NULL,
	`base_currency` text DEFAULT 'USD' NOT NULL,
	`price_ttl_hours` integer DEFAULT 12 NOT NULL,
	`theme` text DEFAULT 'system' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`date` text NOT NULL,
	`category_id` integer NOT NULL,
	`payment_method` text,
	`notes` text,
	`exclude_from_spending` integer DEFAULT false NOT NULL,
	`recurring_rule_id` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recurring_rule_id`) REFERENCES `recurring_rules`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "transactions_amount_positive" CHECK("transactions"."amount_cents" > 0)
);
--> statement-breakpoint
CREATE INDEX `transactions_date_idx` ON `transactions` (`date`);--> statement-breakpoint
CREATE INDEX `transactions_type_idx` ON `transactions` (`type`);--> statement-breakpoint
CREATE INDEX `transactions_category_idx` ON `transactions` (`category_id`);