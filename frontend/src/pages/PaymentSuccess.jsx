import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { FiArrowRight, FiCheckCircle, FiRefreshCw } from "react-icons/fi"

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get("session_id")
  const [status, setStatus] = useState("checking")
  const [error, setError] = useState("")

  useEffect(() => {
    if (!sessionId) return undefined

    const controller = new AbortController()
    let retryTimer
    let attempts = 0

    const verifyPayment = async () => {
      try {
        const response = await fetch(
          `/api/payments/checkout-sessions/${encodeURIComponent(sessionId)}`,
          { credentials: "include", signal: controller.signal },
        )
        const result = await response.json()

        if (response.status === 409 && attempts < 5) {
          attempts += 1
          retryTimer = window.setTimeout(verifyPayment, 1500)
          return
        }
        if (!response.ok) throw new Error(result.error || "Your payment could not be verified.")

        setStatus("paid")
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Your payment could not be verified.")
          setStatus("error")
        }
      }
    }

    verifyPayment()
    return () => {
      controller.abort()
      window.clearTimeout(retryTimer)
    }
  }, [sessionId])

  return (
    <main className="px-4 py-16 sm:px-6">
      <section className="mx-auto max-w-xl rounded-3xl border border-brand-primary/10 bg-white/90 p-8 text-center shadow-[0_18px_55px_-38px_rgba(8,98,136,0.45)] sm:p-10">
        {status === "paid" ? (
          <>
            <FiCheckCircle aria-hidden="true" className="mx-auto size-12 text-emerald-700" />
            <h1 className="mt-5 text-2xl font-semibold text-brand-primary">Payment successful</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Your payment is confirmed and the course is now available in your learning space.
            </p>
            <Link to="/my-courses" className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-secondary">
              Go to My Courses <FiArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </>
        ) : status === "checking" && sessionId ? (
          <>
            <FiRefreshCw aria-hidden="true" className="mx-auto size-10 animate-spin text-brand-primary" />
            <h1 className="mt-5 text-2xl font-semibold text-brand-primary">Confirming your payment</h1>
            <p role="status" className="mt-3 text-sm leading-6 text-slate-600">
              Please wait while Stripe confirms your payment. Do not close this page.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold text-brand-primary">Payment confirmation pending</h1>
            <p role="alert" className="mt-3 text-sm leading-6 text-slate-600">
              {error || "The checkout session ID is missing."}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              If you completed payment, check My Courses again in a moment or contact support.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/my-courses" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-secondary">
                My Courses
              </Link>
              <Link to="/courses" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-primary/15 px-5 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                Browse courses
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  )
}

export default PaymentSuccess
