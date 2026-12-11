import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { useSelector } from "react-redux"
import {
  LuCrown as FiAward,
  LuCheck as FiCheck,
  LuChevronLeft as FiChevronLeft,
  LuChevronRight as FiChevronRight,
  LuClock3 as FiClock,
  LuCopy as FiCopy,
  LuPencil as FiEdit3,
  LuEye as FiEye,
  LuListFilter as FiFilter,
  LuLockKeyhole as FiLock,
  LuMail as FiMail,
  LuPlus as FiPlus,
  LuRefreshCw as FiRefreshCw,
  LuSearch as FiSearch,
  LuShieldCheck as FiShield,
  LuTrash2 as FiTrash2,
  LuUsers as FiUsers,
  LuX as FiX,
} from "react-icons/lu"
import { normalizeRole } from "../../utils/permissions"
import { selectCurrentUser } from "../../redux/UserSlice"
import AdminNav from "./AdminNav"

const pageSize = 8
const roleIcons = { owner: FiAward, editor: FiEdit3, viewer: FiEye }
const roleStyles = {
  owner: {
    icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    border: "border-emerald-200 dark:border-emerald-900",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  editor: {
    icon: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    border: "border-blue-200 dark:border-blue-900",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  },
  viewer: {
    icon: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    border: "border-slate-200 dark:border-slate-700",
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
}
const permissionGroups = [
  { resource: "users", label: "User Management" },
  { resource: "blogs", label: "Blog Management" },
  { resource: "courses", label: "Course Management" },
  { resource: "media", label: "Media Library" },
  { resource: "analytics", label: "Analytics" },
  { resource: "settings", label: "Website Settings" },
  { resource: "payments", label: "Payment Management" },
  { resource: "integrations", label: "Integrations" },
  { resource: "reports", label: "Reports" },
  { resource: "roles", label: "Roles & Access" },
  { resource: "security", label: "Security" },
  { resource: "ownership", label: "Ownership" },
]
const actionLabels = {
  read: "View",
  create: "Create",
  update: "Edit",
  delete: "Delete",
  publish: "Publish",
  manage: "Manage",
}
const roleLabels = { owner: "Owner", editor: "Editor", viewer: "Viewer" }

const permissionKey = ({ resource, action }) => `${resource}:${action}`
const permissionSet = (permissions = []) => new Set(permissions.map(permissionKey))
const formatDate = (date) => date
  ? new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(date))
  : "—"

const readResponse = async (response) => {
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || "The request could not be completed.")
  return result
}

const Modal = ({ title, description, onClose, children, footer }) => (
  <div
    className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-5"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:rounded-3xl"
    >
      <header className="flex shrink-0 items-start justify-between gap-5 border-b border-slate-100 px-5 py-5 dark:border-slate-800 sm:px-7">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{title}</h2>
          {description && <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <FiX aria-hidden="true" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 dark:text-slate-200 sm:px-7">
        {children}
      </div>
      {footer && (
        <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-100 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-7">
          {footer}
        </footer>
      )}
    </section>
  </div>
)

const PermissionGrid = ({
  catalog,
  groups = permissionGroups,
  selected,
  onToggle,
  editable,
}) => (
  <div className="grid gap-3 sm:grid-cols-2">
    {groups.map(({ resource, label }) => {
      const actions = catalog?.[resource] || []
      if (!actions.length) return null

      return (
        <section key={resource} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">{label}</h3>
          <div className="space-y-2">
            {actions.map((action) => {
              const key = `${resource}:${action}`
              const allowed = editable?.has(key) ?? true
              const checked = selected.has(key)
              return (
                <label key={key} className={`flex items-center justify-between gap-3 text-sm ${allowed ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}>
                  <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    {!allowed && <FiLock aria-hidden="true" className="size-3.5" />}
                    {actionLabels[action] || action}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!allowed}
                    onChange={() => onToggle(key)}
                    className="size-4 accent-emerald-700"
                  />
                </label>
              )
            })}
          </div>
        </section>
      )
    })}
  </div>
)

const Team = () => {
  const currentUser = useSelector(selectCurrentUser)
  const [config, setConfig] = useState(null)
  const [members, setMembers] = useState([])
  const [invitations, setInvitations] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)
  const [dialog, setDialog] = useState(null)
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [page, setPage] = useState(1)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("editor")
  const [invitePermissions, setInvitePermissions] = useState(new Set())
  const [rolePermissions, setRolePermissions] = useState(new Set())
  const [memberPermissions, setMemberPermissions] = useState(new Set())
  const [memberFullName, setMemberFullName] = useState("")
  const [memberEmail, setMemberEmail] = useState("")
  const [memberRole, setMemberRole] = useState("viewer")
  const [memberStatus, setMemberStatus] = useState("all")
  const [selectedMemberId, setSelectedMemberId] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    const loadTeam = async () => {
      setLoading(true)
      setLoadError("")
      try {
        const options = { credentials: "include", signal: controller.signal }
        const [teamConfig, teamMembers, teamInvitations] = await Promise.all([
          fetch("/api/admin/team/config", options).then(readResponse),
          fetch("/api/admin/users", options).then(readResponse),
          fetch("/api/admin/team/invitations", options).then(readResponse),
        ])
        setConfig(teamConfig)
        setMembers(Array.isArray(teamMembers) ? teamMembers : [])
        setInvitations(Array.isArray(teamInvitations) ? teamInvitations : [])
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message || "Team information could not be loaded.")
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadTeam()
    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const normalizedMembers = useMemo(() => members.map((member) => ({
    ...member,
    role: normalizeRole(member.role),
  })), [members])
  const activeMembers = normalizedMembers.filter((member) => member.isActive !== false)
  const pendingInvitations = invitations.filter((invitation) =>
    invitation.status === "pending" && new Date(invitation.expiresAt) > new Date(),
  )
  const roleCounts = Object.fromEntries(["owner", "editor", "viewer"].map((role) => [
    role,
    normalizedMembers.filter((member) => member.role === role).length,
  ]))

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return normalizedMembers.filter((member) => {
      const matchesSearch = !query
        || [member.fullName, member.username, member.email].some((value) =>
          value?.toLowerCase().includes(query),
        )
      const matchesRole = roleFilter === "all" || member.role === roleFilter
      const matchesStatus = statusFilter === "all"
        || (statusFilter === "active" ? member.isActive !== false : member.isActive === false)
      return matchesSearch && matchesRole && matchesStatus
    })
  }, [normalizedMembers, roleFilter, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visibleMembers = filteredMembers.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const selectedMember = normalizedMembers.find((member) => member._id === selectedMemberId)

  const notify = (message, tone = "success") => setToast({ message, tone })
  const reload = () => setReloadKey((key) => key + 1)
  const closeDialog = () => {
    if (!busy) setDialog(null)
  }

  const openRolePermissions = (role, mode) => {
    const permissions = config?.rolePermissions?.[role] || []
    setRolePermissions(permissionSet(permissions))
    setDialog({ type: mode, role })
  }

  const openMemberPermissions = (member) => {
    setSelectedMemberId(member._id)
    setMemberPermissions(permissionSet(member.effectivePermissions))
    setDialog({ type: "member-permissions", memberId: member._id })
  }

  const openMember = (member) => {
    setSelectedMemberId(member._id)
    setMemberFullName(member.fullName || "")
    setMemberEmail(member.email || "")
    setMemberRole(member.role)
    setMemberStatus(member.isActive === false ? "disabled" : "active")
    setDialog({ type: "member", memberId: member._id })
  }

  const openInvite = () => {
    setInviteEmail("")
    setInviteRole("editor")
    setInvitePermissions(new Set())
    setDialog({ type: "invite" })
  }

  const togglePermission = (setValue, key) => {
    setValue((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const createInvitation = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const response = await fetch("/api/admin/team/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole,
          permissions: [...invitePermissions].map((key) => {
            const [resource, action] = key.split(":")
            return { resource, action, allowed: true }
          }),
        }),
      })
      const result = await readResponse(response)
      const inviteUrl = new URL("/accept-invitation", window.location.origin)
      inviteUrl.searchParams.set("token", result.token)
      setDialog({ type: "invite-created", invitation: result.invitation, inviteUrl: inviteUrl.toString() })
      notify("Invitation created. Copy the link and share it with the invited person.")
      reload()
    } catch (error) {
      notify(error.message || "Invitation could not be created.", "error")
    } finally {
      setBusy(false)
    }
  }

  const revokeInvitation = async (invitation) => {
    const { default: Swal } = await import("sweetalert2")
    const confirmation = await Swal.fire({
      title: "Revoke this invitation?",
      text: `The invitation for ${invitation.email} will no longer be usable.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Revoke invitation",
      cancelButtonText: "Keep invitation",
      confirmButtonColor: "#9b422f",
      cancelButtonColor: "#52756c",
      reverseButtons: true,
      focusCancel: true,
    })
    if (!confirmation.isConfirmed) return

    setBusy(true)
    try {
      const response = await fetch(`/api/admin/team/invitations/${invitation._id}`, {
        method: "DELETE",
        credentials: "include",
      })
      await readResponse(response)
      notify("Invitation revoked.")
      reload()
    } catch (error) {
      notify(error.message || "Invitation could not be revoked.", "error")
    } finally {
      setBusy(false)
    }
  }

  const saveRolePermissions = async (event) => {
    event.preventDefault()
    const { role } = dialog
    const editable = new Set((config.editablePermissions?.[role] || []).map(permissionKey))
    const permissions = [...editable].map((key) => {
      const [resource, action] = key.split(":")
      return { resource, action, allowed: rolePermissions.has(key) }
    })

    setBusy(true)
    try {
      const response = await fetch(`/api/admin/team/roles/${role}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ permissions }),
      })
      const result = await readResponse(response)
      setConfig((current) => ({
        ...current,
        rolePermissions: { ...current.rolePermissions, [role]: result.effectivePermissions },
      }))
      setDialog(null)
      notify(`${roleLabels[role]} permissions updated for the role.`)
      reload()
    } catch (error) {
      notify(error.message || "Role permissions could not be saved.", "error")
    } finally {
      setBusy(false)
    }
  }

  const saveMemberPermissions = async (event) => {
    event.preventDefault()
    const member = normalizedMembers.find((item) => item._id === dialog.memberId)
    if (!member) return
    const roleDefaults = permissionSet(config.rolePermissions?.[member.role])
    const editable = new Set((config.editablePermissions?.[member.role] || []).map(permissionKey))
    const preserved = (member.permissionOverrides || []).filter(
      (permission) => !editable.has(permissionKey(permission)),
    )
    const changes = [...editable]
      .filter((key) => memberPermissions.has(key) !== roleDefaults.has(key))
      .map((key) => {
        const [resource, action] = key.split(":")
        return { resource, action, allowed: memberPermissions.has(key) }
      })

    setBusy(true)
    try {
      const response = await fetch(`/api/admin/users/${member._id}/permissions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ permissions: [...preserved, ...changes] }),
      })
      await readResponse(response)
      setDialog(null)
      notify(`Custom permissions saved for ${member.fullName}.`)
      reload()
    } catch (error) {
      notify(error.message || "Custom permissions could not be saved.", "error")
    } finally {
      setBusy(false)
    }
  }

  const saveMemberRole = async (event) => {
    event.preventDefault()
    const member = normalizedMembers.find((item) => item._id === dialog.memberId)
    if (!member) return
    setBusy(true)
    try {
      const response = await fetch(`/api/admin/users/${member._id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role: memberRole }),
      })
      await readResponse(response)
      setDialog(null)
      notify(`${member.fullName} is now a ${roleLabels[memberRole]}.`)
      reload()
    } catch (error) {
      notify(error.message || "The member role could not be changed.", "error")
    } finally {
      setBusy(false)
    }
  }

  const saveMemberProfile = async (event) => {
    event.preventDefault()
    const member = normalizedMembers.find((item) => item._id === dialog.memberId)
    if (!member) return
    setBusy(true)
    try {
      const response = await fetch(`/api/admin/users/${member._id}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          fullName: memberFullName.trim(),
          email: memberEmail.trim(),
        }),
      })
      await readResponse(response)
      setDialog(null)
      notify(`${member.username}'s details were updated.`)
      reload()
    } catch (error) {
      notify(error.message || "Member details could not be updated.", "error")
    } finally {
      setBusy(false)
    }
  }

  const saveMemberStatus = async (event) => {
    event.preventDefault()
    const member = normalizedMembers.find((item) => item._id === dialog.memberId)
    if (!member) return
    const isActive = memberStatus === "active"
    setBusy(true)
    try {
      const response = await fetch(`/api/admin/users/${member._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive }),
      })
      await readResponse(response)
      setDialog(null)
      notify(`${member.fullName}'s account is ${isActive ? "active" : "disabled"}.`)
      reload()
    } catch (error) {
      notify(error.message || "Member status could not be updated.", "error")
    } finally {
      setBusy(false)
    }
  }

  const removeMember = async (member) => {
    const { default: Swal } = await import("sweetalert2")
    const confirmation = await Swal.fire({
      title: "Remove this member?",
      text: `This permanently deletes ${member.fullName} and ${member.postCount || 0} associated posts.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Remove member",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#9b422f",
      cancelButtonColor: "#52756c",
      reverseButtons: true,
      focusCancel: true,
    })
    if (!confirmation.isConfirmed) return

    setBusy(true)
    try {
      const response = await fetch(`/api/admin/users/${member._id}`, {
        method: "DELETE",
        credentials: "include",
      })
      await readResponse(response)
      setDialog(null)
      notify(`${member.fullName} was removed from the team.`)
      reload()
    } catch (error) {
      notify(error.message || "The member could not be removed.", "error")
    } finally {
      setBusy(false)
    }
  }

  const copyInvitationLink = async (link) => {
    try {
      await navigator.clipboard.writeText(link)
      notify("Invitation link copied.")
    } catch {
      notify("Copy is unavailable in this browser. Select and copy the invitation link.", "error")
    }
  }

  const buttonClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-emerald-800 dark:hover:bg-emerald-950 dark:hover:text-emerald-200"
  const primaryButtonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"

  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-20 pt-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 sm:pt-12">
      <div className="mx-auto max-w-7xl">
        <Link to="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 transition hover:text-emerald-600 dark:text-emerald-300">
          <FiUsers aria-hidden="true" className="size-4" /> Back to dashboard
        </Link>

        <header className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">Administration</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Team &amp; Permissions</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Manage your team members, roles, and access permissions from one place.
            </p>
          </div>
          <button type="button" onClick={openInvite} className={primaryButtonClass}>
            <FiPlus aria-hidden="true" className="size-4" /> Add Team Member
          </button>
        </header>

        <AdminNav />

        {toast && (
          <div
            role={toast.tone === "error" ? "alert" : "status"}
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              toast.tone === "error"
                ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
                : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
            }`}
          >
            <span>{toast.message}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
              <FiX aria-hidden="true" />
            </button>
          </div>
        )}

        {loadError && (
          <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            <span>{loadError}</span>
            <button type="button" onClick={reload} className={buttonClass}>
              <FiRefreshCw aria-hidden="true" /> Retry
            </button>
          </div>
        )}

        <section aria-label="Team summary" className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total team members", value: normalizedMembers.length, icon: FiUsers, color: "text-emerald-700 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-300" },
            { label: "Active members", value: activeMembers.length, icon: FiCheck, color: "text-blue-700 bg-blue-50 dark:bg-blue-950 dark:text-blue-300" },
            { label: "Pending invitations", value: pendingInvitations.length, icon: FiMail, color: "text-amber-700 bg-amber-50 dark:bg-amber-950 dark:text-amber-300" },
            { label: "Available roles", value: config?.roles?.length || 3, icon: FiShield, color: "text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-300" },
          ].map(({ label, value, icon: Icon, color }) => (
            <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
                <span className={`flex size-10 items-center justify-center rounded-xl ${color}`}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight">{loading ? "—" : value}</p>
            </article>
          ))}
        </section>

        <section className="mb-10" aria-labelledby="role-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="role-heading" className="text-xl font-semibold">Roles</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Role policies are enforced on the server and apply to current and future members.</p>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {(config?.roles || []).map((role) => {
              const Icon = roleIcons[role.id] || FiShield
              const style = roleStyles[role.id] || roleStyles.viewer
              const rolePermissionCount = config?.rolePermissions?.[role.id]?.length || 0
              return (
                <article key={role.id} className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 ${style.border}`}>
                  <div className="flex items-start justify-between gap-4">
                    <span className={`flex size-12 items-center justify-center rounded-2xl ${style.icon}`}>
                      <Icon aria-hidden="true" className="size-6" />
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${style.badge}`}>
                      {role.id === "owner" ? "Full Access" : role.id === "viewer" ? "Read Only" : "Limited Access"}
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">{role.label}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{roleCounts[role.id] || 0} assigned</p>
                  </div>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500 dark:text-slate-400">{role.description}</p>
                  <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">{rolePermissionCount} permissions</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button type="button" onClick={() => openRolePermissions(role.id, "role-view")} className={buttonClass}>
                      <FiEye aria-hidden="true" className="size-4" /> View Permissions
                    </button>
                    <button
                      type="button"
                      onClick={() => openRolePermissions(role.id, "role-edit")}
                      disabled={role.id === "owner"}
                      title={role.id === "owner" ? "Owner always has full access" : "Edit this role's default permissions"}
                      className={buttonClass}
                    >
                      <FiEdit3 aria-hidden="true" className="size-4" />
                      {role.id === "owner" ? "Owner locked" : "Edit Role"}
                    </button>
                  </div>
                </article>
              )
            })}
            {loading && [0, 1, 2].map((item) => (
              <div key={item} className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            ))}
          </div>
        </section>

        <section className="mb-10" aria-labelledby="members-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="members-heading" className="text-xl font-semibold">Team members</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Search, filter, and manage member access.</p>
            </div>
            <button type="button" onClick={reload} className={buttonClass} disabled={loading}>
              <FiRefreshCw aria-hidden="true" className="size-4" /> Refresh
            </button>
          </div>

          <div className="mb-4 grid gap-3 md:grid-cols-[minmax(14rem,1fr)_12rem_12rem]">
            <label className="relative block">
              <FiSearch aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder="Search name, username, or email"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </label>
            <label className="relative">
              <FiFilter aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <select value={roleFilter} onChange={(event) => {
                setRoleFilter(event.target.value)
                setPage(1)
              }} className="min-h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900">
                <option value="all">All roles</option>
                {Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
              </select>
            </label>
            <label className="relative">
              <FiFilter aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <select value={statusFilter} onChange={(event) => {
                setStatusFilter(event.target.value)
                setPage(1)
              }} className="min-h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900">
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </label>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th scope="col" className="px-5 py-3">Member</th>
                    <th scope="col" className="px-4 py-3">Email</th>
                    <th scope="col" className="px-4 py-3">Role</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Date joined</th>
                    <th scope="col" className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading && (
                    <tr><td colSpan="6" className="px-5 py-12 text-center text-sm text-slate-500">Loading team members…</td></tr>
                  )}
                  {!loading && visibleMembers.map((member) => (
                    <tr key={member._id} className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                            {member.profileImage
                              ? <img src={member.profileImage} alt="" className="size-full object-cover" />
                              : (member.fullName || member.username || "U").slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{member.fullName || member.username}</p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">@{member.username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{member.email}</td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${roleStyles[member.role]?.badge || roleStyles.viewer.badge}`}>
                          {roleLabels[member.role] || member.role}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${member.isActive === false ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"}`}>
                          {member.isActive === false ? "Disabled" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500 dark:text-slate-400">{formatDate(member.dateAdded)}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button type="button" onClick={() => openMember(member)} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white" title="Edit member" aria-label={`Edit ${member.fullName}`}>
                            <FiEdit3 aria-hidden="true" className="size-4" />
                          </button>
                          <button type="button" onClick={() => openMemberPermissions(member)} disabled={member.role === "owner"} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-slate-800 dark:hover:text-white" title="Manage permissions" aria-label={`Manage permissions for ${member.fullName}`}>
                            <FiShield aria-hidden="true" className="size-4" />
                          </button>
                          <button type="button" onClick={() => removeMember(member)} disabled={busy || member._id === currentUser?._id} className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-300 dark:hover:bg-red-950" title="Remove member" aria-label={`Remove ${member.fullName}`}>
                            <FiTrash2 aria-hidden="true" className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && !visibleMembers.length && (
                    <tr><td colSpan="6" className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400">No team members match these filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 dark:border-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {filteredMembers.length ? `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filteredMembers.length)} of ${filteredMembers.length}` : "No results"}
              </p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setPage((value) => Math.max(1, Math.min(value, totalPages) - 1))} disabled={currentPage <= 1} aria-label="Previous page" className={buttonClass}>
                  <FiChevronLeft aria-hidden="true" />
                </button>
                <span className="min-w-16 text-center text-sm text-slate-600 dark:text-slate-300">Page {currentPage} / {totalPages}</span>
                <button type="button" onClick={() => setPage((value) => Math.min(totalPages, Math.min(value, totalPages) + 1))} disabled={currentPage >= totalPages} aria-label="Next page" className={buttonClass}>
                  <FiChevronRight aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-10" aria-labelledby="custom-permissions-heading">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 id="custom-permissions-heading" className="text-xl font-semibold">Custom Permissions</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                Fine-tune an individual member’s access. Role defaults apply unless a custom permission is set.
              </p>
            </div>
            <label className="min-w-64 text-sm font-medium">
              <span className="sr-only">Choose a team member</span>
              <select
                value={selectedMemberId}
                onChange={(event) => {
                  const member = normalizedMembers.find((item) => item._id === event.target.value)
                  setSelectedMemberId(event.target.value)
                  if (member) setMemberPermissions(permissionSet(member.effectivePermissions))
                }}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select a member</option>
                {normalizedMembers.filter((member) => member.role !== "owner").map((member) => (
                  <option key={member._id} value={member._id}>{member.fullName} · {roleLabels[member.role]}</option>
                ))}
              </select>
            </label>
          </div>
          {selectedMember && selectedMember.role !== "owner" ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{selectedMember.fullName}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{roleLabels[selectedMember.role]} defaults · custom choices override the role</p>
                </div>
                <button type="button" onClick={() => openMemberPermissions(selectedMember)} className={buttonClass}>
                  <FiEdit3 aria-hidden="true" className="size-4" /> Edit custom access
                </button>
              </div>
              <PermissionGrid
                catalog={config?.permissions}
                selected={permissionSet(selectedMember.effectivePermissions)}
                editable={new Set()}
                onToggle={() => openMemberPermissions(selectedMember)}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              Choose an Editor or Viewer above to review and edit their individual permissions.
            </div>
          )}
        </section>

        <section aria-labelledby="invitations-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="invitations-heading" className="text-xl font-semibold">Invitations</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Invitation links expire after seven days and can only be used once.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              <FiClock aria-hidden="true" /> {pendingInvitations.length} pending
            </span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {invitations.length ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {invitations.slice(0, 8).map((invitation) => (
                  <div key={invitation._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{invitation.email}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {roleLabels[invitation.role] || invitation.role} · {invitation.status} · expires {formatDate(invitation.expiresAt)}
                      </p>
                    </div>
                    {invitation.status === "pending" && new Date(invitation.expiresAt) > new Date() && (
                      <button type="button" onClick={() => revokeInvitation(invitation)} disabled={busy} className={buttonClass}>
                        <FiX aria-hidden="true" className="size-4" /> Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">No invitations yet. Add a team member to create one.</p>
            )}
          </div>
        </section>
      </div>

      {dialog?.type === "invite" && (
        <Modal
          title="Add team member"
          description="Create a secure, one-time invitation link. Share it with the member yourself; invitation email delivery is not configured."
          onClose={closeDialog}
          footer={(
            <>
              <button type="button" onClick={closeDialog} className={buttonClass} disabled={busy}>Cancel</button>
              <button type="submit" form="team-invite-form" className={primaryButtonClass} disabled={busy}>
                <FiMail aria-hidden="true" /> {busy ? "Creating…" : "Create invitation"}
              </button>
            </>
          )}
        >
          <form id="team-invite-form" onSubmit={createInvitation} className="space-y-5">
            <label className="block text-sm font-semibold">
              Email address
              <input
                type="email"
                required
                maxLength={254}
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="name@example.com"
                className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950"
              />
            </label>
            <label className="block text-sm font-semibold">
              Assign role
              <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950">
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
                <option value="owner">Owner</option>
              </select>
            </label>
            {inviteRole !== "owner" && (
              <div>
                <p className="mb-2 text-sm font-semibold">Optional extra access</p>
                <p className="mb-3 text-xs leading-5 text-slate-500 dark:text-slate-400">The role’s saved defaults apply automatically. These options add specific permissions for this invitation.</p>
                <PermissionGrid
                  catalog={config?.permissions}
                  selected={invitePermissions}
                  editable={new Set((config?.editablePermissions?.[inviteRole] || []).map(permissionKey))}
                  onToggle={(key) => togglePermission(setInvitePermissions, key)}
                />
              </div>
            )}
          </form>
        </Modal>
      )}

      {dialog?.type === "invite-created" && (
        <Modal
          title="Invitation ready"
          description={`${dialog.invitation.email} has been invited as ${roleLabels[dialog.invitation.role]}. Share this link with them; they must sign in using this email and accept the invitation.`}
          onClose={closeDialog}
          footer={<button type="button" onClick={closeDialog} className={primaryButtonClass}>Done</button>}
        >
          <label className="block text-sm font-semibold">
            One-time invitation link
            <input readOnly value={dialog.inviteUrl} onFocus={(event) => event.target.select()} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-normal text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300" />
          </label>
          <button type="button" onClick={() => copyInvitationLink(dialog.inviteUrl)} className={`${buttonClass} mt-3`}>
            <FiCopy aria-hidden="true" className="size-4" /> Copy invitation link
          </button>
        </Modal>
      )}

      {(dialog?.type === "role-view" || dialog?.type === "role-edit") && (
        <Modal
          title={`${roleLabels[dialog.role]} permissions`}
          description={dialog.type === "role-edit"
            ? "Set the default access for everyone with this role. Individual member overrides remain in effect."
            : `${roleLabels[dialog.role]} permissions currently granted by default.`}
          onClose={closeDialog}
          footer={dialog.type === "role-edit" ? (
            <>
              <button type="button" onClick={closeDialog} className={buttonClass} disabled={busy}>Cancel</button>
              <button type="submit" form="role-permissions-form" className={primaryButtonClass} disabled={busy}>
                <FiCheck aria-hidden="true" /> {busy ? "Saving…" : "Save role"}
              </button>
            </>
          ) : <button type="button" onClick={closeDialog} className={primaryButtonClass}>Close</button>}
        >
          {dialog.type === "role-edit" ? (
            <form id="role-permissions-form" onSubmit={saveRolePermissions}>
              <PermissionGrid
                catalog={config?.permissions}
                selected={rolePermissions}
                editable={new Set((config?.editablePermissions?.[dialog.role] || []).map(permissionKey))}
                onToggle={(key) => togglePermission(setRolePermissions, key)}
              />
            </form>
          ) : (
            <PermissionGrid
              catalog={config?.permissions}
              selected={permissionSet(config?.rolePermissions?.[dialog.role])}
              onToggle={() => {}}
              editable={new Set()}
            />
          )}
          {dialog.role === "owner" && (
            <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              Owner access is intentionally fixed so at least one account can manage the system.
            </p>
          )}
        </Modal>
      )}

      {dialog?.type === "member" && selectedMember && (
        <Modal
          title="Edit team member"
          description="Update this account’s role or access status. Owners cannot remove or suspend themselves."
          onClose={closeDialog}
          footer={(
            <>
              <button type="button" onClick={() => removeMember(selectedMember)} className={`${buttonClass} !border-red-200 !text-red-700 hover:!bg-red-50 dark:!border-red-900 dark:!text-red-300`} disabled={busy || selectedMember._id === currentUser?._id}>
                <FiTrash2 aria-hidden="true" /> Remove member
              </button>
              <button type="button" onClick={closeDialog} className={buttonClass} disabled={busy}>Close</button>
            </>
          )}
        >
          <div className="mb-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
            <span className="flex size-12 items-center justify-center overflow-hidden rounded-full bg-emerald-100 font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              {selectedMember.profileImage
                ? <img src={selectedMember.profileImage} alt="" className="size-full object-cover" />
                : (selectedMember.fullName || selectedMember.username || "U").slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className="font-semibold">{selectedMember.fullName}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{selectedMember.email} · @{selectedMember.username}</p>
            </div>
          </div>
          <form id="member-profile-form" onSubmit={saveMemberProfile} className="mb-5 grid gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Full name
              <input required maxLength={120} value={memberFullName} onChange={(event) => setMemberFullName(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal dark:border-slate-700 dark:bg-slate-950" />
            </label>
            <label className="block text-sm font-semibold">
              Email
              <input type="email" required maxLength={254} value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal dark:border-slate-700 dark:bg-slate-950" />
            </label>
            <button type="submit" className={`${buttonClass} sm:col-span-2 sm:justify-self-start`} disabled={busy || (memberFullName.trim() === selectedMember.fullName && memberEmail.trim().toLowerCase() === selectedMember.email)}>
              {busy ? "Saving…" : "Save member details"}
            </button>
          </form>
          <form id="member-role-form" onSubmit={saveMemberRole} className="space-y-4">
            <label className="block text-sm font-semibold">
              Role
              <select value={memberRole} onChange={(event) => setMemberRole(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal dark:border-slate-700 dark:bg-slate-950">
                {Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
              </select>
            </label>
            <button type="submit" className={primaryButtonClass} disabled={busy || memberRole === selectedMember.role}>
              {busy ? "Saving…" : "Save role"}
            </button>
          </form>
          <form onSubmit={saveMemberStatus} className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
            <label className="block text-sm font-semibold">
              Account status
              <select value={memberStatus} onChange={(event) => setMemberStatus(event.target.value)} disabled={selectedMember._id === currentUser?._id} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950">
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </label>
            <button type="submit" className={`${buttonClass} mt-3`} disabled={busy || selectedMember._id === currentUser?._id || selectedMember.isActive === (memberStatus === "active")}>
              {busy ? "Saving…" : "Save status"}
            </button>
          </form>
          {selectedMember.role !== "owner" && (
            <button type="button" onClick={() => openMemberPermissions(selectedMember)} className={`${buttonClass} mt-4`}>
              <FiShield aria-hidden="true" /> Manage custom permissions
            </button>
          )}
        </Modal>
      )}

      {dialog?.type === "member-permissions" && selectedMember && (
        <Modal
          title={`Custom permissions · ${selectedMember.fullName}`}
          description="Switch permissions on or off for this member. Changes override the selected role’s defaults."
          onClose={closeDialog}
          footer={(
            <>
              <button type="button" onClick={closeDialog} className={buttonClass} disabled={busy}>Cancel</button>
              <button type="submit" form="member-permissions-form" className={primaryButtonClass} disabled={busy}>
                <FiCheck aria-hidden="true" /> {busy ? "Saving…" : "Save permissions"}
              </button>
            </>
          )}
        >
          <form id="member-permissions-form" onSubmit={saveMemberPermissions}>
            <PermissionGrid
              catalog={config?.permissions}
              selected={memberPermissions}
              editable={new Set((config?.editablePermissions?.[selectedMember.role] || []).map(permissionKey))}
              onToggle={(key) => togglePermission(setMemberPermissions, key)}
            />
          </form>
        </Modal>
      )}
    </main>
  )
}

export default Team
