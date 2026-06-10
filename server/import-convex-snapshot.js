import "dotenv/config";

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultSnapshotPath = path.resolve(__dirname, "..", "..", "New folder (5)");

const snapshotPath = path.resolve(process.argv[2] ?? defaultSnapshotPath);

const requiredEnv = ["MYSQL_HOST", "MYSQL_USER", "MYSQL_DATABASE"];
for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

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
  if (value == null || value === "") {
    return null;
  }

  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 19).replace("T", " ");
}

function toDate(value) {
  if (value == null || value === "") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function normalizeValue(column, value) {
  if (dateColumns.has(column)) {
    return toDate(value);
  }

  if (timestampColumns.has(column)) {
    return toTimestamp(value);
  }

  if (jsonColumns.has(column) && value != null) {
    return typeof value === "string" ? value : JSON.stringify(value);
  }

  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }

  return value ?? null;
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

async function importTable(connection, tableName) {
  const documents = await readDocuments(tableName);
  if (documents.length === 0) {
    console.log(`${tableName}: 0 rows`);
    return;
  }

  const columns = columnsByTable[tableName];
  const placeholders = columns.map(() => "?").join(", ");
  const updateClause = columns
    .filter((column) => column !== "id")
    .map((column) => `${backtick(column)} = VALUES(${backtick(column)})`)
    .join(", ");
  const sql = `
    INSERT INTO ${backtick(tableName)} (${columns.map(backtick).join(", ")})
    VALUES (${placeholders})
    ON DUPLICATE KEY UPDATE ${updateClause}
  `;

  for (const document of documents) {
    const row = rowForTable(tableName, document);
    await connection.execute(sql, columns.map((column) => row[column]));
  }

  console.log(`${tableName}: ${documents.length} rows`);
}

async function main() {
  await fs.access(snapshotPath);

  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD ?? "",
    database: process.env.MYSQL_DATABASE,
    multipleStatements: false,
  });

  try {
    for (const tableName of tableOrder) {
      await importTable(connection, tableName);
    }
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
