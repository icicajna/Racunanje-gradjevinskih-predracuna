-- AlterEnum: StatusPredracuna { NACRT, SACUVAN } -> { NACRT, IZDAT }
BEGIN;
CREATE TYPE "StatusPredracuna_new" AS ENUM ('NACRT', 'IZDAT');
ALTER TABLE "predracuni" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "predracuni" ALTER COLUMN "status" TYPE "StatusPredracuna_new" USING ("status"::text::"StatusPredracuna_new");
ALTER TYPE "StatusPredracuna" RENAME TO "StatusPredracuna_old";
ALTER TYPE "StatusPredracuna_new" RENAME TO "StatusPredracuna";
DROP TYPE "StatusPredracuna_old";
ALTER TABLE "predracuni" ALTER COLUMN "status" SET DEFAULT 'NACRT';
COMMIT;

-- AlterTable: Resurs - cijena ažuriranje
ALTER TABLE "resursi" ADD COLUMN "cijenaAzurirana" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "resursi" ADD COLUMN "izvorCijene" TEXT;
