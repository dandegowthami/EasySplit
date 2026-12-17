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

test("equal split of 100 among three members distributes the remaining cent", () => {
  const splits = createExpenseSplits({
    amount: 100,
    splitType: "equal",
    memberIds: ["a", "b", "c"],
  });

  assert.deepEqual(splits.map(({ share }) => share), [33.34, 33.33, 33.33]);
  assert.equal(splits.reduce((sum, { share }) => sum + Math.round(share * 100), 0), 10000);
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

test("custom splits reject malformed entries, empty shares, negative values, and excessive precision", () => {
  const invalidSplits = [
    [null],
    [{ user: "a" }],
    [{ user: "a", share: "" }],
    [{ user: "a", share: -1 }],
    [{ user: "a", share: 1.001 }],
    [{ user: "not-a-member", share: 10 }],
  ];

  for (const customSplits of invalidSplits) {
    assert.throws(
      () => createExpenseSplits({
        amount: 10,
        splitType: "custom",
        customSplits,
        memberIds: ["a", "b"],
      }),
      { statusCode: 400 }
    );
  }
});

test("expense schema persists the selected split type", () => {
  const Expense = require("../src/models/expense");
  const splitTypePath = Expense.schema.path("splitType");

  assert.ok(splitTypePath);
  assert.deepEqual(splitTypePath.enumValues, ["equal", "custom"]);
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

test("invalid empty and non-numeric amount values are rejected", () => {
  for (const amount of ["", "  ", null, undefined, true, "not-a-number"]) {
    assert.throws(
      () => createExpenseSplits({ amount, splitType: "equal", memberIds: ["a"] }),
      { statusCode: 400 }
    );
  }
});
