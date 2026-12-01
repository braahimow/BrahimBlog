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

const getFirebaseAuth = () => {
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
