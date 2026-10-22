# Hermes

Open-source email marketing built with **Next.js**, **PostgreSQL** and
**[OCI Email Delivery](https://docs.oracle.com/iaas/Content/Email/home.htm)**.

- Contacts with subscribe/unsubscribe status
- Campaigns with merge tags (`{{firstName}}`, `{{lastName}}`, `{{email}}`, `{{unsubscribeUrl}}`)
- Signed unsubscribe links + RFC 8058 one-click `List-Unsubscribe` headers
- Idempotent sending: each `(campaign, contact)` delivery is recorded, so an interrupted send resumes without duplicates
- Dashboard protected by HTTP Basic auth

## Stack

| Concern  | Choice                                    |
| -------- | ----------------------------------------- |
| Web      | Next.js 16 (App Router, Server Actions)   |
| Database | PostgreSQL 17 + Drizzle ORM               |
| Email    | OCI Email Delivery over SMTP (Nodemailer) |
| Tests    | Vitest, Testing Library, Testcontainers   |

## Getting started

Requirements: Node.js 22+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env      # fill in the values
pnpm db:up                # Postgres via docker compose (host port = POSTGRES_PORT)
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000 and log in with `ADMIN_USER` / `ADMIN_PASSWORD`.

### Configuring OCI Email Delivery

1. In the OCI console, create an **Email Domain** and an **Approved Sender** for the address in `MAIL_FROM`.
2. Set up **SPF** and **DKIM** for the domain (needed for deliverability).
3. Generate **SMTP credentials** for an IAM user (Identity → Users → SMTP Credentials) and put them in
   `OCI_SMTP_USER` / `OCI_SMTP_PASSWORD`.
4. Use the SMTP endpoint of your region in `OCI_SMTP_HOST`, e.g. `smtp.email.sa-saopaulo-1.oci.oraclecloud.com`.
   Port `587` uses STARTTLS (default); `465` uses implicit TLS.

## Architecture

```
src/
  app/                 Next.js routes, pages and server actions (thin: parse input, call a service)
  components/          Client components; actions are injected as props so they are testable
  proxy.ts             Basic-auth gate for the dashboard
  server/
    contacts/          Contact domain, service, repository port + Drizzle adapter
    campaigns/         Campaign domain, templating, send use case, repository port + Drizzle adapter
    mail/              Mailer port + OCI SMTP adapter
    db/                Drizzle schema, client, migrations runner
    services.ts        Composition root — the only place wiring concrete adapters
  test/                Test helpers and in-memory fakes
drizzle/               SQL migrations
```

Services depend on **ports** (`ContactRepository`, `CampaignRepository`, `Mailer`), never on Drizzle or
Nodemailer directly. This keeps business rules fast to test and adapters swappable (e.g. the OCI HTTPS API
instead of SMTP).

## Testing (TDD)

Every behaviour starts as a failing test. Three Vitest projects:

| Command                 | Project       | What                                           |
| ----------------------- | ------------- | ---------------------------------------------- |
| `pnpm test`             | `unit` + `ui` | Domain, services (in-memory fakes), components |
| `pnpm test:integration` | `integration` | Drizzle repositories against a real Postgres   |
| `pnpm test:all`         | all           | Everything                                     |

**Contract tests** (`*.contract.ts`) describe how a repository must behave. The same suite runs against the
in-memory fake (unit) and the Drizzle adapter (integration), so the fakes used in service tests can't drift
from reality.

Integration tests start a disposable Postgres with Testcontainers. To use an existing database instead,
set `TEST_DATABASE_URL` (CI does this).

> **Fedora / SELinux:** if Testcontainers fails with `Log stream ended and message "/.*Started.*/" was not
> received`, run with `TESTCONTAINERS_RYUK_PRIVILEGED=true`.

## Roadmap

- [ ] Lists / segments and CSV import
- [ ] Background sending (queue + worker) respecting OCI rate limits
- [ ] Bounce & complaint handling (OCI suppression list / events)
- [ ] Open/click tracking
- [ ] Multi-user auth

## License

[MIT](LICENSE)
