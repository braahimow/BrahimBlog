import { readFile } from "node:fs/promises"

export const normalizeSupabaseDatabaseUrl = (value) => {
  const scheme = value?.match(/^(postgres(?:ql)?:\/\/)/i)?.[1]
  if (!scheme) throw new Error("SUPABASE_DB_URL must use the postgres:// or postgresql:// scheme")
  const separator = value.lastIndexOf("@")
  if (separator < scheme.length) throw new Error("SUPABASE_DB_URL must include a database username and host")
  const credentials = value.slice(scheme.length, separator)
  const delimiter = credentials.indexOf(":")
  if (delimiter < 1) throw new Error("SUPABASE_DB_URL must include a database password")
  const username = credentials.slice(0, delimiter)
  let password = credentials.slice(delimiter + 1)
  try {
    password = decodeURIComponent(password)
  } catch {
    throw new Error("SUPABASE_DB_URL contains invalid percent-encoding")
  }
  const normalized = `${scheme}${username}:${encodeURIComponent(password)}@${value.slice(separator + 1)}`

  let parsed
  try {
    parsed = new URL(normalized)
  } catch {
    throw new Error("SUPABASE_DB_URL is malformed")
  }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)
    || !parsed.hostname
    || !parsed.username
    || !parsed.password
    || parsed.pathname.length < 2) {
    throw new Error("SUPABASE_DB_URL must be a complete PostgreSQL connection URI")
  }
  if (!parsed.hostname.endsWith(".supabase.co") && !parsed.hostname.endsWith(".pooler.supabase.com")) {
    throw new Error("SUPABASE_DB_URL must point to a Supabase PostgreSQL host")
  }

  return normalized
}

export const getSupabaseTlsOptions = async () => {
  const ssl = { rejectUnauthorized: true }
  const certificatePath = process.env.SUPABASE_CA_CERT?.trim()
  if (certificatePath) ssl.ca = await readFile(certificatePath, "utf8")
  return ssl
}
