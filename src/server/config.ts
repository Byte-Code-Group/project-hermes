import { z } from "zod";

const secret = z.string().min(32, "must be at least 32 characters");

const baseSchema = z.object({
  DATABASE_URL: z.url(),
  APP_URL: z.url(),
  BETTER_AUTH_SECRET: secret,
  UNSUBSCRIBE_SECRET: secret,
  // "dev" simulates OCI and prints emails to the console — local development only.
  EMAIL_DRIVER: z.enum(["oci", "dev"]).default("oci"),
  OCI_SPF_INCLUDE: z.string().min(1).default("rp.oracleemaildelivery.com"),
});

const ociSchema = z.object({
  // SMTP credentials (sending)
  OCI_SMTP_HOST: z.string().min(1),
  OCI_SMTP_PORT: z.coerce.number().int().positive().default(587),
  OCI_SMTP_USER: z.string().min(1),
  OCI_SMTP_PASSWORD: z.string().min(1),
  // API signing key (provisioning domains, DKIM and senders)
  OCI_TENANCY_OCID: z.string().min(1),
  OCI_USER_OCID: z.string().min(1),
  OCI_FINGERPRINT: z.string().min(1),
  OCI_PRIVATE_KEY: z.string().min(1),
  OCI_PRIVATE_KEY_PASSPHRASE: z.string().optional(),
  OCI_REGION: z.string().min(1),
  OCI_COMPARTMENT_OCID: z.string().min(1),
});

export type AppConfig = ReturnType<typeof loadConfig>;

function parse<T extends z.ZodType>(schema: T, env: Record<string, string | undefined>) {
  const parsed = schema.safeParse(env);
  return parsed.success
    ? { data: parsed.data as z.infer<T>, issues: [] }
    : { data: undefined, issues: parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`) };
}

export function loadConfig(env: Record<string, string | undefined>) {
  const base = parse(baseSchema, env);
  const oci = base.data?.EMAIL_DRIVER === "dev" ? undefined : parse(ociSchema, env);
  const issues = [...base.issues, ...(oci?.issues ?? [])];
  if (issues.length > 0) {
    throw new Error(`Invalid environment:\n${issues.join("\n")}`);
  }
  const b = base.data!;
  const o = oci?.data;

  return {
    databaseUrl: b.DATABASE_URL,
    appUrl: b.APP_URL,
    authSecret: b.BETTER_AUTH_SECRET,
    unsubscribeSecret: b.UNSUBSCRIBE_SECRET,
    email: o
      ? {
          driver: "oci" as const,
          spfInclude: b.OCI_SPF_INCLUDE,
          smtp: {
            host: o.OCI_SMTP_HOST,
            port: o.OCI_SMTP_PORT,
            user: o.OCI_SMTP_USER,
            password: o.OCI_SMTP_PASSWORD,
          },
          oci: {
            tenancyId: o.OCI_TENANCY_OCID,
            userId: o.OCI_USER_OCID,
            fingerprint: o.OCI_FINGERPRINT,
            // PEM keys are often stored on one line with literal "\n".
            privateKey: o.OCI_PRIVATE_KEY.replaceAll("\\n", "\n"),
            passphrase: o.OCI_PRIVATE_KEY_PASSPHRASE ?? null,
            region: o.OCI_REGION,
            compartmentId: o.OCI_COMPARTMENT_OCID,
          },
        }
      : { driver: "dev" as const, spfInclude: b.OCI_SPF_INCLUDE },
  };
}
