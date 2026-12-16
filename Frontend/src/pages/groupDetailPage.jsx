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
  const [settlement, setSettlement] = useState({ to: "", amount: "" });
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
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to load this group.");
    } finally { setLoading(false); }
  }, [groupId]);

  useEffect(() => { Promise.resolve().then(loadData); }, [loadData]);

  const handleExpense = async (data) => {
    setExpenseLoading(true);
    try { await createExpense(groupId, data); await loadData(); }
    finally { setExpenseLoading(false); }
  };

  const handleSettlement = async (event) => {
    event.preventDefault();
    if (!settlement.to || Number(settlement.amount) <= 0 || Number(settlement.amount) > maxSettlementAmount) {
      setMessage("Enter an amount within the outstanding balance.");
      return;
    }
    try {
      await createSettlement(groupId, { to: settlement.to, amount: Number(settlement.amount) });
      setSettlement({ to: "", amount: "" });
      setMessage("Settlement recorded.");
      await loadData();
    } catch (error) { setMessage(error.response?.data?.message || "Could not record settlement."); }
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
      await loadData();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not delete this expense.");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login");
    }
  };

  if (loading) return <div className={styles.centerState}>Loading group...</div>;
  if (!group) return <div className={styles.centerState}>{message || "Group not found."}</div>;

  const total = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const userBalance = balances[user?.id] || 0;
  const availableRecipients = group.members.filter((member) => (
    String(member._id) !== String(user?.id) && Number(balances[member._id] || 0) > 0
  ));
  const maxSettlementAmount = settlement.to
    ? Math.min(Math.abs(Math.min(userBalance, 0)), Number(balances[settlement.to] || 0))
    : 0;
  const memberById = Object.fromEntries(group.members.map((member) => [String(member._id), member]));

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <Link to="/dashboard" className={styles.logo}>ExpenseSplit</Link>
        <Link to="/dashboard" className={styles.navItem}>Dashboard</Link>
        <Link to="/groups" className={styles.navItem}>Groups</Link>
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
        {message && <div className={styles.notice}>{message}</div>}

        <section className={styles.stats}>
          <div><span>Total spent</span><strong>{money(total)}</strong></div>
          <div><span>Settled payments</span><strong>{settlements.length}</strong></div>
          <div><span>Your balance</span><strong className={userBalance >= 0 ? styles.textPositive : styles.textNegative}>{money(userBalance)}</strong></div>
        </section>

        <div className={styles.contentGrid}>
          <div className={styles.primaryColumn}>
            <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>ACTIVITY</p><h2>Expenses</h2></div><span>{expenses.length} total</span></div>
              {expenses.length === 0 ? <p className={styles.empty}>No expenses yet. Add the first one below.</p> : <div className={styles.expenses}>{expenses.map((expense) => <article className={styles.expense} key={expense._id}><div className={styles.expenseIcon}>₹</div><div className={styles.expenseInfo}><strong>{expense.description}</strong><span>Paid by {nameOf(expense.paidBy)} · {new Date(expense.createdAt).toLocaleDateString()}</span><small>{expense.splitBetween?.length || 0} people involved · {expense.splitType || "equal"} split</small></div><strong className={styles.expenseAmount}>{money(expense.amount)}</strong>{String(expense.paidBy?._id) === String(user?.id) && <button className={styles.deleteButton} onClick={() => handleDelete(expense._id)} aria-label="Delete expense">×</button>}</article>)}</div>}
            </section>
            <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>NEW ENTRY</p><h2>Add an expense</h2></div></div><ExpenseForm groupMembers={group.members} onSubmit={handleExpense} loading={expenseLoading} currentUserId={user?.id} /></section>
          </div>
          <aside className={styles.secondaryColumn}>
            <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>PEOPLE</p><h2>Members</h2></div><span>{group.members.length}</span></div><div className={styles.members}>{group.members.map((member) => <div className={styles.member} key={member._id}><span className={styles.avatar}>{member.name?.[0]?.toUpperCase()}</span><div><strong>{member.name}</strong><span>{member.email}</span></div><b className={balances[member._id] >= 0 ? styles.textPositive : styles.textNegative}>{money(balances[member._id])}</b></div>)}</div></section>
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
            {availableRecipients.length > 0 && (
              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <div><p className={styles.eyebrow}>PAYMENTS</p><h2>Record settlement</h2></div>
                </div>
                <form className={styles.settlementForm} onSubmit={handleSettlement}>
                  <select
                    value={settlement.to}
                    onChange={(event) => setSettlement({ to: event.target.value, amount: "" })}
                    required
                  >
                    <option value="">Who received payment?</option>
                    {availableRecipients.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name} (up to {money(Math.min(
                          Math.abs(Math.min(userBalance, 0)),
                          Number(balances[member._id] || 0)
                        ))})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0.01"
                    max={maxSettlementAmount || undefined}
                    step="0.01"
                    placeholder="Amount"
                    value={settlement.amount}
                    onChange={(event) => setSettlement({ ...settlement, amount: event.target.value })}
                    required
                  />
                  <button type="submit">Record payment</button>
                </form>
              </section>
            )}
            {settlements.length > 0 && (
              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <div><p className={styles.eyebrow}>PAYMENTS</p><h2>Recent settlements</h2></div>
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
