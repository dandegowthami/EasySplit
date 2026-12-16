const express = require("express");
const { body } = require("express-validator");
const { protect } = require("../middlewares/authmiddleware");
const validate = require("../middlewares/validatemiddleware");
const { requireGroupMembership } = require("../middlewares/groupMembership");
const { recordSettlement, getGroupSettlements, getUserSettlements } = require("../controllers/settlementcontroller");

const router = express.Router();

router.use(protect);

router.get("/user", getUserSettlements);

router.post(
  "/:groupId",
  requireGroupMembership,
  [
    body("to").isMongoId().withMessage("A valid recipient is required"),
    body("amount")
      .isFloat({ min: 0.01 })
      .withMessage("Amount must be greater than zero")
      .bail()
      .custom((amount) => Math.abs(Number(amount) * 100 - Math.round(Number(amount) * 100)) < 1e-6)
      .withMessage("Amount must use at most two decimal places"),
  ],
  validate,
  recordSettlement
);
router.get("/:groupId", requireGroupMembership, getGroupSettlements);

module.exports = router;
