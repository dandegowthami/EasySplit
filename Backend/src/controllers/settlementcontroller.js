const Settlement = require("../models/settlement");
const { getGroupFinancials } = require("../services/balanceService");
const { toCents } = require("../services/expenseService");

const recordSettlement = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { to, amount } = req.body;
    const group = req.group;
    const recipientId = to?.toString();
    const memberIds = group.members.map((member) => member.toString());

    if (recipientId === req.user.id) {
      const err = new Error("You cannot record a settlement to yourself");
      err.statusCode = 400;
      throw err;
    }

    if (!memberIds.includes(recipientId)) {
      const err = new Error("Recipient must be a member of this group");
      err.statusCode = 400;
      throw err;
    }

    const amountCents = toCents(amount);
    if (amountCents < 1) {
      const err = new Error("Settlement amount must be greater than zero");
      err.statusCode = 400;
      throw err;
    }

    const { balances } = await getGroupFinancials(groupId);
    const payerBalanceCents = Math.round((balances[req.user.id] || 0) * 100);
    const recipientBalanceCents = Math.round((balances[recipientId] || 0) * 100);

    if (payerBalanceCents >= 0 || recipientBalanceCents <= 0) {
      const err = new Error("A settlement can only be recorded from a member who owes to one who is owed");
      err.statusCode = 400;
      throw err;
    }

    if (amountCents > Math.min(-payerBalanceCents, recipientBalanceCents)) {
      const err = new Error("Settlement amount cannot exceed the amount owed to this member");
      err.statusCode = 400;
      throw err;
    }

    const settlement = await Settlement.create({
      group: groupId,
      from: req.user.id,
      to: recipientId,
      amount: amountCents / 100,
      settled: true,
    });

    res.status(201).json({ settlement });
  } catch (err) {
    next(err);
  }
};

const getGroupSettlements = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const settlements = await Settlement.find({ group: groupId, settled: true })
      .populate("from", "name email")
      .populate("to", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ settlements });
  } catch (err) {
    next(err);
  }
};

const getUserSettlements = async (req, res, next) => {
  try {
    const settlements = await Settlement.find({
      $or: [{ from: req.user.id }, { to: req.user.id }],
      settled: true,
    })
      .populate("from", "name email")
      .populate("to", "name email")
      .sort({ createdAt: -1 });
    res.status(200).json({ settlements });
  } catch (err) {
    next(err);
  }
};

module.exports = { recordSettlement, getGroupSettlements, getUserSettlements };
