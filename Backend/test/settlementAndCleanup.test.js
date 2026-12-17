const test = require("node:test");
const assert = require("node:assert/strict");
const { validateSettlementAmount } = require("../src/services/settlementService");
const { deleteGroupAndHistory } = require("../src/services/groupCleanupService");
const { getErrorStatus } = require("../src/utils/errorStatus");

test("settlement validation requires a real creditor and caps payment at both balances", () => {
  assert.doesNotThrow(() => validateSettlementAmount({
    senderBalanceCents: -10000,
    recipientBalanceCents: 5000,
    amountCents: 5000,
  }));
  assert.throws(() => validateSettlementAmount({
    senderBalanceCents: -10000,
    recipientBalanceCents: 5000,
    amountCents: 5001,
  }), { statusCode: 400 });
  assert.throws(() => validateSettlementAmount({
    senderBalanceCents: -1000,
    recipientBalanceCents: -500,
    amountCents: 1,
  }), { statusCode: 400 });
  assert.throws(() => validateSettlementAmount({
    senderBalanceCents: 0,
    recipientBalanceCents: 500,
    amountCents: 1,
  }), { statusCode: 400 });
});

test("group cleanup uses one transaction when supported", async () => {
  const operations = [];
  const session = {
    async withTransaction(callback) {
      operations.push("transaction");
      await callback();
    },
    async endSession() {
      operations.push("end");
    },
  };
  const models = {
    startSession: async () => session,
    Expense: { deleteMany: async (filter, options) => {
      assert.equal(options.session, session);
      operations.push("expenses");
    } },
    Settlement: { deleteMany: async (filter, options) => {
      assert.equal(options.session, session);
      operations.push("settlements");
    } },
    Group: { deleteOne: async (filter, options) => {
      assert.equal(options.session, session);
      operations.push("group");
    } },
  };

  await deleteGroupAndHistory({ _id: "group-id" }, models);
  assert.deepEqual(operations, ["transaction", "expenses", "settlements", "group", "end"]);
});

test("standalone MongoDB cleanup deletes children before the group for safe retries", async () => {
  const operations = [];
  const unsupported = new Error("Transaction numbers are only allowed on a replica set member or mongos");
  unsupported.code = 20;
  const models = {
    startSession: async () => ({
      withTransaction: async () => { throw unsupported; },
      endSession: async () => operations.push("end"),
    }),
    Expense: { deleteMany: async () => operations.push("expenses") },
    Settlement: { deleteMany: async () => operations.push("settlements") },
    Group: { deleteOne: async () => operations.push("group") },
  };

  await deleteGroupAndHistory({ _id: "group-id" }, models);
  assert.deepEqual(operations, ["expenses", "settlements", "group", "end"]);
});

test("database error status mapping preserves API contract", () => {
  assert.equal(getErrorStatus({ name: "CastError" }), 400);
  assert.equal(getErrorStatus({ name: "ValidationError" }), 400);
  assert.equal(getErrorStatus({ statusCode: 401 }), 401);
  assert.equal(getErrorStatus({ statusCode: 403 }), 403);
  assert.equal(getErrorStatus({ statusCode: 404 }), 404);
  assert.equal(getErrorStatus({ code: 11000 }), 409);
  assert.equal(getErrorStatus(new Error("unexpected")), 500);
});
