-- CreateTable
CREATE TABLE "document_blobs" (
    "id" UUID NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_blobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "document_blobs_storage_key_key" ON "document_blobs"("storage_key");
