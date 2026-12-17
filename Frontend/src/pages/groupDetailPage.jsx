import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authcontext";
import { getGroupById } from "../api/group";
import { createExpense, getGroupBalances, getGroupExpenses, deleteExpense } from "../api/expense";
import { createSettlement, getGroupSettlements, getSettlementSuggestions } from "../api/settlement";
import ExpenseForm from "../components/ExpenseForm";
import { formatCurrency } from "../utils/formatCurrency";
import styles from "../styles/pages/GroupDetailPage.module.css";

const money = formatCurrency;
const nameOf = (person) => person?.name || "Unknown member";

function GroupDetailPage() {
  const { groupId } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [balances, setBalances] = useState({});
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [settlingKey, setSettlingKey] = useState(null);
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [groupRes, expensesRes, balancesRes, settlementsRes, suggestionsRes] = await Promise.all([
        getGroupById(groupId), getGroupExpenses(groupId), getGroupBalances(groupId), getGroupSettlements(groupId), getSettlementSuggestions(groupId),
      ]);
      setGroup(groupRes.data.group);
      setExpenses(expensesRes.data.expenses || []);
      setBalances(balancesRes.data.balances || {});
      setSettlements(settlementsRes.data.settlements || []);
      setSuggestions(suggestionsRes.data.suggestions || []);
      return true;
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to load this group.");
      return false;
    } finally { setLoading(false); }
  }, [groupId]);

  useEffect(() => { Promise.resolve().then(loadData); }, [loadData]);

  const handleExpense = async (data) => {
    setExpenseLoading(true);
    try { await createExpense(groupId, data); await loadData(); }
    finally { setExpenseLoading(false); }
  };

  const handleSettleSuggestion = async (suggestion) => {
    const key = `${suggestion.from}-${suggestion.to}`;
    setSettlingKey(key);
    try {
      await createSettlement(groupId, { to: suggestion.to, amount: suggestion.amount });
      setMessage("Settlement recorded.");
      await loadData();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not record settlement.");
    } finally {
      setSettlingKey(null);
    }
  };

  const handleDelete = async (expenseId) => {
    if (!window.confirm("Delete this expense?")) return;
    try {
      await deleteExpense(expenseId);
      const refreshed = await loadData();
      setMessage(refreshed
        ? "Expense deleted."
        : "Expense deleted, but the latest group details could not be loaded.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not delete this expense.");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch {
      setMessage("Unable to log out. Please check your connection and try again.");
    }
  };

  if (loading) return <div className={styles.centerState} role="status">Loading group...</div>;
  if (!group) return (
    <div className={styles.centerState}>
      <div>
        <p>{message || "Group not found."}</p>
        <Link to="/groups" className={styles.backLink}>Back to groups</Link>
      </div>
    </div>
  );

  const total = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const userBalance = balances[user?.id] || 0;
  const memberById = Object.fromEntries(group.members.map((member) => [String(member._id), member]));

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <Link to="/dashboard" className={styles.logo}>EasySplit</Link>
        <Link to="/dashboard" className={styles.navItem}>Dashboard</Link>
        <Link to="/groups" className={`${styles.navItem} ${styles.navItemActive}`} aria-current="page">Groups</Link>
        <div className={styles.sidebarFooter}>
          <strong>{user?.name}</strong>
          <span>{user?.email}</span>
          <button type="button" className={styles.logoutBtn} onClick={handleLogout}>Log Out</button>
        </div>
      </aside>
      <main className={styles.main}>
        <Link to="/groups" className={styles.backLink}>← All groups</Link>
        <header className={styles.hero}>
          <div><p className={styles.eyebrow}>GROUP WORKSPACE</p><h1>{group.name}</h1><p>{group.members.length} members · {expenses.length} expenses</p></div>
          <div className={`${styles.balancePill} ${userBalance >= 0 ? styles.positive : styles.negative}`}>
            {userBalance >= 0 ? "You are owed" : "You owe"}<strong>{money(Math.abs(userBalance))}</strong>
          </div>
        </header>
        {message && <div className={styles.notice} role="status" aria-live="polite">{message}</div>}

        <section className={styles.stats}>
          <div><span>Total spent</span><strong>{money(total)}</strong></div>
          <div><span>Settled payments</span><strong>{settlements.length}</strong></div>
          <div><span>Your balance</span><strong className={userBalance >= 0 ? styles.textPositive : styles.textNegative}>{money(userBalance)}</strong></div>
        </section>

        <div className={styles.contentGrid}>
          <div className={styles.primaryColumn}>
            <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>ACTIVITY</p><h2>Expenses</h2></div><span>{expenses.length} total</span></div>
              {expenses.length === 0 ? <p className={styles.empty}>No expenses yet. Add the first one below.</p> : <div className={styles.expenses}>{expenses.map((expense) => <article className={styles.expense} key={expense._id}><div className={styles.expenseIcon} aria-hidden="true">₹</div><div className={styles.expenseInfo}><strong>{expense.description}</strong><span>Paid by {nameOf(expense.paidBy)} · {new Date(expense.createdAt).toLocaleDateString("en-IN")}</span><small>{expense.splitBetween?.length || 0} people involved · {expense.splitType || "equal"} split</small></div><strong className={styles.expenseAmount}>{money(expense.amount)}</strong>{String(expense.paidBy?._id) === String(user?.id) && <button type="button" className={styles.deleteButton} onClick={() => handleDelete(expense._id)} aria-label={`Delete ${expense.description}`}>×</button>}</article>)}</div>}
            </section>
            <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>NEW ENTRY</p><h2>Add an expense</h2></div></div><ExpenseForm groupMembers={group.members} onSubmit={handleExpense} loading={expenseLoading} currentUserId={user?.id} /></section>
          </div>
          <aside className={styles.secondaryColumn}>
            <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>PEOPLE</p><h2>Members</h2></div><span>{group.members.length}</span></div><div className={styles.members}>{group.members.map((member) => {
              const balance = Number(balances[member._id] || 0);
              return <div className={styles.member} key={member._id}><span className={styles.avatar} aria-hidden="true">{member.name?.[0]?.toUpperCase() || "?"}</span><div><strong>{member.name}</strong><span>{member.email}</span></div><b className={balance >= 0 ? styles.textPositive : styles.textNegative}>{money(balance)}</b></div>;
            })}</div></section>
            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div><p className={styles.eyebrow}>SMART SETTLE-UP</p><h2>Suggested settlements</h2></div>
                <span>{suggestions.length}</span>
              </div>
              {suggestions.length === 0 ? (
                <p className={styles.empty}>Everyone is settled up.</p>
              ) : (
                <div className={styles.suggestions}>
                  {suggestions.map((suggestion) => {
                    const key = `${suggestion.from}-${suggestion.to}`;
                    const isMine = String(suggestion.from) === String(user?.id);
                    return (
                      <div className={styles.suggestionItem} key={key}>
                        <span>{nameOf(memberById[suggestion.from])} → {nameOf(memberById[suggestion.to])}</span>
                        <strong>{money(suggestion.amount)}</strong>
                        {isMine && (
                          <button
                            type="button"
                            className={styles.settleBtn}
                            disabled={settlingKey === key}
                            onClick={() => handleSettleSuggestion(suggestion)}
                          >
                            {settlingKey === key ? "Settling..." : "Mark as paid"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            {settlements.length > 0 && (
              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <div><p className={styles.eyebrow}>SETTLEMENT HISTORY</p><h2>Recent settlements</h2></div>
                </div>
                <div className={styles.settlements}>
                  {settlements.slice(0, 4).map((item) => (
                    <p key={item._id}>
                      <span>{nameOf(item.from)} → {nameOf(item.to)}</span>
                      <strong>{money(item.amount)}</strong>
                    </p>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}

export default GroupDetailPage;
