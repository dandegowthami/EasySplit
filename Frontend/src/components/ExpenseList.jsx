import styles from "../styles/ExpenseList.module.css";
import { formatCurrency } from "../utils/formatCurrency";

function ExpenseList({ expenses, loading, onDelete }) {
  if (loading) return <p className={styles.loading}>Loading expenses...</p>;

  if (!expenses || expenses.length === 0) {
    return <p className={styles.empty}>No expenses yet</p>;
  }

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className={styles.expenseList}>
      <h3 className={styles.title}>Expenses</h3>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Description</th>
            <th>Amount</th>
            <th>Split Type</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => (
            <tr key={expense._id}>
              <td>{expense.description}</td>
              <td className={styles.amount}>{formatCurrency(expense.amount)}</td>
              <td>{expense.splitType || "equal"}</td>
              <td>{formatDate(expense.createdAt)}</td>
              <td className={styles.actions}>
                <button
                  className={styles.deleteBtn}
                  onClick={() => onDelete(expense._id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ExpenseList;
