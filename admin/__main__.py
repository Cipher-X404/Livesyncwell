import argparse, secrets
from waitress import serve
from .app import create_app
from .store import connect, digest, now

parser = argparse.ArgumentParser(description="LifeSyncWell Pressroom service")
parser.add_argument("--port", type=int, default=8000)
parser.add_argument(
    "--deliver-newsletter",
    action="store_true",
    help="Process one batch of up to 40 queued newsletter emails.",
)
parser.add_argument(
    "--grant-publisher",
    metavar="EMAIL",
    help="Grant publishing rights to an existing, externally verified contributor.",
)
parser.add_argument(
    "--revoke-publisher",
    metavar="EMAIL",
    help="Remove publishing rights; contributor access remains.",
)
parser.add_argument(
    "--invite-publisher",
    action="store_true",
    help="Issue a private, single-use publisher pass valid for 24 hours.",
)
args = parser.parse_args()
app = create_app()
from . import mailroom

if args.deliver_newsletter:
    with app.app_context():
        if not mailroom.ready():
            raise SystemExit(
                "Mail delivery paused: configure NEWSLETTER_URL, SMTP_HOST and SMTP_FROM."
            )
    print("Accepted by relay:", mailroom.deliver_batch(app))
elif args.invite_publisher:
    db = connect(app.config["DATABASE"])
    code = secrets.token_urlsafe(24)
    db.execute("DELETE FROM passes WHERE expires<?", (now(),))
    db.execute("INSERT INTO passes VALUES(?,?)", (digest(code), now() + 86400))
    db.commit()
    db.close()
    print("One-time publisher pass (24h). Deliver privately:\n" + code)
elif args.grant_publisher or args.revoke_publisher:
    email = (args.grant_publisher or args.revoke_publisher).strip().lower()
    db = connect(app.config["DATABASE"])
    role = "publisher" if args.grant_publisher else "contributor"
    r = db.execute("UPDATE users SET role=? WHERE email=?", (role, email))
    if not r.rowcount:
        raise SystemExit("No registered account with that email.")
    db.execute(
        "DELETE FROM sessions WHERE user_id=(SELECT id FROM users WHERE email=?)",
        (email,),
    )
    db.commit()
    db.close()
    print("Updated staff role:", role, "· Sign in again to continue.")
else:
    mailroom.start_worker(app)
    serve(
        app,
        host="0.0.0.0",
        port=args.port,
        max_request_body_size=131072,
        threads=4,
        channel_timeout=30,
        clear_untrusted_proxy_headers=True,
    )
