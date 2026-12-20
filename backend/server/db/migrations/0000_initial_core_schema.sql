CREATE TABLE "brand_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"brand_name" text NOT NULL,
	"contact_email" text,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "brand_profiles_verification_status_check" CHECK ("brand_profiles"."verification_status" in ('unverified', 'pending', 'verified', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "creator_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"bio" text,
	"primary_platform" text,
	"max_revisions_default" integer,
	"usage_rights_policy" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"display_name" text NOT NULL,
	"role" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_role_check" CHECK ("profiles"."role" in ('creator', 'brand', 'admin')),
	CONSTRAINT "profiles_status_check" CHECK ("profiles"."status" in ('active', 'disabled'))
);
--> statement-breakpoint
CREATE TABLE "offer_analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"creator_id" uuid NOT NULL,
	"extracted_data" jsonb NOT NULL,
	"risk_flags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"recommended_plan" text,
	"draft_reply" text,
	"model_provider" text NOT NULL,
	"model_name" text NOT NULL,
	"prompt_version" text NOT NULL,
	"schema_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offer_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"label" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"expires_at" timestamp with time zone,
	"disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_id" uuid NOT NULL,
	"brand_id" uuid,
	"offer_link_id" uuid,
	"source" text NOT NULL,
	"source_platform" text,
	"raw_text" text,
	"brand_name" text,
	"budget_amount" integer,
	"budget_currency" text DEFAULT 'IDR' NOT NULL,
	"status" text DEFAULT 'submitted' NOT NULL,
	"risk_level" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "offers_source_check" CHECK ("offers"."source" in ('paste', 'form')),
	CONSTRAINT "offers_status_check" CHECK ("offers"."status" in ('submitted', 'under_review', 'replied', 'negotiating', 'accepted', 'rejected', 'cancelled', 'deal_active', 'completed')),
	CONSTRAINT "offers_risk_level_check" CHECK ("offers"."risk_level" is null or "offers"."risk_level" in ('low', 'medium', 'high')),
	CONSTRAINT "offers_budget_amount_check" CHECK ("offers"."budget_amount" is null or "offers"."budget_amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "rate_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_id" uuid NOT NULL,
	"content_type" text NOT NULL,
	"base_rate" integer NOT NULL,
	"minimum_price" integer,
	"currency" text DEFAULT 'IDR' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rate_cards_base_rate_check" CHECK ("rate_cards"."base_rate" >= 0),
	CONSTRAINT "rate_cards_minimum_price_check" CHECK ("rate_cards"."minimum_price" is null or "rate_cards"."minimum_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "deals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"creator_id" uuid NOT NULL,
	"brand_id" uuid,
	"final_price" integer NOT NULL,
	"currency" text DEFAULT 'IDR' NOT NULL,
	"usage_rights" text,
	"revisions" integer DEFAULT 0 NOT NULL,
	"publish_date" timestamp with time zone,
	"deadline" timestamp with time zone,
	"status" text DEFAULT 'accepted' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deals_final_price_check" CHECK ("deals"."final_price" >= 0),
	CONSTRAINT "deals_revisions_check" CHECK ("deals"."revisions" >= 0),
	CONSTRAINT "deals_status_check" CHECK ("deals"."status" in ('negotiating', 'accepted', 'deal_active', 'completed', 'rejected', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_id" uuid NOT NULL,
	"deal_id" uuid,
	"title" text NOT NULL,
	"event_type" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_type_check" CHECK ("events"."event_type" in ('publish', 'deadline', 'reminder'))
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"sender_id" uuid,
	"sender_role" text NOT NULL,
	"body" text NOT NULL,
	"visibility" text DEFAULT 'internal_draft' NOT NULL,
	"approved_approval_id" uuid,
	"brand_response_decision" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "messages_sender_role_check" CHECK ("messages"."sender_role" in ('creator', 'brand')),
	CONSTRAINT "messages_visibility_check" CHECK ("messages"."visibility" in ('internal_draft', 'brand_visible')),
	CONSTRAINT "messages_brand_response_decision_check" CHECK ("messages"."brand_response_decision" is null or "messages"."brand_response_decision" in ('agree', 'negotiate', 'reject'))
);
--> statement-breakpoint
CREATE TABLE "approval_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"approval_id" uuid NOT NULL,
	"actor_id" uuid,
	"event_type" text NOT NULL,
	"payload_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "approval_events_type_check" CHECK ("approval_events"."event_type" in ('created', 'edited', 'approved', 'rejected', 'expired', 'execution_started', 'execution_succeeded', 'execution_failed'))
);
--> statement-breakpoint
CREATE TABLE "approvals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"creator_id" uuid NOT NULL,
	"requested_by" text DEFAULT 'agent' NOT NULL,
	"tool_name" text NOT NULL,
	"tool_tier" integer NOT NULL,
	"payload_snapshot" jsonb NOT NULL,
	"payload_hash" text NOT NULL,
	"status" text DEFAULT 'awaiting_approval' NOT NULL,
	"idempotency_key" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"approved_at" timestamp with time zone,
	"executed_at" timestamp with time zone,
	"execution_ref" text,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "approvals_tool_tier_check" CHECK ("approvals"."tool_tier" in (1, 2)),
	CONSTRAINT "approvals_status_check" CHECK ("approvals"."status" in ('awaiting_approval', 'approved', 'rejected', 'expired', 'executing', 'succeeded', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "agent_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"creator_id" uuid NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"risk_level" text,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"tool_call_count" integer DEFAULT 0 NOT NULL,
	"error_code" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "agent_runs_status_check" CHECK ("agent_runs"."status" in ('running', 'succeeded', 'failed')),
	CONSTRAINT "agent_runs_risk_level_check" CHECK ("agent_runs"."risk_level" is null or "agent_runs"."risk_level" in ('low', 'medium', 'high')),
	CONSTRAINT "agent_runs_tool_call_count_check" CHECK ("agent_runs"."tool_call_count" >= 0 and "agent_runs"."tool_call_count" <= 6)
);
--> statement-breakpoint
CREATE TABLE "agent_tool_calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"offer_id" uuid NOT NULL,
	"creator_id" uuid NOT NULL,
	"approval_id" uuid,
	"tool_name" text NOT NULL,
	"tool_tier" integer NOT NULL,
	"status" text NOT NULL,
	"risk_level" text,
	"safe_input_summary" text,
	"safe_result_summary" text,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_tool_calls_tier_check" CHECK ("agent_tool_calls"."tool_tier" in (0, 1, 2)),
	CONSTRAINT "agent_tool_calls_status_check" CHECK ("agent_tool_calls"."status" in ('requested', 'awaiting_approval', 'succeeded', 'failed', 'denied')),
	CONSTRAINT "agent_tool_calls_risk_level_check" CHECK ("agent_tool_calls"."risk_level" is null or "agent_tool_calls"."risk_level" in ('low', 'medium', 'high'))
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"actor_role" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"outcome" text NOT NULL,
	"request_id" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_logs_actor_role_check" CHECK ("audit_logs"."actor_role" in ('creator', 'brand', 'admin', 'system')),
	CONSTRAINT "audit_logs_outcome_check" CHECK ("audit_logs"."outcome" in ('success', 'denied', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"entity_id" uuid,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scheduled_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_id" uuid,
	"job_type" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"run_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"idempotency_key" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 3 NOT NULL,
	"locked_at" timestamp with time zone,
	"last_error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scheduled_jobs_status_check" CHECK ("scheduled_jobs"."status" in ('pending', 'claimed', 'succeeded', 'failed', 'cancelled')),
	CONSTRAINT "scheduled_jobs_attempts_check" CHECK ("scheduled_jobs"."attempts" >= 0),
	CONSTRAINT "scheduled_jobs_max_attempts_check" CHECK ("scheduled_jobs"."max_attempts" >= 1)
);
--> statement-breakpoint
ALTER TABLE "brand_profiles" ADD CONSTRAINT "brand_profiles_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offer_analyses" ADD CONSTRAINT "offer_analyses_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offer_analyses" ADD CONSTRAINT "offer_analyses_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offer_links" ADD CONSTRAINT "offer_links_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_brand_id_brand_profiles_user_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brand_profiles"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_offer_link_id_offer_links_id_fk" FOREIGN KEY ("offer_link_id") REFERENCES "public"."offer_links"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rate_cards" ADD CONSTRAINT "rate_cards_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_brand_id_brand_profiles_user_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brand_profiles"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_deal_id_deals_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_profiles_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_events" ADD CONSTRAINT "approval_events_approval_id_approvals_id_fk" FOREIGN KEY ("approval_id") REFERENCES "public"."approvals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_events" ADD CONSTRAINT "approval_events_actor_id_profiles_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_runs" ADD CONSTRAINT "agent_runs_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_runs" ADD CONSTRAINT "agent_runs_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_tool_calls" ADD CONSTRAINT "agent_tool_calls_run_id_agent_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."agent_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_tool_calls" ADD CONSTRAINT "agent_tool_calls_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_tool_calls" ADD CONSTRAINT "agent_tool_calls_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_tool_calls" ADD CONSTRAINT "agent_tool_calls_approval_id_approvals_id_fk" FOREIGN KEY ("approval_id") REFERENCES "public"."approvals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_profiles_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_jobs" ADD CONSTRAINT "scheduled_jobs_creator_id_creator_profiles_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profiles_role_status_idx" ON "profiles" USING btree ("role","status");--> statement-breakpoint
CREATE INDEX "offer_analyses_offer_created_idx" ON "offer_analyses" USING btree ("offer_id","created_at");--> statement-breakpoint
CREATE INDEX "offer_analyses_creator_created_idx" ON "offer_analyses" USING btree ("creator_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "offer_links_token_hash_uidx" ON "offer_links" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "offer_links_creator_active_idx" ON "offer_links" USING btree ("creator_id","is_active");--> statement-breakpoint
CREATE INDEX "offers_creator_created_idx" ON "offers" USING btree ("creator_id","created_at");--> statement-breakpoint
CREATE INDEX "offers_brand_created_idx" ON "offers" USING btree ("brand_id","created_at");--> statement-breakpoint
CREATE INDEX "offers_status_created_idx" ON "offers" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "rate_cards_creator_content_type_uidx" ON "rate_cards" USING btree ("creator_id","content_type");--> statement-breakpoint
CREATE UNIQUE INDEX "deals_offer_id_uidx" ON "deals" USING btree ("offer_id");--> statement-breakpoint
CREATE INDEX "deals_creator_status_idx" ON "deals" USING btree ("creator_id","status");--> statement-breakpoint
CREATE INDEX "deals_brand_status_idx" ON "deals" USING btree ("brand_id","status");--> statement-breakpoint
CREATE INDEX "events_creator_starts_idx" ON "events" USING btree ("creator_id","starts_at");--> statement-breakpoint
CREATE INDEX "events_deal_idx" ON "events" USING btree ("deal_id");--> statement-breakpoint
CREATE INDEX "messages_offer_created_idx" ON "messages" USING btree ("offer_id","created_at");--> statement-breakpoint
CREATE INDEX "messages_offer_visibility_idx" ON "messages" USING btree ("offer_id","visibility");--> statement-breakpoint
CREATE INDEX "approval_events_approval_created_idx" ON "approval_events" USING btree ("approval_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "approvals_idempotency_key_uidx" ON "approvals" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "approvals_status_expires_idx" ON "approvals" USING btree ("status","expires_at");--> statement-breakpoint
CREATE INDEX "approvals_creator_status_idx" ON "approvals" USING btree ("creator_id","status");--> statement-breakpoint
CREATE INDEX "approvals_offer_idx" ON "approvals" USING btree ("offer_id");--> statement-breakpoint
CREATE INDEX "agent_runs_creator_started_idx" ON "agent_runs" USING btree ("creator_id","started_at");--> statement-breakpoint
CREATE INDEX "agent_runs_offer_idx" ON "agent_runs" USING btree ("offer_id");--> statement-breakpoint
CREATE INDEX "agent_tool_calls_created_status_risk_idx" ON "agent_tool_calls" USING btree ("created_at","status","risk_level");--> statement-breakpoint
CREATE INDEX "agent_tool_calls_creator_created_idx" ON "agent_tool_calls" USING btree ("creator_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_created_idx" ON "audit_logs" USING btree ("actor_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_user_created_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "scheduled_jobs_idempotency_key_uidx" ON "scheduled_jobs" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "scheduled_jobs_status_run_at_idx" ON "scheduled_jobs" USING btree ("status","run_at");