import { Routes, Route, Navigate, Link } from "react-router-dom";
import { useAuth } from "./context/authcontext";
import LoginPage from "./pages/loginPage";
import HomePage from "./pages/homePage";
import RegisterPage from "./pages/registerPage";
import DashboardPage from "./pages/dashboardPage";
import GroupsPage from "./pages/groupPage";
import GroupDetailPage from "./pages/groupDetailPage";
import ProtectedRoute from "./components/ProtectedRoute";

function NotFoundPage({ isAuthenticated }) {
  return (
    <main className="notFoundPage">
      <div>
        <h1>Page not found</h1>
        <p>The page you’re looking for may have moved or the address may be incorrect.</p>
        <Link to={isAuthenticated ? "/dashboard" : "/"}>{isAuthenticated ? "Go to dashboard" : "Return home"}</Link>
      </div>
    </main>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="appLoading" aria-live="polite">Loading your workspace...</div>;
  }

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <HomePage />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/groups"
        element={
          <ProtectedRoute>
            <GroupsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/groups/:groupId"
        element={
          <ProtectedRoute>
            <GroupDetailPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundPage isAuthenticated={Boolean(user)} />} />
    </Routes>
  );
}

function App() {
  return <AppRoutes />;
}

export default App;