const express = require("express");
const { body } = require("express-validator");
const { protect } = require("../middlewares/authmiddleware");
const validate = require("../middlewares/validatemiddleware");
const { requireGroupMembership } = require("../middlewares/groupMembership");
const {
  createExpense,
  getGroupExpenses,
  getUserExpenses,
  deleteExpense,
  getGroupBalances,
  getSettlementPlan,
} = require("../controllers/expensecontroller");

const router = express.Router();

router.use(protect);

router.get("/user", getUserExpenses);
router.delete("/:expenseId", deleteExpense);

router.post(
  "/:groupId",
  requireGroupMembership,
  [
    body("description").trim().notEmpty().withMessage("Description is required"),
    body("amount")
      .isFloat({ min: 0.01 })
      .withMessage("Amount must be greater than zero")
      .bail()
      .custom((amount) => Math.abs(Number(amount) * 100 - Math.round(Number(amount) * 100)) < 1e-6)
      .withMessage("Amount must use at most two decimal places"),
    body("splitType").isIn(["equal", "custom"]).withMessage("splitType must be 'equal' or 'custom'"),
    body("paidBy").optional().isMongoId().withMessage("paidBy must be a valid user id"),
  ],
  validate,
  createExpense
);
router.get("/:groupId", requireGroupMembership, getGroupExpenses);
router.get("/:groupId/balances", requireGroupMembership, getGroupBalances);
router.get("/:groupId/settlements", requireGroupMembership, getSettlementPlan);

module.exports = router;
