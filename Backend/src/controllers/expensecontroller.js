const Expense = require("../models/expense");
const Group = require("../models/group");
const { getGroupFinancials } = require("../services/balanceService");
const { createExpenseSplits } = require("../services/expenseService");

const createExpense = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { description, amount, splitType, customSplits, paidBy } = req.body;
    const group = req.group;
    const memberIds = group.members.map((m) => m.toString());

    const payerId = paidBy || req.user.id;
    if (!memberIds.includes(payerId)) {
      const err = new Error("paidBy must be a member of this group");
      err.statusCode = 400;
      throw err;
    }

    const splitBetween = createExpenseSplits({
      amount,
      splitType,
      customSplits,
      memberIds,
    });

    const expense = await Expense.create({
      group: groupId,
      paidBy: payerId,
      description,
      amount,
      splitType,
      splitBetween,
    });

    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
};

const getGroupExpenses = async (req, res, next) => {
  try {
    const { groupId } = req.params;

    const expenses = await Expense.find({ group: groupId })
      .populate("paidBy", "name email")
      .populate("splitBetween.user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ expenses });
  } catch (err) {
    next(err);
  }
};

const getUserExpenses = async (req, res, next) => {
  try {
    const groups = await Group.find({ members: req.user.id }).select("_id");
    const expenses = await Expense.find({ group: { $in: groups.map((group) => group._id) } })
      .populate("paidBy", "name email")
      .sort({ createdAt: -1 });
    res.status(200).json({ expenses });
  } catch (err) {
    next(err);
  }
};

const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.expenseId).populate("group");
    if (!expense) {
      const err = new Error("Expense not found");
      err.statusCode = 404;
      throw err;
    }
    if (expense.paidBy.toString() !== req.user.id) {
      const err = new Error("Only the payer can delete this expense");
      err.statusCode = 403;
      throw err;
    }
    await expense.deleteOne();
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

const getGroupBalances = async (req, res, next) => {
  try {
    const { balances } = await getGroupFinancials(req.params.groupId);
    res.status(200).json({ balances });
  } catch (err) {
    next(err);
  }
};

const getSettlementPlan = async (req, res, next) => {
  try {
    const { suggestions } = await getGroupFinancials(req.params.groupId);
    res.status(200).json({ suggestions });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createExpense,
  getGroupExpenses,
  getUserExpenses,
  deleteExpense,
  getGroupBalances,
  getSettlementPlan,
};
