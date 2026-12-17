import { useState } from "react";
import styles from "../styles/ExpenseForm.module.css";
import { formatCurrency } from "../utils/formatCurrency";

function ExpenseForm({ groupMembers, onSubmit, loading, currentUserId }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(currentUserId || groupMembers[0]?._id || "");
  const [splitType, setSplitType] = useState("equal");
  const [customSplits, setCustomSplits] = useState([]);
  const [error, setError] = useState("");

  const totalCents = Number.isFinite(Number(amount)) ? Math.round(Number(amount) * 100) : 0;
  const shares = groupMembers.map((member) => {
    const rawShare = customSplits.find((split) => split.user === member._id)?.share ?? "";
    const numericShare = Number(rawShare);
    const shareCents = Number.isFinite(numericShare) ? Math.round(numericShare * 100) : 0;

    return {
      user: member._id,
      rawShare,
      shareCents,
      valid: rawShare !== "" &&
        Number.isFinite(numericShare) &&
        numericShare >= 0 &&
        Math.abs(numericShare * 100 - shareCents) < 1e-6,
    };
  });
  const allocatedCents = shares.reduce((sum, share) => sum + share.shareCents, 0);
  const remainingCents = totalCents - allocatedCents;
  const allSharesValid = shares.length > 0 && shares.every((share) => share.valid);
  const sharesBalanced = totalCents > 0 && allSharesValid && remainingCents === 0;
  const allocationProgress = totalCents > 0
    ? Math.min(100, Math.max(0, (allocatedCents / totalCents) * 100))
    : 0;

  const selectSplitType = (type) => {
    setSplitType(type);
    if (type === "custom" && customSplits.length === 0) {
      setCustomSplits(groupMembers.map((member) => ({ user: member._id, share: "0.00" })));
    }
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!description.trim() || !amount || parseFloat(amount) <= 0 || !paidBy) {
      setError("Please fill in all fields correctly");
      return;
    }

    try {
      const payload = {
        description: description.trim(),
        amount: parseFloat(amount),
        splitType,
        paidBy,
      };

      if (splitType === "custom") {
        if (!allSharesValid) {
          setError("Enter a valid share for every member using up to two decimal places.");
          return;
        }
        if (remainingCents !== 0) {
          setError(`Shares must add up to ${formatCurrency(Number(amount))}.`);
          return;
        }
        payload.customSplits = shares.map((share) => ({
          user: share.user,
          share: Number(share.rawShare),
        }));
      }

      await onSubmit(payload);
      setDescription("");
      setAmount("");
      setSplitType("equal");
      setCustomSplits([]);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add expense");
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <p className={styles.formIntro}>Add the total amount, then choose how it should be shared across the group.</p>
      {error && <div className={styles.error} role="alert" aria-live="polite">{error}</div>}

      <div className={styles.formGroup}>
        <label htmlFor="description">Description</label>
        <input
          id="description"
          type="text"
          maxLength={100}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g., Dinner"
          required
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="amount">Total amount (₹)</label>
        <input
          id="amount"
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError("");
          }}
          placeholder="0.00"
          required
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="paidBy">Paid by</label>
        <select
          id="paidBy"
          value={paidBy}
          onChange={(e) => setPaidBy(e.target.value)}
          required
        >
          {groupMembers.map((member) => (
            <option key={member._id} value={member._id}>
              {member._id === currentUserId ? `${member.name} (you)` : member.name}
            </option>
          ))}
        </select>
      </div>

      <div className={`${styles.splitEditor} ${splitType === "custom" ? styles.splitEditorCustom : ""}`}>
        <fieldset className={styles.formGroup}>
          <legend className={styles.fieldLabel}>How should this be split?</legend>
          <div className={styles.splitMethods}>
            <label className={`${styles.splitMethod} ${splitType === "equal" ? styles.splitMethodActive : ""}`}>
              <input
                type="radio"
                name="splitType"
                value="equal"
                checked={splitType === "equal"}
                onChange={() => selectSplitType("equal")}
              />
              <span>
                <strong>Split equally</strong>
                <small>Divide evenly; leftover paise are shared fairly</small>
              </span>
            </label>
            <label className={`${styles.splitMethod} ${splitType === "custom" ? styles.splitMethodActive : ""}`}>
              <input
                type="radio"
                name="splitType"
                value="custom"
                checked={splitType === "custom"}
                onChange={() => selectSplitType("custom")}
              />
              <span>
                <strong>Custom amounts</strong>
                <small>Enter the exact amount each person owes</small>
              </span>
            </label>
          </div>
        </fieldset>

        {splitType === "custom" && (
          <section className={styles.customPanel} aria-labelledby="custom-split-title">
            <div className={styles.customHeader}>
              <span className={styles.stepLabel}>CUSTOM SPLIT</span>
              <h4 id="custom-split-title">Enter each person’s share</h4>
              <p id="custom-split-instructions">
                Amounts are in rupees. Keep ₹0.00 for anyone not sharing this expense.
                Shares assigned must equal the expense total.
              </p>
            </div>

            <div className={styles.allocationSummary} aria-live="polite">
              <div className={styles.allocationAmounts}>
                <span>Expense total <strong>{formatCurrency(totalCents / 100)}</strong></span>
                <span>Shares assigned <strong>{formatCurrency(allocatedCents / 100)}</strong></span>
                <span className={remainingCents < 0 ? styles.overAmount : ""}>
                  {remainingCents < 0 ? "Over by" : "Still to assign"}
                  <strong>{formatCurrency(Math.abs(remainingCents) / 100)}</strong>
                </span>
              </div>
              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-label="Custom split amount assigned"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(allocationProgress)}
                aria-valuetext={`${formatCurrency(allocatedCents / 100)} assigned of ${formatCurrency(totalCents / 100)}`}
              >
                <span
                  className={`${styles.progressFill} ${remainingCents < 0 ? styles.progressOver : ""}`}
                  style={{ width: `${allocationProgress}%` }}
                />
              </div>
              <p className={sharesBalanced ? styles.balancedMessage : styles.allocationHint}>
                {sharesBalanced
                  ? "Shares match the expense total."
                  : totalCents <= 0
                  ? "Enter the total amount above to see what remains."
                  : !allSharesValid
                    ? "Enter a valid amount for each person."
                    : remainingCents > 0
                      ? `${formatCurrency(remainingCents / 100)} still needs to be assigned.`
                      : `${formatCurrency(Math.abs(remainingCents) / 100)} is over the expense total.`}
              </p>
            </div>

            <div className={styles.shareList}>
              {groupMembers.map((member) => {
                const share = shares.find((item) => item.user === member._id);
                return (
                  <label className={styles.shareRow} key={member._id}>
                  <span className={styles.memberIdentity}>
                    <span className={styles.memberAvatar} aria-hidden="true">
                      {member.name?.[0]?.toUpperCase() || "?"}
                    </span>
                    <span className={styles.memberName}>
                      {member.name}
                      {String(member._id) === String(currentUserId) && <small>You</small>}
                    </span>
                  </span>
                  <span className={styles.shareInput}>
                    <span aria-hidden="true">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      aria-label={`${member.name}'s share in rupees`}
                      aria-describedby="custom-split-instructions"
                      placeholder="0.00"
                      value={share?.rawShare ?? ""}
                      onChange={(event) => {
                        setCustomSplits((splits) => [
                          ...splits.filter((item) => item.user !== member._id),
                          { user: member._id, share: event.target.value },
                        ]);
                        setError("");
                      }}
                    />
                  </span>
                  </label>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <button type="submit" className={styles.submitBtn} disabled={loading}>
        {loading ? "Adding..." : "Add Expense"}
      </button>
    </form>
  );
}

export default ExpenseForm;
