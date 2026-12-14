import { NavLink } from "react-router-dom"
import { useSelector } from "react-redux"
import { selectCurrentUser } from "../../redux/UserSlice"
import { hasPermission } from "../../utils/permissions"

const adminTabs = [
  { to: "/admin/team", label: "Team & Permissions", resource: "roles", action: "manage" },
  { to: "/admin/posts", label: "Posts", resource: "blogs", action: "read" },
  { to: "/admin/courses", label: "Courses", resource: "roles", action: "manage" },
  { to: "/admin/services", label: "Services", resource: "roles", action: "manage" },
]

const AdminNav = () => {
  const user = useSelector(selectCurrentUser)
  const visibleTabs = adminTabs.filter((tab) => hasPermission(user, tab.resource, tab.action))

  return (
    <nav aria-label="Admin sections" className="mb-8 flex flex-wrap gap-2 border-b border-[#d9e2dc]">
      {visibleTabs.map((tab) => (
      <NavLink
        key={tab.to}
        to={tab.to}
        className={({ isActive }) =>
          `border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
            isActive
              ? "border-[#1d6b58] text-[#183f3b]"
              : "border-transparent text-slate-500 hover:text-[#183f3b]"
          }`
        }
      >
        {tab.label}
      </NavLink>
      ))}
    </nav>
  )
}

export default AdminNav
