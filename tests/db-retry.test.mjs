import { test } from "node:test";
import assert from "node:assert/strict";
import { withDbRetry, DbRetryExhaustedError, is503Error } from "../lib/db-retry.ts";
import { Prisma } from "@prisma/client";

test("withDbRetry: succeeds on first try without retrying", async () => {
  let calls = 0;
  const result = await withDbRetry(async () => {
    calls++;
    return "success";
  });
  assert.equal(result, "success");
  assert.equal(calls, 1);
});

test("withDbRetry: retries on retryable Prisma errors (P2024, P1017) and recovers", async () => {
  let calls = 0;
  const result = await withDbRetry(async () => {
    calls++;
    if (calls === 1) {
      const err = new Prisma.PrismaClientKnownRequestError("Pool timeout", {
        code: "P2024",
        clientVersion: "5.22.0",
      });
      throw err;
    }
    return "recovered";
  });
  assert.equal(result, "recovered");
  assert.equal(calls, 2);
});

test("withDbRetry: does not retry on non-retryable error (e.g. P2002 unique constraint) and throws immediately", async () => {
  let calls = 0;
  await assert.rejects(
    async () => {
      await withDbRetry(async () => {
        calls++;
        throw new Prisma.PrismaClientKnownRequestError("Unique constraint", {
          code: "P2002",
          clientVersion: "5.22.0",
        });
      });
    },
    (err) => {
      assert.equal(err.code, "P2002");
      return true;
    }
  );
  assert.equal(calls, 1);
});

test("withDbRetry: exhausts retries after 3 total attempts and throws DbRetryExhaustedError", async () => {
  let calls = 0;
  await assert.rejects(
    async () => {
      await withDbRetry(async () => {
        calls++;
        throw new Prisma.PrismaClientKnownRequestError("Connection reset", {
          code: "P1017",
          clientVersion: "5.22.0",
        });
      });
    },
    (err) => {
      assert.ok(is503Error(err));
      assert.equal(err.message, "Database temporarily unavailable. Please try again.");
      return true;
    }
  );
  // initial attempt + 2 retries = 3 attempts total
  assert.equal(calls, 3);
});
