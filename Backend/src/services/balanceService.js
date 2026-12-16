const Expense = require("../models/expense");
const Settlement = require("../models/settlement");

const calculateBalances = (expenses, settlements) => {
  const balancesInCents = {};

  expenses.forEach((expense) => {
    const payerId = expense.paidBy.toString();
    const splits = expense.splitBetween.map((split) => ({
      userId: split.user.toString(),
      shareCents: Math.round(Number(split.share) * 100),
    }));
    const roundingRemainder =
      Math.round(Number(expense.amount) * 100) -
      splits.reduce((sum, split) => sum + split.shareCents, 0);

    if (splits.length > 0) splits[0].shareCents += roundingRemainder;

    splits.forEach(({ userId, shareCents }) => {
      balancesInCents[userId] = (balancesInCents[userId] || 0) - shareCents;
      balancesInCents[payerId] = (balancesInCents[payerId] || 0) + shareCents;
    });
  });

  settlements.forEach((settlement) => {
    const fromId = settlement.from.toString();
    const toId = settlement.to.toString();
    const amountCents = Math.round(Number(settlement.amount) * 100);
    balancesInCents[fromId] = (balancesInCents[fromId] || 0) + amountCents;
    balancesInCents[toId] = (balancesInCents[toId] || 0) - amountCents;
  });

  return Object.fromEntries(
    Object.entries(balancesInCents).map(([userId, balance]) => [userId, balance / 100])
  );
};

const computeSettlementPlan = (balances) => {
  const debtors = Object.entries(balances)
    .map(([user, amount]) => ({ user, cents: Math.max(0, Math.round(-amount * 100)) }))
    .filter(({ cents }) => cents > 0);
  const creditors = Object.entries(balances)
    .map(([user, amount]) => ({ user, cents: Math.max(0, Math.round(amount * 100)) }))
    .filter(({ cents }) => cents > 0);

  const suggestions = [];

  while (debtors.length > 0 && creditors.length > 0) {
    debtors.sort((a, b) => b.cents - a.cents);
    creditors.sort((a, b) => b.cents - a.cents);

    const debtor = debtors[0];
    const creditor = creditors[0];
    const amountCents = Math.min(debtor.cents, creditor.cents);

    suggestions.push({
      from: debtor.user,
      to: creditor.user,
      amount: amountCents / 100,
    });

    debtor.cents -= amountCents;
    creditor.cents -= amountCents;

    if (debtor.cents === 0) debtors.shift();
    if (creditor.cents === 0) creditors.shift();
  }

  return suggestions;
};

const getGroupFinancials = async (groupId) => {
  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: groupId }),
    Settlement.find({ group: groupId, settled: true }),
  ]);

  const balances = calculateBalances(expenses, settlements);
  const suggestions = computeSettlementPlan(balances);

  return { balances, suggestions };
};

module.exports = { calculateBalances, computeSettlementPlan, getGroupFinancials };
