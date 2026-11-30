-- CreateTable
CREATE TABLE "SESSIONS" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SESSIONS_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SESSIONS_token_hash_key" ON "SESSIONS"("token_hash");

-- CreateIndex
CREATE INDEX "SESSIONS_user_id_idx" ON "SESSIONS"("user_id");

-- CreateIndex
CREATE INDEX "SESSIONS_expires_at_idx" ON "SESSIONS"("expires_at");

-- AddForeignKey
ALTER TABLE "SESSIONS" ADD CONSTRAINT "SESSIONS_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "USERS"("id") ON DELETE CASCADE ON UPDATE CASCADE;
