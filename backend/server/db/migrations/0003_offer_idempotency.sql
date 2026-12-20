ALTER TABLE "offers" ADD COLUMN "idempotency_key" text;--> statement-breakpoint
CREATE UNIQUE INDEX "offers_brand_idempotency_key_uidx" ON "offers" USING btree ("brand_id","idempotency_key");