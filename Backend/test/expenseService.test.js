const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateBalances, computeSettlementPlan } = require("../src/services/balanceService");
const { createExpenseSplits } = require("../src/services/expenseService");

test("equal splits distribute remainder cents without losing value", () => {
  const splits = createExpenseSplits({
    amount: 10,
    splitType: "equal",
    memberIds: ["a", "b", "c"],
  });

  assert.deepEqual(splits, [
    { user: "a", share: 3.34 },
    { user: "b", share: 3.33 },
    { user: "c", share: 3.33 },
  ]);
  assert.equal(splits.reduce((sum, split) => sum + Math.round(split.share * 100), 0), 1000);
});

test("custom splits reject duplicates and totals that differ by one cent", () => {
  assert.throws(
    () => createExpenseSplits({
      amount: 10,
      splitType: "custom",
      customSplits: [{ user: "a", share: 5 }, { user: "a", share: 5 }],
      memberIds: ["a", "b"],
    }),
    { statusCode: 400, message: "A member can only appear once in custom splits" }
  );
  assert.throws(
    () => createExpenseSplits({
      amount: 10,
      splitType: "custom",
      customSplits: [{ user: "a", share: 9.99 }],
      memberIds: ["a", "b"],
    }),
    { statusCode: 400, message: "Custom split shares must add up to the total amount" }
  );
});

test("balances use integer cents and settlements reduce the outstanding debt", () => {
  const balances = calculateBalances(
    [{
      amount: 10,
      paidBy: "a",
      splitBetween: [
        { user: "a", share: 3.34 },
        { user: "b", share: 3.33 },
        { user: "c", share: 3.33 },
      ],
    }],
    [{ from: "b", to: "a", amount: 1.11 }]
  );

  assert.deepEqual(balances, { a: 5.55, b: -2.22, c: -3.33 });
});

test("legacy rounded splits keep the expense total balanced", () => {
  const balances = calculateBalances(
    [{
      amount: 10,
      paidBy: "a",
      splitBetween: [
        { user: "a", share: 3.33 },
        { user: "b", share: 3.33 },
        { user: "c", share: 3.33 },
      ],
    }],
    []
  );

  assert.equal(Object.values(balances).reduce((sum, balance) => sum + balance, 0), 0);
  assert.equal(balances.a, 6.66);
});

test("settlement plan preserves exact cents and balances all members", () => {
  const plan = computeSettlementPlan({ a: 6.66, b: -2.22, c: -3.33, d: -1.11 });

  assert.equal(plan.reduce((sum, item) => sum + Math.round(item.amount * 100), 0), 666);
  assert.ok(plan.every((item) => item.amount > 0 && Number.isInteger(Math.round(item.amount * 100))));
});

test("expense amounts with more than two decimal places are rejected", () => {
  assert.throws(
    () => createExpenseSplits({ amount: 1.005, splitType: "equal", memberIds: ["a"] }),
    { statusCode: 400 }
  );
});
