const mongoose = require("mongoose");
const Group = require("../models/group");
const Expense = require("../models/expense");
const Settlement = require("../models/settlement");

const isTransactionUnsupported = (error) =>
  error.code === 20 ||
  error.codeName === "IllegalOperation" ||
  /transactions are not supported|Transaction numbers are only allowed/i.test(error.message || "");

const deleteGroupAndHistory = async (group, models = {}) => {
  const GroupModel = models.Group || Group;
  const ExpenseModel = models.Expense || Expense;
  const SettlementModel = models.Settlement || Settlement;
  const startSession = models.startSession || (() => mongoose.startSession());
  const session = await startSession();

  try {
    try {
      await session.withTransaction(async () => {
        await ExpenseModel.deleteMany({ group: group._id }, { session });
        await SettlementModel.deleteMany({ group: group._id }, { session });
        await GroupModel.deleteOne({ _id: group._id }, { session });
      });
    } catch (error) {
      if (!isTransactionUnsupported(error)) throw error;

      // Standalone MongoDB does not support transactions. Delete children first,
      // leaving the group available for a retry if any operation fails.
      await ExpenseModel.deleteMany({ group: group._id });
      await SettlementModel.deleteMany({ group: group._id });
      await GroupModel.deleteOne({ _id: group._id });
    }
  } finally {
    await session.endSession();
  }
};

module.exports = { deleteGroupAndHistory, isTransactionUnsupported };
