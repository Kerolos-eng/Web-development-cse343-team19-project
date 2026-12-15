import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading, restoreError, restoreSession } =
    useAuth();
  const { pathname, search, hash } = useLocation();

  if (isLoading) return <p role="status">Checking your session…</p>;
  if (restoreError) {
    return (
      <div className="space-y-4">
        <p role="alert">
          We couldn’t check your session. Check your connection and retry.
        </p>
        <button className="button-secondary" onClick={restoreSession}>
          Retry
        </button>
      </div>
    );
  }
  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate
      to="/login"
      state={{ returnTo: pathname + search + hash }}
      replace
    />
  );
}
