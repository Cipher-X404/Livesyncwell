# The Pressroom — staff edition

The journal still builds to static HTML. The optional Pressroom is a **server application**, not a client-side password screen. It serves the journal and the staff desk from one origin using Python 3.11+, Flask, Waitress and SQLite. No npm, third-party authentication service, or external image host is needed.

## Run

From the repository root:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r admin/requirements.txt
python tools/build.py
python -m admin --port 8000
```

`/` always opens the public journal. Staff go directly to `/admin` (or `/login`) — no public navigation, homepage, newsletter or error page links to staff access. `/pressroom` is no longer a public tour. `/signup` remains a direct contributor-registration route; being unlisted is not a substitute for server-side permissions.

## Set up the first publisher

There are **no default accounts, passwords or automatic first-user privileges**. Public signup grants contributor access only. From a trusted operator shell, with the same database/environment as the server:

```sh
python -m admin --invite-publisher
```

Deliver the printed pass privately to the intended publisher. At `/signup`, expand **Have a publisher invitation?** and enter it with their chosen credentials. The pass is single-use and expires in 24 hours; only its digest is stored. Do not commit it or put it in a URL. For an already registered, independently verified staff member, use `python -m admin --grant-publisher EMAIL`. Use `--revoke-publisher EMAIL` to return the account to contributor status. Both role changes revoke its existing sessions. Emails are login identifiers, **not verified mailboxes**: verify staff identity outside the site before granting a role. Signup does not send email.

## Working surfaces

| Station | Capabilities |
| --- | --- |
| Story ledger | Search/filter the real edition. New private drafts and revisions of existing field notes. Preview, submit, return with private revision notes, discard, publish, and recover old published versions as new proofs. Stale writes are refused. The hand-authored research dispatch is readable and curatable, but not editable in the structured field-note editor. |
| Flatplan | Publish the ordered list of three homepage Selected reads. Change both headline lines, introduction and destination of each rotating cover. Art and associated films stay paired by department. |
| Film rack | Sequence the five existing films in the public screening room, without modifying the MP4 or the external providers. |
| Service desk | Publish or clear the front-desk bulletin on Contact. Inspect and download the existing A5 field-kit master. No new inbox, appointment records, payment ledger or reader tracking is introduced. |

The publisher-only **Circulation** link opens newsletter drafting, release, delivery status, failed-mail retry, cancellation and reader-removal tools.

A contributor sees their own drafts and actions. A publisher can review submitted proofs and change the live edition; **other authors’ private drafts remain private**. The public journal never includes working copy, account details, review notes or the private shift log. Reading Room, article pages, selected reads and sitemap include newly published stories. User edits are escaped plain text. Publication changes the **hosted edition immediately**, not files in Git. Re-running `tools/build.py` does not wipe the database or bake database changes into a static deployment.

## Deployment & persistence

- Serve this WSGI application, not the repository directory. Only public assets and known public pages are routed. Do not put a static fallback pointed at the repository ahead of it. A static-only host cannot authenticate users or publish edits.
- The default state file is `~/.local/share/lifesyncwell/pressroom.sqlite3`. Set `PRESSROOM_DB=/private/persistent/volume/pressroom.sqlite3` for deployment and all operator commands. Keep it outside the web root and out of source control. Seed stories are imported once per slug; subsequent edits are not overwritten. Use a single persistent deployment with local SQLite storage; use the SQLite backup API or an offline consistent backup (including WAL state), and test restoration.
- Terminate TLS at the public reverse proxy; set `PRESSROOM_HTTPS=1`. Use an explicit upstream Host allowlist and edge request limits. The app does not trust client-supplied forwarded IP headers, so behind a shared proxy its per-peer rate limit may be shared. Never expose plain HTTP sign-in to public users.
- Passwords use Werkzeug’s salted scrypt hashes. Eight-hour sessions use random opaque cookies with only token digests stored in SQLite; session IDs rotate at login. Mutations require a session-bound CSRF token. Secure deployments use HttpOnly, Secure, partitioned cookies to support the embedded preview. Anonymous and authenticated staff pages are not cached.
- Public content is structured for the existing three-section field notes. Generated field-kit PDFs, medical reference copy, payment links and the protected physician hero/footer remain repository-maintained. No analytics counts are simulated.

## Newsletter delivery

`/pages/newsletter.html` collects an explicit request, queues a confirmation email, and only adds the address to issue mailings after the reader opens the link **and confirms**. Both confirm and unsubscribe landing links are safe to open without automatically modifying a subscription. Removing an address also removes queued mail. Unconfirmed requests expire after 48 hours. No tracking pixels or subscriber export are used. Static-only builds display an honest offline fallback instead of a nonfunctional form.

Set these environment variables on the service, then restart it (put credentials in your deployment secret manager, not in Git):

| Variable | Purpose |
| --- | --- |
| `NEWSLETTER_URL` | Public **HTTPS origin**, e.g. `https://livesyncwell.com`. Confirmation and unsubscribe URLs never use a request-supplied Host. |
| `SMTP_FROM` | Plain sender mailbox verified with your relay. Configure the domain’s SPF/DKIM as required by the provider. |
| `SMTP_HOST` | Your outbound mail relay hostname. |
| `SMTP_MODE`, `SMTP_PORT` | `starttls` (default, port 587) or `ssl` (default port 465); TLS certificates are checked. |
| `SMTP_USER`, `SMTP_PASSWORD` | Relay credentials, if authentication is required. |

`python -m admin` processes up to 40 envelopes every 30 seconds in its worker. For another WSGI host, schedule `python -m admin --deliver-newsletter` regularly against the same database and environment. If SMTP is absent, new confirmations wait in the queue until expiry and the UI reports delivery paused. The operator must connect an actual relay for real emails. A failed or interrupted SMTP handoff is **not automatically retried**: inspect the relay logs and use Retry in Circulation to avoid accidental duplicates. Relay acceptance is not proof of inbox delivery. Pending confirmations and failure states are kept only in the private database.

## Verify

```sh
python -m unittest -v admin.test_workflow admin.test_circulation
python tools/build.py
python tools/check_site.py
```

Tests create temporary databases, not live staff accounts. They cover authentication, permissions, draft privacy, publication, revision conflicts, recovery, settings, and public route integration.

## Article comments

Each hosted field note (including newly published ones) and the research dispatch has a Reader Margin. No reader account or email is required. Comments start private. From **Edition control → Reader comments**, publishers can approve or discard a pending note, or remove a published one. Approval makes the note visible only on its article. Comments live in the same private SQLite database as the edition and should be included in the same backup/retention policy. Static exports contain no form or reader submissions.
