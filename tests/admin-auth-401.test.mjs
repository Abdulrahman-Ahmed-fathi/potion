import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const ADMIN_API_DIR = path.join(ROOT, "app", "api", "admin");

const loaderSource = `
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = ${JSON.stringify(ROOT)};

function resolveAliasFile(subpath) {
  const base = path.join(ROOT, subpath);
  for (const candidate of [
    base,
    base + ".ts",
    base + ".tsx",
    base + ".js",
    base + ".mjs",
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
    path.join(base, "index.js"),
  ]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") {
    return { shortCircuit: true, url: "mock:server-only" };
  }
  if (specifier === "@/lib/auth") {
    return { shortCircuit: true, url: "mock:auth" };
  }
  if (specifier === "next/server") {
    return { shortCircuit: true, url: "mock:next-server" };
  }
  if (specifier === "next/cache") {
    return { shortCircuit: true, url: "mock:next-cache" };
  }
  if (specifier === "next/navigation") {
    return { shortCircuit: true, url: "mock:next-navigation" };
  }
  if (specifier === "react") {
    return { shortCircuit: true, url: "mock:react" };
  }
  if (specifier.startsWith("@/")) {
    const resolved = resolveAliasFile(specifier.slice(2));
    if (resolved) return { shortCircuit: true, url: resolved };
  }
  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:")
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const relTarget = path.resolve(parentDir, specifier);
    const rel = path.relative(ROOT, relTarget);
    const resolved = resolveAliasFile(rel);
    if (resolved) return { shortCircuit: true, url: resolved };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === "mock:server-only") {
    return { shortCircuit: true, format: "module", source: "export {};" };
  }
  if (url === "mock:auth") {
    return {
      shortCircuit: true,
      format: "module",
      source: "export async function auth() { return null; }",
    };
  }
  if (url === "mock:next-server") {
    return {
      shortCircuit: true,
      format: "module",
      source: \`
        export class NextRequest extends Request {}
        export class NextResponse extends Response {
          static json(body, init = {}) {
            const headers = new Headers(init.headers);
            if (!headers.has("content-type")) headers.set("content-type", "application/json");
            return new Response(JSON.stringify(body), { ...init, headers });
          }
        }
      \`,
    };
  }
  if (url === "mock:next-cache") {
    return {
      shortCircuit: true,
      format: "module",
      source: "export function revalidateTag() {} export function revalidatePath() {} export function unstable_cache(fn) { return fn; }",
    };
  }
  if (url === "mock:next-navigation") {
    return {
      shortCircuit: true,
      format: "module",
      source: "export function redirect(url) { throw new Error('REDIRECT:' + url); }",
    };
  }
  if (url === "mock:react") {
    return {
      shortCircuit: true,
      format: "module",
      source: "export function cache(fn) { return fn; } export default {};",
    };
  }
  return nextLoad(url, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(loaderSource)}`);

function findRouteFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findRouteFiles(full));
    } else if (entry.name === "route.ts") {
      results.push(full);
    }
  }
  return results.sort();
}

const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

const EXPECTED_ADMIN_ROUTES = [
  "app/api/admin/activity/route.ts",
  "app/api/admin/brands/[id]/route.ts",
  "app/api/admin/brands/reorder/route.ts",
  "app/api/admin/brands/route.ts",
  "app/api/admin/categories/[id]/route.ts",
  "app/api/admin/categories/route.ts",
  "app/api/admin/messages/route.ts",
  "app/api/admin/orders/[id]/confirm/route.ts",
  "app/api/admin/orders/[id]/contact-log/route.ts",
  "app/api/admin/orders/[id]/note/route.ts",
  "app/api/admin/orders/[id]/payment/route.ts",
  "app/api/admin/orders/[id]/resend-email/route.ts",
  "app/api/admin/orders/[id]/route.ts",
  "app/api/admin/orders/[id]/shipping/route.ts",
  "app/api/admin/orders/[id]/status/route.ts",
  "app/api/admin/orders/export/route.ts",
  "app/api/admin/orders/route.ts",
  "app/api/admin/policies/route.ts",
  "app/api/admin/products/[id]/duplicate/route.ts",
  "app/api/admin/products/[id]/quick-edit/route.ts",
  "app/api/admin/products/[id]/route.ts",
  "app/api/admin/products/bulk/route.ts",
  "app/api/admin/products/export/route.ts",
  "app/api/admin/products/import/route.ts",
  "app/api/admin/products/route.ts",
  "app/api/admin/profile/route.ts",
  "app/api/admin/settings/route.ts",
  "app/api/admin/shipping/route.ts",
  "app/api/admin/stats/route.ts",
  "app/api/admin/uploads/route.ts",
  "app/api/admin/users/[id]/route.ts",
  "app/api/admin/users/route.ts",
];

test("every app/api/admin/** route returns 401 when called without a session", async (t) => {
  const routeFiles = findRouteFiles(ADMIN_API_DIR);
  const discoveredRel = routeFiles
    .map((f) => path.relative(ROOT, f).replace(/\\/g, "/"))
    .sort();

  assert.deepEqual(
    discoveredRel,
    [...EXPECTED_ADMIN_ROUTES].sort(),
    "Discovered admin route files must match EXPECTED_ADMIN_ROUTES"
  );

  const covered = [];

  for (const file of routeFiles) {
    const relPath = path.relative(ROOT, file).replace(/\\/g, "/");
    const mod = await import(pathToFileURL(file).href);

    const methods = HTTP_METHODS.filter((m) => typeof mod[m] === "function");
    assert.ok(methods.length > 0, `No HTTP handler exported in ${relPath}`);

    for (const method of methods) {
      const req = new Request(`http://localhost:3000/${relPath}`, {
        method,
        headers: { "content-type": "application/json" },
        ...(method !== "GET" && method !== "DELETE" ? { body: "{}" } : {}),
      });
      // Attach nextUrl for handlers that read request.nextUrl
      req.nextUrl = new URL(req.url);

      const res = await mod[method](req, {
        params: { id: "test-id" },
      });

      assert.equal(
        res.status,
        401,
        `Expected 401 for ${method} ${relPath} without session, got ${res.status}`
      );
      covered.push(`${method} ${relPath}`);
    }
  }

  t.diagnostic(`Covered ${routeFiles.length} route files, ${covered.length} handlers:\n${covered.map((c) => `  - ${c}`).join("\n")}`);
  assert.equal(routeFiles.length, EXPECTED_ADMIN_ROUTES.length);
});
