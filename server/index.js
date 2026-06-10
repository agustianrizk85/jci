import "dotenv/config";
import cors from "cors";
import express from "express";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pingDatabase, pool } from "./db.js";
import { assertKnownTable, getTableColumns, tables } from "./tables.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const app = express();
const port = Number(process.env.API_PORT ?? 3001);
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const uploadLimitMb = Number(process.env.UPLOAD_LIMIT_MB ?? 25);
const jsonColumns = new Set(["pageImageIds", "supportingImageIds"]);

app.use(cors({ origin: corsOrigin }));

const isoDateTimeRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/;

function backtick(identifier) {
  return `\`${identifier}\``;
}

function coerceValue(key, value) {
  if (value == null) return value;

  if (jsonColumns.has(key) && typeof value !== "string") {
    return JSON.stringify(value);
  }

  if (typeof value === "string" && isoDateTimeRegex.test(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return value;
}

function filterWritableFields(tableName, body) {
  const columns = getTableColumns(tableName);
  return Object.fromEntries(
    Object.entries(body)
      .filter(([key]) => columns.includes(key))
      .map(([key, value]) => [key, coerceValue(key, value)]),
  );
}

function normalizeRow(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => {
      if (Buffer.isBuffer(value)) {
        return [key, value.toString("utf8")];
      }

      if (jsonColumns.has(key) && typeof value === "string") {
        try {
          return [key, JSON.parse(value)];
        } catch {
          return [key, value];
        }
      }

      if (value instanceof Date) {
        return [key, value.toISOString()];
      }

      return [key, value];
    }),
  );
}

function isSafeStorageId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id);
}

app.post(
  "/api/upload",
  express.raw({
    type: () => true,
    limit: `${uploadLimitMb}mb`,
  }),
  async (request, response, next) => {
    try {
      const buffer = request.body;
      if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        response.status(400).json({ message: "Empty upload body" });
        return;
      }

      const contentType = request.headers["content-type"] ?? "application/octet-stream";
      const storageId = randomUUID();
      const filePath = path.join(uploadDir, storageId);
      const metaPath = path.join(uploadDir, `${storageId}.meta.json`);

      await fsp.writeFile(filePath, buffer);
      await fsp.writeFile(
        metaPath,
        JSON.stringify({
          contentType,
          size: buffer.length,
          uploadedAt: new Date().toISOString(),
        }),
      );

      response.json({ storageId });
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/uploads/:storageId", async (request, response, next) => {
  try {
    const { storageId } = request.params;
    if (!isSafeStorageId(storageId)) {
      response.status(400).json({ message: "Invalid storage id" });
      return;
    }

    const filePath = path.join(uploadDir, storageId);
    const metaPath = path.join(uploadDir, `${storageId}.meta.json`);

    if (!fs.existsSync(filePath)) {
      response.status(404).json({ message: "File not found" });
      return;
    }

    let contentType = "application/octet-stream";
    if (fs.existsSync(metaPath)) {
      try {
        const meta = JSON.parse(await fsp.readFile(metaPath, "utf8"));
        if (typeof meta.contentType === "string") {
          contentType = meta.contentType;
        }
      } catch {
        // ignore meta parse errors
      }
    }

    response.setHeader("Content-Type", contentType);
    response.setHeader("Cache-Control", "public, max-age=3600");
    fs.createReadStream(filePath).pipe(response);
  } catch (error) {
    next(error);
  }
});

app.use(express.json({ limit: "2mb" }));

app.get("/api/health", async (_request, response, next) => {
  try {
    await pingDatabase();
    response.json({ ok: true, database: "mysql" });
  } catch (error) {
    next(error);
  }
});

app.get("/api/tables", (_request, response) => {
  response.json({ tables: Object.keys(tables) });
});

app.get("/api/db/:tableName", async (request, response, next) => {
  try {
    const { tableName } = request.params;
    assertKnownTable(tableName);

    const [rows] = await pool.query(
      `SELECT * FROM ${backtick(tableName)} ORDER BY createdAt DESC, id DESC`,
    );
    response.json(rows.map(normalizeRow));
  } catch (error) {
    next(error);
  }
});

app.get("/api/db/:tableName/:id", async (request, response, next) => {
  try {
    const { tableName, id } = request.params;
    assertKnownTable(tableName);

    const [rows] = await pool.query(
      `SELECT * FROM ${backtick(tableName)} WHERE id = :id LIMIT 1`,
      { id },
    );

    if (rows.length === 0) {
      response.status(404).json({ message: "Record not found" });
      return;
    }

    response.json(normalizeRow(rows[0]));
  } catch (error) {
    next(error);
  }
});

app.post("/api/db/:tableName", async (request, response, next) => {
  try {
    const { tableName } = request.params;
    assertKnownTable(tableName);

    const values = {
      id: randomUUID(),
      ...filterWritableFields(tableName, request.body),
    };
    const columns = Object.keys(values);
    const placeholders = columns.map((column) => `:${column}`);

    await pool.query(
      `INSERT INTO ${backtick(tableName)} (${columns.map(backtick).join(", ")}) VALUES (${placeholders.join(", ")})`,
      values,
    );

    const [rows] = await pool.query(
      `SELECT * FROM ${backtick(tableName)} WHERE id = :id LIMIT 1`,
      { id: values.id },
    );
    response.status(201).json(normalizeRow(rows[0]));
  } catch (error) {
    next(error);
  }
});

app.post("/api/db/:tableName/bulk", async (request, response, next) => {
  let connection;
  try {
    const { tableName } = request.params;
    assertKnownTable(tableName);

    const rows = Array.isArray(request.body?.rows) ? request.body.rows : null;
    if (!rows) {
      response.status(400).json({ message: "Body must be { rows: [...] }" });
      return;
    }
    if (rows.length === 0) {
      response.json({ inserted: [] });
      return;
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const insertedIds = [];
    for (const row of rows) {
      const values = {
        id: randomUUID(),
        ...filterWritableFields(tableName, row),
      };
      const columns = Object.keys(values);
      const placeholders = columns.map((column) => `:${column}`);

      await connection.query(
        `INSERT INTO ${backtick(tableName)} (${columns.map(backtick).join(", ")}) VALUES (${placeholders.join(", ")})`,
        values,
      );
      insertedIds.push(values.id);
    }

    await connection.commit();
    response.status(201).json({ inserted: insertedIds });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Bulk insert rollback failed:", rollbackError);
      }
    }
    next(error);
  } finally {
    if (connection) connection.release();
  }
});

app.patch("/api/db/:tableName/:id", async (request, response, next) => {
  try {
    const { tableName, id } = request.params;
    assertKnownTable(tableName);

    const values = filterWritableFields(tableName, request.body);
    const columns = Object.keys(values);

    if (columns.length === 0) {
      response.status(400).json({ message: "No valid fields to update" });
      return;
    }

    const assignments = columns.map(
      (column) => `${backtick(column)} = :${column}`,
    );
    await pool.query(
      `UPDATE ${backtick(tableName)} SET ${assignments.join(", ")} WHERE id = :id`,
      { id, ...values },
    );

    const [rows] = await pool.query(
      `SELECT * FROM ${backtick(tableName)} WHERE id = :id LIMIT 1`,
      { id },
    );

    if (rows.length === 0) {
      response.status(404).json({ message: "Record not found" });
      return;
    }

    response.json(normalizeRow(rows[0]));
  } catch (error) {
    next(error);
  }
});

app.delete("/api/db/:tableName/:id", async (request, response, next) => {
  try {
    const { tableName, id } = request.params;
    assertKnownTable(tableName);

    const [result] = await pool.query(
      `DELETE FROM ${backtick(tableName)} WHERE id = :id`,
      { id },
    );

    if (result.affectedRows === 0) {
      response.status(404).json({ message: "Record not found" });
      return;
    }

    response.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.use((error, _request, response, _next) => {
  const status = error.status ?? 500;
  if (status >= 500) {
    console.error("API error:", error);
  }
  response.status(status).json({
    message: error.message ?? "Internal server error",
  });
});

app.listen(port, () => {
  console.log(`MySQL API running on http://localhost:${port}`);
  console.log(`Upload dir: ${uploadDir}`);
});
