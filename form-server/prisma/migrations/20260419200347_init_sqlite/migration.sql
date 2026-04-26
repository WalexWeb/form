-- CreateTable
CREATE TABLE IF NOT EXISTS "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "fullname" TEXT NOT NULL,
    "birthday" TEXT NOT NULL,
    "education" TEXT,
    "profession" TEXT,
    "academicTitle" TEXT,
    "academicDegree" TEXT,
    "workplace" TEXT,
    "phone" TEXT NOT NULL,
    "address" TEXT,
    "category" TEXT,
    "passportNumber" TEXT NOT NULL,
    "passportIssuer" TEXT,
    "passportIssueDate" TEXT,
    "inn" TEXT,
    "snils" TEXT,
    "sps" TEXT,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");
