import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultSnapshotPath = path.resolve(__dirname, "..", "..", "New folder (5)");
const snapshotPath = path.resolve(process.argv[2] ?? defaultSnapshotPath);
const outputPath = path.resolve(
  process.argv[3] ?? path.join(__dirname, "jci-production-import.sql"),
);

const tableOrder = [
  "users",
  "divisions",
  "projects",
  "tasks",
  "comments",
  "activityLogs",
  "surveys",
  "newsletters",
  "anonymousFeedback",
  "lpjReports",
];

const columnsByTable = {
  users: ["id", "tokenIdentifier", "name", "email", "role", "division", "avatarStorageId", "createdAt"],
  divisions: ["id", "name", "createdAt"],
  projects: ["id", "name", "ownerName", "division", "startDate", "endDate", "status", "createdAt"],
  tasks: [
    "id",
    "taskCode",
    "title",
    "projectName",
    "division",
    "status",
    "priority",
    "deadline",
    "picName",
    "budget",
    "budgetRealization",
    "note",
    "attendeeCount",
    "lpjSubmitted",
    "lpjSubmittedDate",
    "createdAt",
  ],
  comments: ["id", "taskId", "authorName", "authorTokenIdentifier", "body", "createdAt"],
  activityLogs: ["id", "taskId", "actorName", "action", "detail", "createdAt"],
  surveys: ["id", "projectName", "respondentName", "overallRating", "feedback", "submittedAt", "createdAt"],
  newsletters: [
    "id",
    "title",
    "description",
    "coverImageId",
    "pageImageIds",
    "content",
    "generatedAt",
    "status",
    "createdAt",
  ],
  anonymousFeedback: ["id", "fromUserId", "toUserId", "message", "reply", "repliedAt", "createdAt"],
  lpjReports: [
    "id",
    "taskId",
    "eventDate",
    "eventLocation",
    "description",
    "budgetPlan",
    "budgetActual",
    "attendeeCount",
    "supportingImageIds",
    "status",
    "submittedBy",
    "submittedAt",
    "reviewedBy",
    "reviewedAt",
    "reviewNote",
    "createdAt",
  ],
};

const dateColumns = new Set(["startDate", "endDate", "deadline", "lpjSubmittedDate", "eventDate"]);
const timestampColumns = new Set([
  "createdAt",
  "submittedAt",
  "generatedAt",
  "repliedAt",
  "reviewedAt",
]);
const jsonColumns = new Set(["pageImageIds", "supportingImageIds"]);

function backtick(identifier) {
  return `\`${identifier}\``;
}

function toTimestamp(value) {
  if (value == null || value === "") return null;
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace("T", " ");
}

function toDate(value) {
  if (value == null || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function normalizeValue(column, value) {
  if (dateColumns.has(column)) return toDate(value);
  if (timestampColumns.has(column)) return toTimestamp(value);
  if (jsonColumns.has(column) && value != null) {
    return typeof value === "string" ? value : JSON.stringify(value);
  }
  if (typeof value === "boolean") return value ? 1 : 0;
  return value ?? null;
}

function sqlLiteral(value) {
  if (value == null) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  return `'${String(value).replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
}

function rowForTable(tableName, document) {
  const row = { ...document, id: document._id };
  row.createdAt ??= document._creationTime;

  return Object.fromEntries(
    columnsByTable[tableName].map((column) => [column, normalizeValue(column, row[column])]),
  );
}

async function readDocuments(tableName) {
  const documentsPath = path.join(snapshotPath, tableName, "documents.jsonl");
  const text = await fs.readFile(documentsPath, "utf8");
  return text
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function main() {
  const schema = await fs.readFile(path.join(__dirname, "schema.sql"), "utf8");
  const chunks = [
    "SET NAMES utf8mb4;",
    "SET FOREIGN_KEY_CHECKS = 0;",
    ...[...tableOrder]
      .reverse()
      .map((tableName) => `DROP TABLE IF EXISTS ${backtick(tableName)};`),
    "SET FOREIGN_KEY_CHECKS = 1;",
    "",
    schema.trim(),
    "",
    "SET FOREIGN_KEY_CHECKS = 0;",
  ];

  for (const tableName of tableOrder) {
    const documents = await readDocuments(tableName);

    if (documents.length > 0) {
      const columns = columnsByTable[tableName];
      chunks.push(
        `INSERT INTO ${backtick(tableName)} (${columns.map(backtick).join(", ")}) VALUES`,
      );
      chunks.push(
        documents
          .map((document) => {
            const row = rowForTable(tableName, document);
            return `  (${columns.map((column) => sqlLiteral(row[column])).join(", ")})`;
          })
          .join(",\n") + ";",
      );
    }

    chunks.push("");
  }

  chunks.push("SET FOREIGN_KEY_CHECKS = 1;", "");
  await fs.writeFile(outputPath, chunks.join("\n"), "utf8");
  console.log(`Wrote ${outputPath}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
