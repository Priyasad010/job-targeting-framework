-- CreateTable
CREATE TABLE "AskUsage" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AskUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskCache" (
    "id" TEXT NOT NULL,
    "questionHash" TEXT NOT NULL,
    "answer" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AskCache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AskUsage_day_keyHash_key" ON "AskUsage"("day", "keyHash");

-- CreateIndex
CREATE UNIQUE INDEX "AskCache_questionHash_key" ON "AskCache"("questionHash");
