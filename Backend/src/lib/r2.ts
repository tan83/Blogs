import { S3Client } from "@aws-sdk/client-s3";

export class R2ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "R2ConfigurationError";
  }
}

export function getR2Storage() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const configuredEndpoint = process.env.R2_ENDPOINT?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  const endpoint =
    configuredEndpoint ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "");
  const missing = [
    !endpoint && "R2_ENDPOINT or R2_ACCOUNT_ID",
    !accessKeyId && "R2_ACCESS_KEY_ID",
    !secretAccessKey && "R2_SECRET_ACCESS_KEY",
    !bucket && "R2_BUCKET_NAME",
  ].filter(Boolean);

  if (missing.length) {
    throw new R2ConfigurationError(
      `Cloudflare R2 is not configured. Missing: ${missing.join(", ")}`,
    );
  }

  let endpointUrl: URL;
  try {
    endpointUrl = new URL(endpoint);
  } catch {
    throw new R2ConfigurationError("R2_ENDPOINT must be a valid HTTPS URL.");
  }
  if (endpointUrl.protocol !== "https:") {
    throw new R2ConfigurationError("R2_ENDPOINT must use HTTPS.");
  }

  const client = new S3Client({
    region: "auto",
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId: accessKeyId!, secretAccessKey: secretAccessKey! },
  });

  return { client, bucket: bucket! };
}

export function getPresignedUrlTtl(
  name: "R2_UPLOAD_URL_TTL_SECONDS" | "R2_PLAYBACK_URL_TTL_SECONDS",
  fallback: number,
  maximum: number,
): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 60 || value > maximum) {
    throw new R2ConfigurationError(
      `${name} must be an integer between 60 and ${maximum}.`,
    );
  }
  return value;
}
