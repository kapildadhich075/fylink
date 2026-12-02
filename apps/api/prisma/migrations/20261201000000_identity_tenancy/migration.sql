BEGIN;

CREATE TYPE "Role" AS ENUM ('OWNER', 'ADMIN', 'MEMBER', 'BILLING_ADMIN');

CREATE TABLE "User" (
  "id" UUID PRIMARY KEY
);

CREATE TABLE "ExternalIdentity" (
  "id" UUID PRIMARY KEY,
  "issuer" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ExternalIdentity_issuer_subject_key" ON "ExternalIdentity" ("issuer", "subject");
CREATE INDEX "ExternalIdentity_userId_idx" ON "ExternalIdentity" ("userId");

CREATE TABLE "Organization" (
  "id" UUID PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL
);

CREATE TABLE "Membership" (
  "organizationId" UUID NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "role" "Role" NOT NULL,
  PRIMARY KEY ("organizationId", "userId")
);
CREATE INDEX "Membership_userId_idx" ON "Membership" ("userId");

ALTER TABLE "Membership" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Membership" FORCE ROW LEVEL SECURITY;
ALTER TABLE "Organization" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Organization" FORCE ROW LEVEL SECURITY;

CREATE POLICY membership_read ON "Membership" FOR SELECT USING (
  "userId" = NULLIF(current_setting('fylink.user_id', true), '')::uuid
);

CREATE POLICY membership_create_owner ON "Membership" FOR INSERT WITH CHECK (
  "userId" = NULLIF(current_setting('fylink.user_id', true), '')::uuid
  AND "organizationId" = NULLIF(current_setting('fylink.new_organization_id', true), '')::uuid
  AND "role" = 'OWNER'
);

CREATE POLICY organization_read ON "Organization" FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM "Membership"
    WHERE "organizationId" = "Organization"."id"
      AND "userId" = NULLIF(current_setting('fylink.user_id', true), '')::uuid
  )
);

CREATE POLICY organization_create ON "Organization" FOR INSERT WITH CHECK (
  "id" = NULLIF(current_setting('fylink.new_organization_id', true), '')::uuid
  AND NULLIF(current_setting('fylink.user_id', true), '') IS NOT NULL
);

COMMIT;
