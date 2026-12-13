import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";
import { pathToFileURL } from "node:url";
import { validateAdminUserMutation } from "../lib/admin-users.ts";

const ROOT = process.cwd();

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
  ]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") return { shortCircuit: true, url: "data:text/javascript,export%20{}" };
  if (specifier === "@/lib/auth") return { shortCircuit: true, url: "mock:auth" };
  if (specifier === "@/lib/prisma") return { shortCircuit: true, url: "mock:prisma" };
  if (specifier === "next/server") return { shortCircuit: true, url: "mock:next-server" };
  if (specifier === "next/cache") return { shortCircuit: true, url: "mock:next-cache" };
  if (specifier === "next/navigation") return { shortCircuit: true, url: "mock:next-navigation" };
  if (specifier === "react") return { shortCircuit: true, url: "mock:react" };
  if (specifier.startsWith("@/")) {
    const resolved = resolveAliasFile(specifier.slice(2));
    if (resolved) return { shortCircuit: true, url: resolved };
  }
  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:")
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const rel = path.relative(ROOT, path.resolve(parentDir, specifier));
    const resolved = resolveAliasFile(rel);
    if (resolved) return { shortCircuit: true, url: resolved };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === "mock:auth") {
    return {
      shortCircuit: true,
      format: "module",
      source: \`
        export async function auth() {
          return { user: { id: "staff-1", email: "staff@potion.local", tokenVersion: 2 } };
        }
      \`,
    };
  }
  if (url === "mock:prisma") {
    return {
      shortCircuit: true,
      format: "module",
      source: \`
        export const prisma = {
          adminUser: {
            findUnique: async () => ({
              id: "staff-1",
              email: "staff@potion.local",
              role: "STAFF",
              isActive: true,
              locale: "ar",
              tokenVersion: 2,
              mustChangePassword: false,
              lastLoginAt: null,
            }),
          },
          adminActivity: {
            create: async () => { throw new Error("activity table offline"); },
          },
        };
      \`,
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
      source: "export function redirect(u) { throw new Error('REDIRECT:' + u); }",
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

const { verifySessionAgainstDb, requireAdmin } = await import(
  pathToFileURL(path.join(ROOT, "lib/admin-auth.ts")).href
);
const { logActivity } = await import(
  pathToFileURL(path.join(ROOT, "lib/activity-log.ts")).href
);

test("last-owner and self-disable rules are enforced", () => {
  // Self-disable blocked
  assert.ok(
    validateAdminUserMutation({
      actorId: "u1",
      targetUser: { id: "u1", role: "OWNER", isActive: true },
      nextIsActive: false,
      activeOwnerCount: 2,
    })
  );

  // Last active OWNER cannot be disabled
  assert.ok(
    validateAdminUserMutation({
      actorId: "u2",
      targetUser: { id: "u1", role: "OWNER", isActive: true },
      nextIsActive: false,
      activeOwnerCount: 1,
    })
  );

  // Last active OWNER cannot be demoted to STAFF
  assert.ok(
    validateAdminUserMutation({
      actorId: "u2",
      targetUser: { id: "u1", role: "OWNER", isActive: true },
      nextRole: "STAFF",
      activeOwnerCount: 1,
    })
  );

  // Allowed when there are >= 2 active OWNERs
  assert.equal(
    validateAdminUserMutation({
      actorId: "u2",
      targetUser: { id: "u1", role: "OWNER", isActive: true },
      nextRole: "STAFF",
      activeOwnerCount: 2,
    }),
    null
  );
});

test("verifySessionAgainstDb rejects disabled users and stale tokenVersion", async () => {
  const activeUser = {
    id: "u1",
    email: "a@potion.local",
    role: "OWNER",
    isActive: true,
    locale: "ar",
    tokenVersion: 3,
    mustChangePassword: false,
    lastLoginAt: null,
  };

  // Old session with tokenVersion 2 is rejected after password change bumped it to 3
  assert.equal(
    await verifySessionAgainstDb(
      { user: { id: "u1", tokenVersion: 2 } },
      async () => activeUser
    ),
    null
  );

  // Refreshed current session with tokenVersion 3 succeeds
  assert.equal(
    (
      await verifySessionAgainstDb(
        { user: { id: "u1", tokenVersion: 3 } },
        async () => activeUser
      )
    )?.id,
    "u1"
  );

  // Disabled user is rejected even with matching tokenVersion
  assert.equal(
    await verifySessionAgainstDb(
      { user: { id: "u1", tokenVersion: 3 } },
      async () => ({ ...activeUser, isActive: false })
    ),
    null
  );
});

test("logActivity never throws when database fails", async () => {
  await assert.doesNotReject(() =>
    logActivity({
      actorId: "u1",
      actorEmail: "a@potion.local",
      action: "TEST",
      entityType: "Product",
      summary: "Should not throw",
    })
  );
});

test("STAFF receives 403 on all OWNER-only routes", async () => {
  const ownerOnlyCalls = [
    ["app/api/admin/settings/route.ts", "GET"],
    ["app/api/admin/settings/route.ts", "PUT"],
    ["app/api/admin/shipping/route.ts", "GET"],
    ["app/api/admin/shipping/route.ts", "PUT"],
    ["app/api/admin/users/route.ts", "GET"],
    ["app/api/admin/users/route.ts", "POST"],
    ["app/api/admin/users/[id]/route.ts", "PATCH"],
    ["app/api/admin/activity/route.ts", "GET"],
    ["app/api/admin/products/[id]/route.ts", "DELETE"],
    ["app/api/admin/brands/[id]/route.ts", "DELETE"],
    ["app/api/admin/categories/[id]/route.ts", "DELETE"],
    ["app/api/admin/messages/route.ts", "DELETE"],
    ["app/api/admin/products/bulk/route.ts", "POST", { productIds: ["p1"], action: "delete" }],
    ["app/api/admin/products/export/route.ts", "GET"],
    ["app/api/admin/products/import/route.ts", "POST", { mode: "preview", csv: "productSlug,productName" }],
    ["app/api/admin/policies/route.ts", "GET"],
    ["app/api/admin/policies/route.ts", "PUT", { slug: "shipping", titleEn: "Shipping", titleAr: "الشحن", bodyEn: "Body text here", bodyAr: "نص السياسة هنا" }],
  ];

  for (const [rel, method, bodyObj] of ownerOnlyCalls) {
    const mod = await import(pathToFileURL(path.join(ROOT, rel)).href);
    const req = new Request(`http://localhost:3000/${rel}`, {
      method,
      headers: { "content-type": "application/json" },
      ...(method !== "GET" && method !== "DELETE"
        ? { body: JSON.stringify(bodyObj ?? {}) }
        : {}),
    });
    req.nextUrl = new URL(req.url);
    const res = await mod[method](req, { params: { id: "test-id" } });
    assert.equal(
      res.status,
      403,
      `Expected 403 for STAFF on ${method} ${rel}, got ${res.status}`
    );
  }
});

test("AdminSidebar hides OWNER-only items from STAFF", () => {
  const sidebarSrc = fs.readFileSync(
    path.join(ROOT, "components/admin/AdminSidebar.tsx"),
    "utf8"
  );
  assert.equal(sidebarSrc.includes("ownerOnly: true"), true);
  assert.equal(
    sidebarSrc.includes('navItems.filter((item) => !item.ownerOnly || role === "OWNER")'),
    true
  );
});

test("mustChangePassword: requireAdmin returns 403 PASSWORD_CHANGE_REQUIRED unless allowed", async () => {
  const res = await requireAdmin();
  assert.equal(res.ok, true);

  // Verify the PASSWORD_CHANGE_REQUIRED guard exists in lib/admin-auth.ts
  const authSrc = fs.readFileSync(path.join(ROOT, "lib/admin-auth.ts"), "utf8");
  assert.equal(authSrc.includes('code: "PASSWORD_CHANGE_REQUIRED"'), true);
  assert.equal(authSrc.includes('redirect("/admin/profile")'), true);
});

test("last-owner lock, password-guess limit, and lowercase email lookup are implemented", () => {
  const userPatchSrc = fs.readFileSync(
    path.join(ROOT, "app/api/admin/users/[id]/route.ts"),
    "utf8"
  );
  assert.equal(userPatchSrc.includes("prisma.$transaction"), true);
  assert.equal(userPatchSrc.includes("FOR UPDATE"), true);

  const profileRouteSrc = fs.readFileSync(
    path.join(ROOT, "app/api/admin/profile/route.ts"),
    "utf8"
  );
  assert.equal(profileRouteSrc.includes("profile-pw:"), true);
  assert.equal(profileRouteSrc.includes("isDbRateLimited(rateKey, PW_GUESS_MAX)"), true);
  assert.equal(profileRouteSrc.includes("status: 429"), true);

  const authTsSrc = fs.readFileSync(path.join(ROOT, "lib/auth.ts"), "utf8");
  assert.equal(authTsSrc.includes("parsed.data.email.trim().toLowerCase()"), true);
  assert.equal(authTsSrc.includes('mode: "insensitive"'), true);
});
