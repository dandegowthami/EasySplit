const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const app = require("../src/app");

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

const request = (method, path, body) => fetch(`${baseUrl}${path}`, {
  method,
  headers: body === undefined ? undefined : { "content-type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});

test("health and authentication routes are mounted", async () => {
  const health = await request("GET", "/api/health");
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, "ok");

  assert.equal((await request("POST", "/api/auth/register", {})).status, 400);
  assert.equal((await request("POST", "/api/auth/login", {})).status, 400);
  assert.equal((await request("POST", "/api/auth/refresh")).status, 401);
  assert.equal((await request("POST", "/api/auth/logout")).status, 200);
  assert.equal((await request("GET", "/api/auth/me")).status, 401);
});

test("all group, expense, and settlement routes are protected and mounted", async () => {
  const groupId = "507f1f77bcf86cd799439011";
  const userId = "507f1f77bcf86cd799439012";
  const expenseId = "507f1f77bcf86cd799439013";
  const protectedRoutes = [
    ["GET", "/api/groups"],
    ["POST", "/api/groups", {}],
    ["GET", `/api/groups/${groupId}`],
    ["POST", `/api/groups/${groupId}/members`, {}],
    ["DELETE", `/api/groups/${groupId}/members/${userId}`],
    ["DELETE", `/api/groups/${groupId}`],
    ["GET", "/api/expenses/user"],
    ["POST", `/api/expenses/${groupId}`, {}],
    ["GET", `/api/expenses/${groupId}`],
    ["GET", `/api/expenses/${groupId}/balances`],
    ["GET", `/api/expenses/${groupId}/settlements`],
    ["DELETE", `/api/expenses/${expenseId}`],
    ["GET", "/api/settlements/user"],
    ["POST", `/api/settlements/${groupId}`, {}],
    ["GET", `/api/settlements/${groupId}`],
  ];

  for (const [method, path, body] of protectedRoutes) {
    const response = await request(method, path, body);
    assert.equal(response.status, 401, `${method} ${path} should require authentication`);
  }

  assert.equal((await request("GET", "/api/not-a-route")).status, 404);
});
