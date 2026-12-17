import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authcontext";
import { getMyGroups } from "../api/group";
import { getGroupBalances } from "../api/expense";
import { getUserSettlements } from "../api/settlement";
import { formatCurrency } from "../utils/formatCurrency";
import styles from "../styles/pages/DashboardPage.module.css";

function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [stats, setStats] = useState({
    totalGroups: 0,
    youAreOwed: 0,
    youOwe: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchDashboardData = useCallback(async () => {
    try {
      setErrorMessage("");
      const [groupsRes, settlementsRes] = await Promise.all([getMyGroups(), getUserSettlements()]);
      const myGroups = groupsRes.data.groups || [];

      setGroups(myGroups);
      setSettlements(settlementsRes.data.settlements || []);

      // Sum this user's net balance across every group they belong to.
      const balancesByGroup = await Promise.all(
        myGroups.map((group) => getGroupBalances(group._id))
      );

      let youOwe = 0;
      let youAreOwed = 0;
      balancesByGroup.forEach(({ data }) => {
        const balance = data.balances?.[user?.id] || 0;
        if (balance > 0) youAreOwed += balance;
        else youOwe += Math.abs(balance);
      });

      setStats({
        totalGroups: myGroups.length,
        youAreOwed,
        youOwe,
      });
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Unable to load your dashboard. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    Promise.resolve().then(fetchDashboardData);
  }, [fetchDashboardData]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch {
      setErrorMessage("Unable to log out. Please check your connection and try again.");
    }
  };

  if (!user) {
    return <div className={styles.loadingScreen}>Loading...</div>;
  }

  const initials = user.name
    ?.split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>EasySplit</div>

        <Link to="/dashboard" className={`${styles.navItem} ${styles.navItemActive}`} aria-current="page">
          Dashboard
        </Link>
        <Link to="/groups" className={styles.navItem}>
          Groups
        </Link>

        <div className={styles.sidebarFooter}>
          <div className={styles.userCard}>
            <div className={styles.avatar}>{initials}</div>
            <div>
              <div className={styles.userName}>{user.name}</div>
              <div className={styles.userEmail}>{user.email}</div>
            </div>
          </div>
          <button type="button" className={styles.btnLogout} onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.pageHeader}>
          <h2 className={styles.pageTitle}>
            Welcome back, {user.name?.split(" ")[0]}
          </h2>
          <p className={styles.pageSubtitle}>Here's your expense overview</p>
        </div>
        {errorMessage && <p className={styles.errorBanner} role="alert">{errorMessage}</p>}

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <p className={styles.statLabel}>Total Groups</p>
            <p className={styles.statValue}>{stats.totalGroups}</p>
          </div>
          <div className={styles.statCard}>
            <p className={styles.statLabel}>You Are Owed</p>
            <p className={`${styles.statValue} ${styles.statValuePositive}`}>
              {formatCurrency(stats.youAreOwed)}
            </p>
          </div>
          <div className={styles.statCard}>
            <p className={styles.statLabel}>You Owe</p>
            <p className={`${styles.statValue} ${styles.statValueNegative}`}>
              {formatCurrency(stats.youOwe)}
            </p>
          </div>
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Your Groups</h3>
          {loading ? (
            <p className={styles.loadingState} role="status">Loading your groups…</p>
          ) : groups.length > 0 ? (
            <div className={styles.groupsList}>
              {groups.map((group) => (
                <Link
                  key={group._id}
                  to={`/groups/${group._id}`}
                  className={styles.groupCard}
                >
                  <div className={styles.groupName}>{group.name}</div>
                  <div className={styles.groupMembers}>
                    {group.members?.length || 0} members
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className={styles.emptyState}>
              No groups yet.{" "}
              <Link to="/groups" className={styles.link}>
                Create one
              </Link>
            </p>
          )}
        </div>

        {settlements.length > 0 && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Recent Settlements</h3>
            <div className={styles.settlementsList}>
              {settlements.slice(0, 5).map((settlement) => (
                <div key={settlement._id} className={styles.settlementCard}>
                  <span>
                    {settlement.from?.name} paid {settlement.to?.name}
                  </span>
                  <span className={styles.amount}>{formatCurrency(settlement.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default DashboardPage;