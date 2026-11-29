declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    AUTH_MODE?: "preview" | "cloudflare";
    CF_ACCESS_TEAM_DOMAIN?: string;
    CF_ACCESS_AUD?: string;
    OWNER_EMAIL?: string;
    RESEND_API_KEY?: string;
    PRAYER_FROM_EMAIL?: string;
    PRAYER_TO_EMAIL?: string;
    PRAYER_RATE_SALT?: string;
    TURNSTILE_SECRET_KEY?: string;
    NEXT_PUBLIC_TURNSTILE_SITE_KEY?: string;
  }
}
