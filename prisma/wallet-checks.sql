-- Paste at the bottom of the first migration.sql that creates these tables
-- (npx prisma migrate dev --create-only, add this, then migrate dev).
-- Prisma can't express CHECK constraints in the schema.

ALTER TABLE "wallet"
  ADD CONSTRAINT "wallet_balance_non_negative" CHECK ("balance" >= 0);

ALTER TABLE "wallet_transaction"
  ADD CONSTRAINT "wallet_transaction_amount_positive" CHECK ("amount" > 0);

ALTER TABLE "article"
  ADD CONSTRAINT "article_price_non_negative" CHECK ("price" >= 0);

ALTER TABLE "reading_progress"
  ADD CONSTRAINT "reading_progress_percent_range" CHECK ("percent" BETWEEN 0 AND 100);
