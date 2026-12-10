import { applicationDefault, cert, getApp, getApps, initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

const createInvalidCredentialsError = (cause) => {
  const error = new Error(
    "FIREBASE_SERVICE_ACCOUNT_KEY_FORADMIN must contain valid service-account JSON",
    { cause },
  )
  error.code = "firebase-admin/invalid-credentials"
  return error
}

export const getFirebaseAuth = () => {
  if (getApps().length) return getAuth(getApp())

  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_FORADMIN
  let credential = applicationDefault()
  let projectId = process.env.FIREBASE_PROJECT_ID || undefined

  if (serviceAccountKey && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    try {
      const serviceAccount = JSON.parse(serviceAccountKey)
      if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
        throw new Error("Service-account JSON is missing required fields")
      }
      credential = cert(serviceAccount)
      projectId ||= serviceAccount.project_id
    } catch (error) {
      throw createInvalidCredentialsError(error)
    }
  }

  const firebaseApp = initializeApp({ credential, projectId })

  return getAuth(firebaseApp)
}

export const verifyGoogleIdToken = async (idToken) =>
  getFirebaseAuth().verifyIdToken(idToken)

export const getFirebaseCustomClaimAllowlist = () => {
  const configured = process.env.FIREBASE_CUSTOM_CLAIM_ALLOWLIST || ""
  return [...new Set(configured.split(",").map((claim) => claim.trim()).filter(Boolean))]
}

export const setManagedFirebaseClaims = async (firebaseUid, assignedClaims = [], previouslyAssigned = []) => {
  const allowedClaims = new Set(getFirebaseCustomClaimAllowlist())
  for (const claim of assignedClaims) {
    if (!allowedClaims.has(claim)) {
      throw new Error(`Firebase custom claim is not allowlisted: ${claim}`)
    }
  }

  const auth = getFirebaseAuth()
  const firebaseUser = await auth.getUser(firebaseUid)
  const customClaims = { ...(firebaseUser.customClaims || {}) }
  for (const claim of previouslyAssigned) delete customClaims[claim]
  for (const claim of assignedClaims) customClaims[claim] = true

  if (Buffer.byteLength(JSON.stringify(customClaims), "utf8") > 1000) {
    throw new Error("Firebase custom claims exceed the 1000-byte limit")
  }

  await auth.setCustomUserClaims(firebaseUid, customClaims)
}
