import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  APP_URL: z.url(),
  UNSUBSCRIBE_SECRET: z.string().min(32, "must be at least 32 characters"),
  OCI_SMTP_HOST: z.string().min(1),
  OCI_SMTP_PORT: z.coerce.number().int().positive().default(587),
  OCI_SMTP_USER: z.string().min(1),
  OCI_SMTP_PASSWORD: z.string().min(1),
  MAIL_FROM: z.string().min(1),
});

export type AppConfig = ReturnType<typeof loadConfig>;

export function loadConfig(env: Record<string, string | undefined>) {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment:\n${issues.join("\n")}`);
  }
  const e = parsed.data;
  return {
    databaseUrl: e.DATABASE_URL,
    appUrl: e.APP_URL,
    unsubscribeSecret: e.UNSUBSCRIBE_SECRET,
    smtp: {
      host: e.OCI_SMTP_HOST,
      port: e.OCI_SMTP_PORT,
      user: e.OCI_SMTP_USER,
      password: e.OCI_SMTP_PASSWORD,
      from: e.MAIL_FROM,
    },
  };
}
