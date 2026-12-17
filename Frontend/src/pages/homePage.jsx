import { Link } from "react-router-dom";
import styles from "../styles/pages/Homepage.module.css";

function HomePage() {
  return (
    <div className={styles.page}>
      <nav className={styles.nav} aria-label="Main navigation">
        <Link to="/" className={styles.logo}>
          EasySplit
        </Link>
        <div className={styles.navLinks}>
          <Link to="/login" className={styles.btnGhost}>
            Log In
          </Link>
          <Link to="/register" className={styles.btnSolid}>
            Sign Up
          </Link>
        </div>
      </nav>

      <main>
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

        <section className={styles.featuresGrid} aria-label="EasySplit features">
          <article className={styles.featureCard}>
            <div className={styles.featureIcon} aria-hidden="true">💰</div>
            <h2 className={styles.featureTitle}>Track Every Expense</h2>
            <p className={styles.featureText}>
              Log shared costs with equal or custom splits, all tied to your
              group.
            </p>
          </article>
          <article className={styles.featureCard}>
            <div className={styles.featureIcon} aria-hidden="true">⚖️</div>
            <h2 className={styles.featureTitle}>Smart Settlements</h2>
            <p className={styles.featureText}>
              Our algorithm reduces every debt to the minimum number of
              payments needed.
            </p>
          </article>
          <article className={styles.featureCard}>
            <div className={styles.featureIcon} aria-hidden="true">👥</div>
            <h2 className={styles.featureTitle}>Group Balances</h2>
            <p className={styles.featureText}>
              See exactly who owes what, updated in real time as expenses come
              in.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}

export default HomePage;