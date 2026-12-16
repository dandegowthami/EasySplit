import { Link } from "react-router-dom";
import styles from "../styles/pages/HomePage.module.css";

function HomePage() {
  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <div className={styles.logo}>ExpenseSplit</div>
        <div className={styles.navLinks}>
          <Link to="/login" className={styles.btnGhost}>
            Log In
          </Link>
          <Link to="/register" className={styles.btnSolid}>
            Sign Up
          </Link>
        </div>
      </nav>

      <section className={styles.hero}>
        <h1 className={styles.heroTitle}>
          Split expenses fairly.{" "}
          <span className={styles.heroHighlight}>Settle up instantly.</span>
        </h1>
        <p className={styles.heroSubtitle}>
          Track shared costs with friends and roommates. We calculate the
          simplest way to settle every debt — no spreadsheets, no confusion.
        </p>
        <div className={styles.heroActions}>
          <Link to="/register" className={styles.btnLargePrimary}>
            Get Started Free
          </Link>
          <Link to="/login" className={styles.btnLargeSecondary}>
            Log In
          </Link>
        </div>
      </section>

      <div className={styles.featuresGrid}>
        <div className={styles.featureCard}>
          <div className={styles.featureIcon}>💰</div>
          <h3 className={styles.featureTitle}>Track Every Expense</h3>
          <p className={styles.featureText}>
            Log shared costs with equal or custom splits, all tied to your
            group.
          </p>
        </div>
        <div className={styles.featureCard}>
          <div className={styles.featureIcon}>⚖️</div>
          <h3 className={styles.featureTitle}>Smart Settlements</h3>
          <p className={styles.featureText}>
            Our algorithm reduces every debt to the minimum number of
            payments needed.
          </p>
        </div>
        <div className={styles.featureCard}>
          <div className={styles.featureIcon}>👥</div>
          <h3 className={styles.featureTitle}>Group Balances</h3>
          <p className={styles.featureText}>
            See exactly who owes what, updated in real time as expenses come
            in.
          </p>
        </div>
      </div>
    </div>
  );
}

export default HomePage;