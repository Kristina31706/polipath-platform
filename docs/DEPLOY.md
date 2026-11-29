# Putting the platform online

This guide puts the whole platform (website, database, uploaded files, HTTPS) on one server that you control. Nothing depends on Moodle or any other website.

## What you need

1. **A domain name**, bought from any registrar (for example `polipath.com`, if it is free).
2. **A Linux server** (a "VPS") from any hosting company, with Ubuntu 24.04, at least 2 CPUs, 4 GB of memory and 40 GB of disk. For about 1,000 students this is enough. Choose a data centre in the EU.
3. About 30 minutes.

## Steps

### 1. Point the domain to the server

In the registrar's DNS settings add an **A record** for the domain (and one for `www` if you want it) with the server's IP address. It can take up to an hour to spread.

### 2. Install Docker on the server

Connect to the server (`ssh root@SERVER_IP`) and run:

```bash
curl -fsSL https://get.docker.com | sh
```

### 3. Get the code

```bash
git clone https://github.com/Kristina31706/polipath-platform.git
cd polipath-platform
```

### 4. Fill in the settings

```bash
cp .env.production.example .env.production
nano .env.production
```

Set `SITE_DOMAIN` to your domain and `DB_PASSWORD` to a long random string (letters and numbers only). Save with Ctrl+O, Enter, then Ctrl+X.

### 5. Start everything

```bash
docker compose --env-file .env.production up -d --build
```

The first start takes a few minutes. It builds the site, creates the database tables, loads the PoliTo programmes and forums, and gets an HTTPS certificate for your domain automatically.

### 6. Create your admin account

```bash
docker compose --env-file .env.production exec \
  -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD='a-long-password' -e ADMIN_NAME='Your name' \
  app npm run admin:create
```

Now open `https://your-domain`, sign in, and you will see **Teach** and **Admin** in the menu.

### 7. Fill in your details

Open **Admin > Site pages** and enter who runs the site, your address and a contact email. They appear in the privacy policy and terms of use, which you can also edit there. The built-in texts describe what the site really stores, but they are a starting point and not legal advice, so have them checked before you open the site to students.

### 8. Turn on email

The site sends three kinds of email: "forgotten password" links, the link that confirms a new member's address, and notices to you about contact messages and teaching applications. To send them it needs an email service (any provider that gives you "SMTP" details; many have a free tier that is enough for 1,000 students).

1. Create an account with an email service and verify your domain there, following their instructions. This step is what keeps your emails out of spam folders.
2. Put the details they give you in `.env.production`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM`.
3. Run `docker compose --env-file .env.production up -d` again.
4. Open **Admin > Site pages** and press "Send me a test email".

Until email is set up the site still works: an admin can create a temporary password for anyone under Admin > Users.

## Everyday tasks

| Task | Command (run inside the `polipath-platform` folder) |
| --- | --- |
| Update to the newest version | `git pull && docker compose --env-file .env.production up -d --build` |
| See what the site is doing | `docker compose --env-file .env.production logs -f app` |
| Restart | `docker compose --env-file .env.production restart` |

## Backups

Two things hold your data: the database and the uploaded files. Save both regularly and copy them off the server.

```bash
# Database
docker compose --env-file .env.production exec -T db pg_dump -U polipath polipath | gzip > backup-$(date +%F).sql.gz

# Uploaded files
docker run --rm -v polipath-platform_uploads:/data -v "$PWD":/out alpine tar czf /out/uploads-$(date +%F).tar.gz -C /data .
```

To restore a database backup into an empty installation:

```bash
gunzip -c backup-2027-01-01.sql.gz | docker compose --env-file .env.production exec -T db psql -U polipath polipath
```

## Good to know

- **Forgotten passwords.** With email turned on, people use "Forgot it?" on the sign-in page. Without it, an admin opens Admin > Users, picks the person and presses "Create temporary password".
- **Is it up?** `https://your-domain/api/health` answers `{"status":"ok"}` when the site and database work. Any free uptime monitor can watch that address and warn you.
- **Upload size.** `MAX_UPLOAD_MB` in `.env.production` sets the largest file (default 500 MB). Very long videos are better hosted on YouTube or Vimeo (unlisted) and pasted as a link in the lesson.
- **Running on one server only.** Sign-in rate limiting and uploaded files live on this one server. That is right for this size; it would need changes before running several copies behind a load balancer.
