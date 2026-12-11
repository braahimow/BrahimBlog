import { useState } from "react"
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { useDispatch, useSelector } from "react-redux"
import { FiCheck, FiMail } from "react-icons/fi"
import { selectCurrentUser, setUser } from "../redux/UserSlice"

const AcceptInvitation = () => {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const currentUser = useSelector(selectCurrentUser)
  const [error, setError] = useState("")
  const [isAccepting, setIsAccepting] = useState(false)
  const token = searchParams.get("token") || ""
  const returnTo = `${location.pathname}${location.search}`

  const acceptInvitation = async () => {
    setError("")
    setIsAccepting(true)
    try {
      const response = await fetch("/api/admin/team/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ token }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "The invitation could not be accepted.")

      dispatch(setUser({
        ...result.user,
        permissions: result.user.effectivePermissions || [],
      }))
      navigate("/dashboard", { replace: true })
    } catch (requestError) {
      setError(requestError.message || "The invitation could not be accepted.")
    } finally {
      setIsAccepting(false)
    }
  }

  return (
    <main className="min-h-[65vh] px-4 py-16 sm:px-6">
      <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-9">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          <FiMail aria-hidden="true" className="size-6" />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">Team invitation</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">Join the team</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          Accept this one-time invitation to join the team. Sign in with the email address that received the invitation.
        </p>

        {!token && (
          <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            This invitation link is missing its token. Ask the Owner for a new invitation.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            {error}
          </p>
        )}

        {currentUser ? (
          <div className="mt-6">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Signed in as <strong className="text-slate-900 dark:text-white">{currentUser.email}</strong>
            </p>
            <button type="button" onClick={acceptInvitation} disabled={!token || isAccepting} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-700">
              <FiCheck aria-hidden="true" /> {isAccepting ? "Accepting…" : "Accept invitation"}
            </button>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/signin" state={{ returnTo }} className="inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 dark:bg-emerald-700">
              Sign in
            </Link>
            <Link to="/signup" state={{ returnTo }} className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              Create account
            </Link>
          </div>
        )}
      </section>
    </main>
  )
}

export default AcceptInvitation
