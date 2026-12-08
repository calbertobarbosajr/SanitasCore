CREATE TYPE "public"."account_type" AS ENUM('PROFISSIONAL', 'CLINICA');--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "account_type" "account_type" DEFAULT 'PROFISSIONAL' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "specialty" varchar(255);