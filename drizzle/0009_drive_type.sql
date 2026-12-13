CREATE TYPE "public"."drive_type" AS ENUM('ssd', 'hdd');--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "drive_type" "drive_type";