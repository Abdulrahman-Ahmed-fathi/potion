import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = process.cwd();

const loaderSource = `
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = ${JSON.stringify(ROOT)};

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") return { shortCircuit: true, url: "data:text/javascript,export%20{}" };
  if (specifier === "@/lib/prisma") {
    return { shortCircuit: true, url: "mock:failing-prisma" };
  }
  if (specifier.startsWith("@/")) {
    const candidate = path.join(ROOT, specifier.slice(2)) + ".ts";
    if (fs.existsSync(candidate)) {
      return { shortCircuit: true, url: pathToFileURL(candidate).href };
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === "mock:failing-prisma") {
    return {
      shortCircuit: true,
      format: "module",
      source: \`
        export const prisma = {
          $queryRaw: async () => { throw new Error("DB connection failed"); },
          rateLimit: {
            findUnique: async () => { throw new Error("DB connection failed"); },
            deleteMany: async () => { throw new Error("DB connection failed"); },
          },
        };
      \`,
    };
  }
  return nextLoad(url, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(loaderSource)}`);

const {
  checkDbRateLimit,
  isDbRateLimited,
  recordDbHit,
} = await import(pathToFileURL(path.join(ROOT, "lib", "rate-limit-db.ts")).href);

test("rate-limit-db: failOpen=true (orders, contact) lets requests through when DB fails", async () => {
  const allowed = await checkDbRateLimit("order-attempt:1.2.3.4", 60, 3600000, {
    failOpen: true,
  });
  assert.equal(allowed, true);

  const limited = await isDbRateLimited("order:1.2.3.4", 10, { failOpen: true });
  assert.equal(limited, false);

  await assert.doesNotReject(() =>
    recordDbHit("contact:1.2.3.4", 3600000, { failOpen: true })
  );
});

test("rate-limit-db: failOpen=false (admin login default) throws when DB fails", async () => {
  await assert.rejects(
    () => isDbRateLimited("login:1.2.3.4", 5),
    /DB connection failed/
  );
  await assert.rejects(
    () => checkDbRateLimit("login:1.2.3.4", 5, 900000),
    /DB connection failed/
  );
  await assert.rejects(
    () => recordDbHit("login:1.2.3.4", 900000),
    /DB connection failed/
  );
});
