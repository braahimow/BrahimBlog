import mongoose from "mongoose"
import Stripe from "stripe"
import Course from "../models/course.model.js"
import Enrollment from "../models/enrollment.model.js"

class PaymentError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

let stripeClient

const getStripeClient = () => {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim()
  if (!secretKey) {
    throw new PaymentError("Online payments are not configured yet.", 503)
  }

  if (!stripeClient) stripeClient = new Stripe(secretKey)
  return stripeClient
}

const getFrontendOrigin = () => {
  const configuredUrl = process.env.FRONTEND_URL?.trim()
    || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173")
  if (!configuredUrl) {
    throw new PaymentError("FRONTEND_URL must be configured for production checkout.", 503)
  }

  const url = new URL(configuredUrl)
  if (
    !["http:", "https:"].includes(url.protocol)
    || url.username
    || url.password
    || (process.env.NODE_ENV === "production" && url.protocol !== "https:")
  ) {
    throw new PaymentError("The website URL is not configured correctly.", 503)
  }
  return url.origin
}

const getCheckoutIdentifiers = (session) => {
  const userId = session.metadata?.userId
  const courseId = session.metadata?.courseId

  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(courseId)) {
    throw new PaymentError("Checkout session is missing valid course or learner details.")
  }

  return { userId, courseId }
}

const getPaidCheckoutDetails = (session) => {
  const { userId, courseId } = getCheckoutIdentifiers(session)
  const expectedAmount = Number(session.metadata?.expectedAmountCents)

  if (session.mode !== "payment" || session.payment_status !== "paid") {
    throw new PaymentError("Payment has not been completed.", 409)
  }
  if (
    session.currency !== "usd"
    || !Number.isSafeInteger(expectedAmount)
    || expectedAmount < 50
    || session.amount_total !== expectedAmount
  ) {
    throw new PaymentError("The paid amount does not match the course checkout.")
  }

  return { userId, courseId, amountCents: expectedAmount }
}

const recordPaidCheckout = async (session) => {
  const { userId, courseId, amountCents } = getPaidCheckoutDetails(session)
  const courseExists = await Course.exists({ _id: courseId })
  if (!courseExists) throw new PaymentError("The purchased course no longer exists.", 404)

  const paymentIntentId = typeof session.payment_intent === "string"
    ? session.payment_intent
    : session.payment_intent?.id || ""
  let updateResult

  try {
    updateResult = await Enrollment.updateOne(
      { user: userId, course: courseId, status: { $ne: "approved" } },
      {
        $set: {
          status: "approved",
          paymentProvider: "stripe",
          paymentReference: paymentIntentId || session.id,
          paymentNote: "Paid through Stripe Checkout",
          stripeCheckoutSessionId: session.id,
          stripePaymentIntentId: paymentIntentId,
          amountPaidUsd: amountCents / 100,
          currency: "USD",
        },
        $setOnInsert: { user: userId, course: courseId },
      },
      { upsert: true, runValidators: true },
    )
  } catch (error) {
    if (error?.code !== 11000) throw error

    const existing = await Enrollment.findOne({ user: userId, course: courseId })
    if (existing?.status === "approved" && existing.stripeCheckoutSessionId === session.id) {
      return existing
    }
    if (existing?.status === "approved") {
      throw new PaymentError("This learner is already enrolled in the course.", 409)
    }
    throw error
  }

  if (updateResult.upsertedCount) {
    await Course.updateOne({ _id: courseId }, { $inc: { enrollmentCount: 1 } })
  }

  const enrollment = await Enrollment.findOne({ user: userId, course: courseId })
  if (!enrollment) throw new Error("The paid enrollment could not be saved.")
  return enrollment
}

const markCheckoutUnsuccessful = async (session) => {
  const { userId, courseId } = getCheckoutIdentifiers(session)

  await Enrollment.updateOne(
    {
      user: userId,
      course: courseId,
      status: "pending",
      paymentProvider: "stripe",
      stripeCheckoutSessionId: session.id,
    },
    { $set: { status: "rejected", paymentNote: "Stripe checkout was not completed" } },
  )
}

const paymentSuccessUrl = (frontendOrigin, sessionId) =>
  `${frontendOrigin}/payment/success?session_id=${encodeURIComponent(sessionId)}`

const getReusableCheckoutUrl = async (stripe, sessionId, frontendOrigin) => {
  if (!sessionId) return null

  const session = await stripe.checkout.sessions.retrieve(sessionId)
  if (session.status === "open" && session.url) return session.url
  if (session.payment_status === "paid") await recordPaidCheckout(session)
  if (session.status === "complete") return paymentSuccessUrl(frontendOrigin, session.id)
  return null
}

const expireOpenCheckout = async (stripe, session) => {
  if (session.status !== "open") return
  try {
    await stripe.checkout.sessions.expire(session.id)
  } catch (error) {
    console.error(`Unable to expire an unused Stripe Checkout session: ${error.message}`)
  }
}

export const createCourseCheckout = async (req, res) => {
  try {
    const course = await Course.findOne({
      slug: req.params.slug,
      isPublished: true,
    }).select("title slug description priceUsd pricingConfirmed")
    if (!course) return res.status(404).json({ error: "Published course not found" })
    if (!course.pricingConfirmed) {
      return res.status(409).json({ error: "The administrator must confirm this course's price before checkout." })
    }

    const amountCents = Math.round(course.priceUsd * 100)
    if (
      !Number.isSafeInteger(amountCents)
      || amountCents < 50
      || Math.abs(course.priceUsd * 100 - amountCents) > 0.000001
    ) {
      return res.status(400).json({ error: "The course price must be a valid USD amount of at least $0.50." })
    }

    let existingEnrollment = await Enrollment.findOne({
      user: req.user._id,
      course: course._id,
    })
    if (existingEnrollment?.status === "approved") {
      return res.status(409).json({ error: "You are already enrolled in this course." })
    }
    if (existingEnrollment?.status === "pending" && existingEnrollment.paymentProvider !== "stripe") {
      return res.status(409).json({
        error: "A manual enrollment request is already awaiting review. Contact the administrator before paying again.",
      })
    }

    const stripe = getStripeClient()
    const frontendOrigin = getFrontendOrigin()
    if (existingEnrollment?.status === "pending" && existingEnrollment.stripeCheckoutSessionId) {
      const reusableUrl = await getReusableCheckoutUrl(
        stripe,
        existingEnrollment.stripeCheckoutSessionId,
        frontendOrigin,
      )
      if (reusableUrl) return res.status(200).json({ url: reusableUrl })
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: req.user.email,
      client_reference_id: String(req.user._id),
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: amountCents,
          product_data: {
            name: course.title,
            description: course.description.slice(0, 500),
          },
        },
      }],
      metadata: {
        userId: String(req.user._id),
        courseId: String(course._id),
        expectedAmountCents: String(amountCents),
      },
      success_url: `${frontendOrigin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendOrigin}/courses/${encodeURIComponent(course.slug)}?checkout=cancelled`,
    })

    if (!session.url) throw new Error("Stripe did not return a checkout URL.")

    const reservation = {
      status: "pending",
      paymentProvider: "stripe",
      paymentReference: "",
      paymentNote: "",
      stripeCheckoutSessionId: session.id,
      stripePaymentIntentId: "",
      currency: "USD",
      completedLessons: [],
      quizAttempts: [],
      quizResults: [],
      certificateIssuedAt: null,
    }
    let reservationSaved = false

    if (existingEnrollment) {
      const reservationFilter = existingEnrollment.status === "rejected"
        ? { _id: existingEnrollment._id, status: "rejected" }
        : {
          _id: existingEnrollment._id,
          status: "pending",
          paymentProvider: "stripe",
          stripeCheckoutSessionId: existingEnrollment.stripeCheckoutSessionId || "",
        }
      const result = await Enrollment.updateOne(
        reservationFilter,
        {
          $set: reservation,
          $unset: { amountPaidUsd: 1, certificateId: 1 },
        },
        { runValidators: true },
      )
      reservationSaved = result.modifiedCount === 1
    } else {
      try {
        await Enrollment.create({
          user: req.user._id,
          course: course._id,
          ...reservation,
        })
        reservationSaved = true
        await Course.updateOne({ _id: course._id }, { $inc: { enrollmentCount: 1 } })
      } catch (error) {
        if (error?.code !== 11000) throw error
        existingEnrollment = await Enrollment.findOne({ user: req.user._id, course: course._id })
      }
    }

    if (!reservationSaved) {
      if (
        existingEnrollment?.status === "approved"
        && existingEnrollment.stripeCheckoutSessionId === session.id
      ) {
        return res.status(200).json({ url: paymentSuccessUrl(frontendOrigin, session.id) })
      }

      await expireOpenCheckout(stripe, session)
      if (existingEnrollment?.status === "pending" && existingEnrollment.paymentProvider === "stripe") {
        const reusableUrl = await getReusableCheckoutUrl(
          stripe,
          existingEnrollment.stripeCheckoutSessionId,
          frontendOrigin,
        )
        if (reusableUrl) return res.status(200).json({ url: reusableUrl })
      }
      return res.status(409).json({ error: "Another enrollment update is in progress. Please retry checkout." })
    }

    return res.status(201).json({ url: session.url })
  } catch (error) {
    if (error instanceof PaymentError) {
      return res.status(error.status).json({ error: error.message })
    }
    console.error(`Unable to create Stripe Checkout session: ${error.message}`)
    return res.status(502).json({ error: "Secure checkout could not be started. Please try again." })
  }
}

export const verifyCourseCheckout = async (req, res) => {
  if (!req.params.sessionId?.startsWith("cs_") || req.params.sessionId.length > 255) {
    return res.status(400).json({ error: "A valid Stripe Checkout session ID is required." })
  }

  try {
    const stripe = getStripeClient()
    const session = await stripe.checkout.sessions.retrieve(req.params.sessionId)
    if (
      session.client_reference_id !== String(req.user._id)
      || session.metadata?.userId !== String(req.user._id)
    ) {
      return res.status(403).json({ error: "This checkout session belongs to another account." })
    }

    await recordPaidCheckout(session)
    return res.status(200).json({ paid: true })
  } catch (error) {
    if (error instanceof PaymentError) {
      return res.status(error.status).json({ error: error.message })
    }
    console.error(`Unable to verify Stripe Checkout session: ${error.message}`)
    return res.status(502).json({ error: "Payment confirmation could not be checked. Please retry." })
  }
}

export const handleStripeWebhook = async (req, res) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim()
  if (!webhookSecret) {
    return res.status(503).json({ error: "Stripe webhook signing is not configured." })
  }

  let event
  try {
    event = getStripeClient().webhooks.constructEvent(
      req.body,
      req.get("stripe-signature"),
      webhookSecret,
    )
  } catch (error) {
    if (error instanceof PaymentError) {
      return res.status(error.status).json({ error: error.message })
    }
    return res.status(400).json({ error: "Stripe webhook signature verification failed." })
  }

  const session = event.data.object
  if (
    ["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)
    && session.payment_status === "paid"
  ) {
    try {
      await recordPaidCheckout(session)
    } catch (error) {
      if (error instanceof PaymentError && error.status < 500) {
        console.error(`Rejected Stripe payment event: ${error.message}`)
        return res.status(error.status).json({ error: error.message })
      }
      console.error(`Unable to process Stripe payment event: ${error.message}`)
      return res.status(500).json({ error: "The payment could not be recorded." })
    }
  } else if (["checkout.session.expired", "checkout.session.async_payment_failed"].includes(event.type)) {
    try {
      await markCheckoutUnsuccessful(session)
    } catch (error) {
      console.error(`Unable to update failed Stripe checkout: ${error.message}`)
      return res.status(500).json({ error: "The checkout status could not be updated." })
    }
  }

  return res.status(200).json({ received: true })
}
