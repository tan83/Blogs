ALTER TABLE "Interview"
ADD COLUMN "guestPhoto" TEXT NOT NULL DEFAULT '',
ADD COLUMN "guestSpecialty" TEXT NOT NULL DEFAULT '',
ADD COLUMN "introduction" TEXT NOT NULL DEFAULT '',
ADD COLUMN "questions" JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN "reflection" TEXT NOT NULL DEFAULT '',
ADD COLUMN "guestProfile" TEXT NOT NULL DEFAULT '',
ADD COLUMN "guestLinkedinUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN "linkedinAuthorized" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Interview"
SET "introduction" = "content"
WHERE "introduction" = '' AND "content" <> '';
