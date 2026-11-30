import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "blog_posts_blocks_sources_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"url" varchar,
  	"publisher" varchar,
  	"date" timestamp(3) with time zone
  );
  
  CREATE TABLE "blog_posts_blocks_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Sources',
  	"block_name" varchar
  );
  
  CREATE TABLE "_blog_posts_v_blocks_sources_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"url" varchar,
  	"publisher" varchar,
  	"date" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_blog_posts_v_blocks_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Sources',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "blog_posts_blocks_sources_sources" ADD CONSTRAINT "blog_posts_blocks_sources_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."blog_posts_blocks_sources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "blog_posts_blocks_sources" ADD CONSTRAINT "blog_posts_blocks_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."blog_posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_blog_posts_v_blocks_sources_sources" ADD CONSTRAINT "_blog_posts_v_blocks_sources_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_blog_posts_v_blocks_sources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_blog_posts_v_blocks_sources" ADD CONSTRAINT "_blog_posts_v_blocks_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_blog_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "blog_posts_blocks_sources_sources_order_idx" ON "blog_posts_blocks_sources_sources" USING btree ("_order");
  CREATE INDEX "blog_posts_blocks_sources_sources_parent_id_idx" ON "blog_posts_blocks_sources_sources" USING btree ("_parent_id");
  CREATE INDEX "blog_posts_blocks_sources_sources_locale_idx" ON "blog_posts_blocks_sources_sources" USING btree ("_locale");
  CREATE INDEX "blog_posts_blocks_sources_order_idx" ON "blog_posts_blocks_sources" USING btree ("_order");
  CREATE INDEX "blog_posts_blocks_sources_parent_id_idx" ON "blog_posts_blocks_sources" USING btree ("_parent_id");
  CREATE INDEX "blog_posts_blocks_sources_path_idx" ON "blog_posts_blocks_sources" USING btree ("_path");
  CREATE INDEX "blog_posts_blocks_sources_locale_idx" ON "blog_posts_blocks_sources" USING btree ("_locale");
  CREATE INDEX "_blog_posts_v_blocks_sources_sources_order_idx" ON "_blog_posts_v_blocks_sources_sources" USING btree ("_order");
  CREATE INDEX "_blog_posts_v_blocks_sources_sources_parent_id_idx" ON "_blog_posts_v_blocks_sources_sources" USING btree ("_parent_id");
  CREATE INDEX "_blog_posts_v_blocks_sources_sources_locale_idx" ON "_blog_posts_v_blocks_sources_sources" USING btree ("_locale");
  CREATE INDEX "_blog_posts_v_blocks_sources_order_idx" ON "_blog_posts_v_blocks_sources" USING btree ("_order");
  CREATE INDEX "_blog_posts_v_blocks_sources_parent_id_idx" ON "_blog_posts_v_blocks_sources" USING btree ("_parent_id");
  CREATE INDEX "_blog_posts_v_blocks_sources_path_idx" ON "_blog_posts_v_blocks_sources" USING btree ("_path");
  CREATE INDEX "_blog_posts_v_blocks_sources_locale_idx" ON "_blog_posts_v_blocks_sources" USING btree ("_locale");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "blog_posts_blocks_sources_sources" CASCADE;
  DROP TABLE "blog_posts_blocks_sources" CASCADE;
  DROP TABLE "_blog_posts_v_blocks_sources_sources" CASCADE;
  DROP TABLE "_blog_posts_v_blocks_sources" CASCADE;`)
}
