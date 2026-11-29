const LOCAL_APP_ORIGIN = "http://localhost:3000";
const PRODUCTION_APP_ORIGIN = "https://project-proof-six.vercel.app";

export const APP_ORIGIN =
  process.env.FRONTEND_URL
  || process.env.NEXT_PUBLIC_APP_URL
  || (process.env.NODE_ENV === "production" ? PRODUCTION_APP_ORIGIN : LOCAL_APP_ORIGIN);

export const CORS_ORIGIN = process.env.CORS_ORIGIN || APP_ORIGIN;
