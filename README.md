# Hermes

Open-source, multi-tenant email marketing built with **Next.js**, **PostgreSQL** and
**[OCI Email Delivery](https://docs.oracle.com/iaas/Content/Email/home.htm)**.

Each customer signs up, gets a workspace and sends from **their own domain**:

1. **Sign up** — a personal workspace is created automatically.
2. **Add a domain** — Hermes registers it in OCI Email Delivery and generates a DKIM key.
3. **Publish DNS** — the app shows the exact DKIM (CNAME), SPF (TXT) and DMARC (TXT) records.
4. **Verify** — Hermes checks DKIM status in OCI and SPF/DMARC in public DNS.
5. **Add senders** — e.g. `news@yourcompany.com`, approved in OCI; only allowed on verified domains.
6. **Contacts & campaigns** — merge tags (`{{firstName}}`, `{{lastName}}`, `{{email}}`, `{{unsubscribeUrl}}`),
   signed unsubscribe links, RFC 8058 one-click `List-Unsubscribe`, and idempotent sending
   (an interrupted send resumes without duplicates).

All data (contacts, domains, senders, campaigns) is isolated per workspace.

## Stack

| Concern  | Choice                                                         |
| -------- | -------------------------------------------------------------- |
| Web      | Next.js 16 (App Router, Server Actions, Cache Components)      |
| Auth     | Better Auth (email + password, sessions in Postgres)           |
| Database | PostgreSQL 17 + Drizzle ORM                                    |
| Email    | OCI Email Delivery: API (domains, DKIM, senders) + SMTP (send) |
| Tests    | Vitest, Testing Library, Testcontainers                        |

## Getting started

Requirements: Node.js 22+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env      # set the secrets; use EMAIL_DRIVER=dev to start without OCI
pnpm db:up                # Postgres via docker compose (host port = POSTGRES_PORT)
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000 and create an account.

With `EMAIL_DRIVER=dev` no OCI account is needed: domains verify instantly and emails are printed to
the server console. **Never use it in production.**

### Configuring OCI Email Delivery

Hermes talks to OCI in two ways: the **API** to provision customers' domains, DKIM keys and senders, and
**SMTP** to send. Both run under your tenancy, so customers never need an OCI account.

1. Create a compartment for Hermes resources and put its OCID in `OCI_COMPARTMENT_OCID`.
2. Create an IAM user (or use an existing one) in a group with this policy:
   ```
   Allow group <hermes-group> to manage email-family in compartment <hermes-compartment>
   ```
3. Add an **API key** to that user and fill `OCI_TENANCY_OCID`, `OCI_USER_OCID`, `OCI_FINGERPRINT`,
   `OCI_PRIVATE_KEY` (PEM; `\n` escapes are accepted) and `OCI_REGION`.
4. Generate **SMTP credentials** for the user and fill `OCI_SMTP_USER` / `OCI_SMTP_PASSWORD`.
   Set `OCI_SMTP_HOST` to your region's endpoint, e.g. `smtp.email.sa-saopaulo-1.oci.oraclecloud.com`.
5. Check the SPF include for your realm in the OCI docs and set `OCI_SPF_INCLUDE` if it differs from
   `rp.oracleemaildelivery.com`.

> **Shared reputation:** every workspace sends through your tenancy. Watch OCI service limits
> (domains, senders, send rate) and abuse — one bad sender can affect everyone.

## Architecture

```
src/
  app/                 Next.js routes, pages and server actions (thin: parse input, call a service)
  components/          Client components; actions are injected as props so they are testable
  proxy.ts             Optimistic session-cookie gate (real checks happen in requireWorkspace)
  server/
    auth/              Better Auth setup, public-route rules
    workspaces/        Workspace per user (tenant boundary)
    domains/           Domain registration, DNS records, verification (DKIM/SPF/DMARC)
    senders/           Approved sender addresses on verified domains
    contacts/          Contacts, unsubscribe tokens
    campaigns/         Campaigns, templating, send use case
    mail/              Ports (Mailer, EmailProvisioner, DnsResolver) + OCI, DNS and dev adapters
    db/                Drizzle schema, client, migrations runner
    session.ts         requireWorkspace(): current user + workspace for pages and actions
    services.ts        Composition root — the only place wiring concrete adapters
  test/                Test helpers and in-memory fakes
drizzle/               SQL migrations
```

Services depend on **ports** (repositories, `Mailer`, `EmailProvisioner`, `DnsResolver`), never on Drizzle,
Nodemailer or the OCI SDK directly. Every service method takes the `workspaceId` and refuses records of
other workspaces. This keeps business rules fast to test and adapters swappable (e.g. the OCI HTTPS API
instead of SMTP).

## Testing (TDD)

Every behaviour starts as a failing test. Three Vitest projects:

| Command                 | Project       | What                                           |
| ----------------------- | ------------- | ---------------------------------------------- |
| `pnpm test`             | `unit` + `ui` | Domain, services (in-memory fakes), components |
| `pnpm test:integration` | `integration` | Repositories, auth and a full sign-up → send flow on real Postgres |
| `pnpm test:all`         | all           | Everything                                     |

**Contract tests** (`*.contract.ts`) describe how a repository must behave. The same suite runs against the
in-memory fake (unit) and the Drizzle adapter (integration), so the fakes used in service tests can't drift
from reality.

Integration tests start a disposable Postgres with Testcontainers. To use an existing database instead,
set `TEST_DATABASE_URL` (CI does this).

> **Fedora / SELinux:** if Testcontainers fails with `Log stream ended and message "/.*Started.*/" was not
> received`, run with `TESTCONTAINERS_RYUK_PRIVILEGED=true`.

## Roadmap

- [x] Multi-tenant workspaces with sign-up/login
- [x] Customer domains (DKIM/SPF/DMARC) and approved senders via the OCI API
- [ ] Email verification and password reset
- [ ] Inviting teammates to a workspace
- [ ] Lists / segments and CSV import
- [ ] Background sending (queue + worker) respecting OCI rate limits
- [ ] Periodic DNS re-verification
- [ ] Bounce & complaint handling (OCI suppression list / events)
- [ ] Open/click tracking

## License

[MIT](LICENSE)
