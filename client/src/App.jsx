import { Link, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./hooks/useAuth";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProfilePage from "./pages/ProfilePage";
import EditProfilePage from "./pages/EditProfilePage";
import CommunityPage from "./pages/CommunityPage";
import CreateCommunityPage from "./pages/CreateCommunityPage";
<<<<<<< HEAD
import ManageCommunitiesPage from "./pages/ManageCommunitiesPage";
=======
import SearchPage from "./pages/SearchPage";
>>>>>>> origin/main

function HomePage() {
  const { user, isLoading } = useAuth();
  const { state } = useLocation();

  return (
    <section className="panel max-w-3xl p-6 sm:p-10">
      {state?.notice && (
        <p role="status" className="notice-success mb-4">
          {state.notice}
        </p>
      )}
      <h1 className="page-heading">Welcome to Threadline</h1>
      <p className="mt-3 text-muted">
        Your profile is where others can find your posts and comments.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {user && (
          <Link className="button-primary" to={`/user/${user.username}`}>
            View my profile
          </Link>
        )}
        {user && (
          <Link className="button-secondary" to="/communities/new">
            Create community
          </Link>
        )}
        {!isLoading && !user && (
          <>
            <Link className="button-primary" to="/register">
              Create account
            </Link>
            <Link className="button-secondary" to="/login">
              Log in
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section className="panel max-w-3xl p-6 sm:p-10">
      <h1 className="page-heading">Page not found</h1>
      <Link className="button-secondary mt-5" to="/">
        Go home
      </Link>
    </section>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="user/:username" element={<ProfilePage />} />
          <Route path="communities" element={<ManageCommunitiesPage />} />
          <Route path="r/:name" element={<CommunityPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="settings/profile" element={<EditProfilePage />} />
            <Route path="communities/new" element={<CreateCommunityPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
