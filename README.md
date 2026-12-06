<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0a0f0c,50:141a17,100:3fd68c&height=200&section=header&text=Hermes&fontSize=64&fontColor=e6efe9&fontAlignY=36&desc=Self-hosted%2C%20multi-tenant%20email%20marketing&descSize=18&descAlignY=56&descColor=3fd68c&animation=fadeIn" width="100%" alt="Hermes" />
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=20&duration=2600&pause=900&color=3FD68C&center=true&vCenter=true&width=640&lines=Send+from+your+own+domain;DKIM+%C2%B7+SPF+%C2%B7+DMARC%2C+verified+for+you;One-click+unsubscribe+(RFC+8058);Idempotent+sends.+No+duplicates." alt="Send from your own domain · DKIM, SPF, DMARC · One-click unsubscribe" />
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3fd68c?style=for-the-badge&labelColor=0a0f0c" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-3fd68c?style=for-the-badge&logo=nextdotjs&logoColor=e6efe9&labelColor=0a0f0c" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/PostgreSQL-17-3fd68c?style=for-the-badge&logo=postgresql&logoColor=e6efe9&labelColor=0a0f0c" alt="PostgreSQL 17" />
  <img src="https://img.shields.io/badge/OCI-Email%20Delivery-3fd68c?style=for-the-badge&logo=oracle&logoColor=e6efe9&labelColor=0a0f0c" alt="OCI Email Delivery" />
  <img src="https://img.shields.io/badge/tested%20with-Vitest-3fd68c?style=for-the-badge&logo=vitest&logoColor=e6efe9&labelColor=0a0f0c" alt="Tested with Vitest" />
</p>

<p align="center">
  <a href="#-getting-started"><b>🚀 Getting started</b></a> ·
  <a href="#%EF%B8%8F-configuring-oci-email-delivery">OCI setup</a> ·
  <a href="#-architecture">Architecture</a> ·
  <a href="#-testing-tdd">Testing</a> ·
  <a href="#%EF%B8%8F-roadmap">Roadmap</a>
</p>

---

## 💡 What is Hermes

Open-source, multi-tenant email marketing built with **Next.js**, **PostgreSQL** and
**[OCI Email Delivery](https://docs.oracle.com/iaas/Content/Email/home.htm)**.
Each customer signs up, gets a workspace and sends from **their own domain**. All data (contacts, domains, senders, campaigns) is isolated per workspace.

```mermaid
flowchart LR
    A["1 · Sign up<br/>workspace created"] --> B["2 · Add a domain<br/>registered in OCI<br/>+ DKIM key"]
    B --> C["3 · Publish DNS<br/>DKIM · SPF · DMARC"]
    C --> D["4 · Verify<br/>DKIM in OCI<br/>SPF/DMARC in DNS"]
    D --> E["5 · Add senders<br/>news@yourcompany.com"]
    E --> F["6 · Contacts &<br/>campaigns"]

    classDef step fill:#141a17,stroke:#3fd68c,stroke-width:2px,color:#e6efe9;
    class A,B,C,D,E,F step;
```

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🌐 Your own domain</h3>
      Hermes registers the domain in OCI, generates the DKIM key and shows the exact DKIM (CNAME), SPF (TXT) and DMARC (TXT) records to publish.
    </td>
    <td width="33%" valign="top">
      <h3>✉️ Senders you control</h3>
      Sender addresses are approved in OCI and only allowed on verified domains.
    </td>
    <td width="33%" valign="top">
      <h3>📣 Campaigns done right</h3>
      Merge tags, signed unsubscribe links, RFC 8058 one-click <code>List-Unsubscribe</code> and idempotent sending: an interrupted send resumes without duplicates.
    </td>
  </tr>
</table>

Merge tags available in campaigns: `{{firstName}}`, `{{lastName}}`, `{{email}}`, `{{unsubscribeUrl}}`.

## 🧰 Stack

<p>
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,postgres,docker,vitest,githubactions&theme=dark" alt="Next.js, React, TypeScript, PostgreSQL, Docker, Vitest, GitHub Actions" />
</p>

| Concern  | Choice                                                         |
| -------- | -------------------------------------------------------------- |
| Web      | Next.js 16 (App Router, Server Actions, Cache Components)      |
| Auth     | Better Auth (email + password, sessions in Postgres)           |
| Database | PostgreSQL 17 + Drizzle ORM                                    |
| Email    | OCI Email Delivery: API (domains, DKIM, senders) + SMTP (send) |
| Tests    | Vitest, Testing Library, Testcontainers                        |

## 🚀 Getting started

Requirements: Node.js 22+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env      # set the secrets; use EMAIL_DRIVER=dev to start without OCI
pnpm db:up                # Postgres via docker compose (host port = POSTGRES_PORT)
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000 and create an account.

> [!WARNING]
> With `EMAIL_DRIVER=dev` no OCI account is needed: domains verify instantly and emails are printed to
> the server console. **Never use it in production.**

## ☁️ Configuring OCI Email Delivery

Hermes talks to OCI in two ways: the **API** to provision customers' domains, DKIM keys and senders, and
**SMTP** to send. Both run under your tenancy, so customers never need an OCI account.

<details open>
<summary><b>Step by step</b></summary>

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

</details>

> [!CAUTION]
> **Shared reputation:** every workspace sends through your tenancy. Watch OCI service limits
> (domains, senders, send rate) and abuse: one bad sender can affect everyone.

## 🧱 Architecture

```mermaid
flowchart LR
    APP["app/<br/>routes · pages<br/>server actions"] --> SVC["services<br/>(business rules)"]
    SVC --> PORTS{{"ports<br/>Repositories · Mailer<br/>EmailProvisioner · DnsResolver"}}
    PORTS --> DB[("Drizzle<br/>PostgreSQL")]
    PORTS --> OCI["OCI API + SMTP"]
    PORTS --> DNS["Public DNS"]
    PORTS -. tests .-> FAKE["In-memory fakes"]
    ROOT["services.ts<br/>composition root"] -. wires .-> PORTS

    classDef n fill:#141a17,stroke:#3fd68c,stroke-width:2px,color:#e6efe9;
    class APP,SVC,PORTS,DB,OCI,DNS,FAKE,ROOT n;
```

Services depend on **ports** (repositories, `Mailer`, `EmailProvisioner`, `DnsResolver`), never on Drizzle,
Nodemailer or the OCI SDK directly. Every service method takes the `workspaceId` and refuses records of
other workspaces. This keeps business rules fast to test and adapters swappable (e.g. the OCI HTTPS API
instead of SMTP).

<details>
<summary><b>📂 Folder structure</b></summary>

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

</details>

## 🧪 Testing (TDD)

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

> [!TIP]
> **Fedora / SELinux:** if Testcontainers fails with `Log stream ended and message "/.*Started.*/" was not
> received`, run with `TESTCONTAINERS_RYUK_PRIVILEGED=true`.

## 🗺️ Roadmap

- [x] Multi-tenant workspaces with sign-up/login
- [x] Customer domains (DKIM/SPF/DMARC) and approved senders via the OCI API
- [ ] Email verification and password reset
- [ ] Inviting teammates to a workspace
- [ ] Lists / segments and CSV import
- [ ] Background sending (queue + worker) respecting OCI rate limits
- [ ] Periodic DNS re-verification
- [ ] Bounce & complaint handling (OCI suppression list / events)
- [ ] Open/click tracking

## 📄 License

[MIT](LICENSE) © [Byte Code Group](https://github.com/Byte-Code-Group)

<p align="center">
  <a href="https://github.com/Byte-Code-Group"><img src="https://raw.githubusercontent.com/Byte-Code-Group/.github/main/assets/logo.png" width="64" alt="Byte Code Group" /></a>
  <br />
  <sub>Built by <a href="https://www.bytecodegroup.com.br"><b>Byte Code Group</b></a></sub>
</p>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:3fd68c,50:141a17,100:0a0f0c&height=110&section=footer" width="100%" alt="" />
</p>
