const configuredJwtSecret = process.env.JWT_SECRET?.trim()

if (
  !configuredJwtSecret ||
  Buffer.byteLength(configuredJwtSecret, "utf8") < 32 ||
  configuredJwtSecret === "dev-secret-change-me" ||
  configuredJwtSecret === "change-me-with-a-long-random-string"
) {
  throw new Error(
    "JWT_SECRET must be set to a unique random value of at least 32 bytes.",
  )
}

export const jwtSecret: string = configuredJwtSecret
