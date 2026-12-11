import { useState } from "react"
import { Link, NavLink } from "react-router-dom"
import { useSelector } from "react-redux"
import { selectCurrentUser } from "../redux/UserSlice"
import { hasPermission } from "../utils/permissions"

const links = [
  { label: "Home", to: "/" },
  { label: "Blogs", to: "/blogs" },
  { label: "Courses", to: "/courses" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
]

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "light")
  const user = useSelector(selectCurrentUser)
  const actionTo = user ? "/dashboard" : "/signup"
  const actionLabel = user ? "Dashboard" : "Join the community"
  const userAdmin = hasPermission(user, "users", "read")
  const navLinks = [
    ...links,
    ...(user ? [{ label: "My courses", to: "/my-courses" }] : []),
    ...(userAdmin ? [{ label: "Manage users", to: "/admin/users" }] : []),
  ]

  const closeMenu = () => setMenuOpen(false)
  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark"
    document.documentElement.dataset.theme = nextTheme
    localStorage.setItem("website-theme", nextTheme)
    setTheme(nextTheme)
  }

  return (
    <header className="sticky top-0 z-50 px-4 pt-4 sm:px-6">
      <nav
        aria-label="Main navigation"
        className="navbar-shell mx-auto max-w-6xl rounded-2xl border border-white/70 bg-white/90 px-5 shadow-[0_12px_40px_-24px_rgba(15,48,53,0.35)] backdrop-blur-xl sm:px-7"
      >
        <div className="flex h-[4.5rem] items-center justify-between">
          <Link
            to="/"
            className="group flex items-center"
            onClick={closeMenu}
          >
            <span
              className="text-xl font-extrabold tracking-[-0.04em] text-brand-primary transition-transform group-hover:-translate-y-0.5 sm:text-2xl"
              aria-label="Maalmo"
            >
              Maal<span className="text-brand-secondary">mo</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                end={link.to === "/"}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-sky/35 text-brand-primary"
                    : "text-slate-600 hover:bg-brand-sky/25 hover:text-brand-primary"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden md:block">
            <Link
              to={actionTo}
              className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[0_10px_20px_-10px_rgba(8,98,136,0.5)] transition-all hover:-translate-y-0.5 hover:bg-brand-secondary hover:shadow-[0_10px_20px_-10px_rgba(8,98,136,0.6)]"
            >
              {actionLabel}
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="size-4"
              >
                <path
                  d="M4.5 10h11m0 0-4.5-4.5M15.5 10 11 14.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex size-10 items-center justify-center rounded-xl text-brand-primary transition-colors hover:bg-brand-sky/25"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            aria-pressed={theme === "dark"}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
                <path d="M20.2 15.4A8.3 8.3 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-xl text-brand-primary transition-colors hover:bg-brand-sky/25 md:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="size-6"
              >
                <path
                  d="m6 6 12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="size-6"
              >
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>

        <div
          id="mobile-navigation"
          inert={!menuOpen}
          className={`grid transition-[grid-template-rows,opacity,padding] duration-300 ease-out md:hidden ${
            menuOpen
              ? "grid-rows-[1fr] border-t border-slate-100 pb-4 opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="flex flex-col gap-1 pt-3">
              {navLinks.map((link) => (
                <NavLink
                  key={link.label}
                  to={link.to}
                  end={link.to === "/"}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-brand-sky/35 text-brand-primary"
                        : "text-slate-600 hover:bg-brand-sky/25 hover:text-brand-primary"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <Link
                to={actionTo}
                onClick={closeMenu}
                className="mt-2 inline-flex items-center justify-center rounded-xl bg-brand-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary"
              >
                {actionLabel}
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
