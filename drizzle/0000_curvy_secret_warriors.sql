CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`alias` text NOT NULL,
	`items` text NOT NULL,
	`total` integer NOT NULL,
	`step` integer DEFAULT 0 NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `stock` (
	`sku` integer PRIMARY KEY NOT NULL,
	`sold` integer NOT NULL
);
