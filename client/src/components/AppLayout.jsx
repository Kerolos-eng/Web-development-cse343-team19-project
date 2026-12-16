import { useEffect, useRef } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Avatar from "./Avatar";
import SearchBox from "./SearchBox";

function MainNavigation({ user }) {
  return (
    <nav aria-label="Main navigation" className="space-y-0.5">
      <NavLink end to="/" className="side-link">
        <span aria-hidden="true" className="side-symbol">
          ⌂
        </span>
        Home
      </NavLink>
      <NavLink to="/communities/new" className="side-link">
        <span aria-hidden="true" className="side-symbol">
          +
        </span>
        Create community
      </NavLink>
      {user && (
        <NavLink to={`/user/${user.username}`} className="side-link">
          <Avatar username={user.username} avatarUrl={user.avatarUrl} compact />
          My profile
        </NavLink>
      )}
    </nav>
  );
}

export default function AppLayout() {
  const { user, isLoading, logout } = useAuth();
  const accountMenu = useRef(null);
  const mobileNav = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const authPage = pathname === "/login" || pathname === "/register";

  useEffect(() => {
    for (const menu of [accountMenu.current, mobileNav.current]) {
      if (menu) menu.open = false;
    }
  }, [pathname]);

  useEffect(() => {
    function closeOutside(event) {
      for (const menu of [accountMenu.current, mobileNav.current]) {
        if (menu && !menu.contains(event.target)) menu.open = false;
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  function closeOnEscape(event) {
    const menu = event.currentTarget;
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  }

  function signOut() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-40 focus:bg-white focus:p-3"
      >
        Skip to content
      </a>
      <header className="topbar">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {!authPage && (
            <details
              ref={mobileNav}
              className="lg:hidden"
              onKeyDown={closeOnEscape}
            >
              <summary aria-label="Open navigation" className="icon-button">
                <span className="hamburger" aria-hidden="true" />
              </summary>
              <div
                className="mobile-navigation"
                onClick={(event) => {
                  if (event.target.closest("a")) mobileNav.current.open = false;
                }}
              >
                <MainNavigation user={user} />
              </div>
            </details>
          )}
          <Link
            to="/"
            aria-label="Threadline home"
            className="flex items-center gap-2 font-bold tracking-tight text-brand"
          >
            <span aria-hidden="true" className="thread-mark max-[359px]:hidden">
              <i />
              <i />
            </span>
            <span className="text-lg max-sm:hidden sm:text-[1.45rem]">
              Threadline
            </span>
          </Link>
        </div>
        {!authPage && <SearchBox />}
        {user ? (
          <details
            ref={accountMenu}
            className="relative"
            onKeyDown={closeOnEscape}
          >
            <summary aria-label="Account menu" className="icon-button">
              <Avatar username={user.username} avatarUrl={user.avatarUrl} />
            </summary>
            <nav
              aria-label="Account"
              className="account-menu"
              onClick={(event) => {
                if (event.target.closest("a")) accountMenu.current.open = false;
              }}
            >
              <Link
                className="menu-item flex items-center gap-3"
                to={`/user/${user.username}`}
              >
                <Avatar username={user.username} avatarUrl={user.avatarUrl} />
                <span>
                  <span className="block">My profile</span>
                  <span className="block break-all text-xs font-normal text-muted">
                    u/{user.username}
                  </span>
                </span>
              </Link>
              <Link className="menu-item" to="/settings/profile">
                Edit profile
              </Link>
              <div className="my-1 border-t border-sand" />
              <button type="button" className="menu-item" onClick={signOut}>
                Log out
              </button>
            </nav>
          </details>
        ) : (
          !isLoading &&
          !authPage && (
            <nav
              aria-label="Account"
              className="flex shrink-0 items-center gap-1 sm:gap-2"
            >
              <Link
                className="button-secondary border-0 bg-cream max-sm:hidden"
                to="/register"
              >
                Sign up
              </Link>
              <Link className="button-primary" to="/login">
                Log in
              </Link>
            </nav>
          )
        )}
      </header>
      <div className={authPage ? "auth-shell" : "threadline-shell"}>
        {!authPage && (
          <aside className="desktop-navigation">
            <MainNavigation user={user} />
          </aside>
        )}
        <main
          id="main-content"
          tabIndex={-1}
          className={authPage ? "auth-main" : "threadline-main"}
        >
          <Outlet />
        </main>
      </div>
    </>
  );
}
