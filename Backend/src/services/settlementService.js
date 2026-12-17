const validateSettlementAmount = ({ senderBalanceCents, recipientBalanceCents, amountCents }) => {
  if (senderBalanceCents >= 0 || recipientBalanceCents <= 0) {
    const error = new Error("A settlement can only be recorded from a member who owes to one who is owed");
    error.statusCode = 400;
    throw error;
  }

  if (amountCents > Math.min(-senderBalanceCents, recipientBalanceCents)) {
    const error = new Error("Settlement amount cannot exceed the amount owed to this member");
    error.statusCode = 400;
    throw error;
  }
};

module.exports = { validateSettlementAmount };
