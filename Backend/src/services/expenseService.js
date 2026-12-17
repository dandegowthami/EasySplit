const toCents = (amount, fieldName = "Amount") => {
  if (
    (typeof amount !== "number" && typeof amount !== "string") ||
    (typeof amount === "string" && amount.trim() === "")
  ) {
    const error = new Error(`${fieldName} must be a valid amount with at most two decimal places`);
    error.statusCode = 400;
    throw error;
  }

  const numericAmount = Number(amount);
  const cents = Math.round(numericAmount * 100);

  if (
    !Number.isFinite(numericAmount) ||
    numericAmount < 0 ||
    Math.abs(numericAmount * 100 - cents) > 1e-6
  ) {
    const error = new Error(`${fieldName} must be a valid amount with at most two decimal places`);
    error.statusCode = 400;
    throw error;
  }

  return cents;
};

const createExpenseSplits = ({ amount, splitType, customSplits, memberIds }) => {
  const totalCents = toCents(amount);

  if (totalCents < 1) {
    const error = new Error("Amount must be greater than zero");
    error.statusCode = 400;
    throw error;
  }

  if (!memberIds.length) {
    const error = new Error("Expenses require at least one group member");
    error.statusCode = 400;
    throw error;
  }

  if (splitType === "equal") {
    const baseShare = Math.floor(totalCents / memberIds.length);
    let remainingCents = totalCents % memberIds.length;

    return memberIds.map((user) => {
      const shareCents = baseShare + (remainingCents > 0 ? 1 : 0);
      remainingCents -= remainingCents > 0 ? 1 : 0;
      return { user, share: shareCents / 100 };
    });
  }

  if (splitType !== "custom") {
    const error = new Error("splitType must be 'equal' or 'custom'");
    error.statusCode = 400;
    throw error;
  }

  if (!Array.isArray(customSplits) || customSplits.length === 0) {
    const error = new Error("customSplits array is required for custom split type");
    error.statusCode = 400;
    throw error;
  }

  const seenUsers = new Set();
  const normalizedSplits = customSplits.map((split) => {
    const user = split?.user?.toString();
    if (!user || !memberIds.includes(user)) {
      const error = new Error("Each custom split must reference a group member");
      error.statusCode = 400;
      throw error;
    }

    if (seenUsers.has(user)) {
      const error = new Error("A member can only appear once in custom splits");
      error.statusCode = 400;
      throw error;
    }
    seenUsers.add(user);

    return {
      user,
      share: toCents(split.share, "Each share") / 100,
    };
  });

  const splitCents = normalizedSplits.reduce((sum, split) => sum + toCents(split.share), 0);
  if (splitCents !== totalCents) {
    const error = new Error("Custom split shares must add up to the total amount");
    error.statusCode = 400;
    throw error;
  }

  return normalizedSplits;
};

module.exports = { toCents, createExpenseSplits };
