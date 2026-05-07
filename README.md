# TaxSmart GH — Production Deployment Guide

Ghana's AI-powered tax compliance platform. This guide covers everything needed to go live.

---

## QUICK START (Local / First Deploy)

```bash
# 1. Extract the zip and enter the folder
cd taxsmart-gh

# 2. Run the automated rebuild script (wipes old images, rebuilds fresh)
chmod +x REBUILD_FRESH.sh
./REBUILD_FRESH.sh

# 3. Visit:
#    Landing page:  http://localhost
#    Admin panel:   http://localhost/txsmrt-gh-mgmt-2025
#    API docs:      http://localhost/api/docs
```

**Default admin credentials (change immediately after first login):**
- Email: `admin@taxsmartgh.com`
- Password: `Admin@123456!`

---

## THINGS YOU MUST DO YOURSELF BEFORE GOING LIVE

### 1. CREATE A PAYSTACK ACCOUNT (Required for payments)

1. Go to **https://paystack.com** and create a business account
2. Complete KYC verification (requires Ghana business registration documents)
3. Go to **Settings → API Keys & Webhooks**
4. Copy your **Live Secret Key** (`sk_live_...`) and **Live Public Key** (`pk_live_...`)
5. Set webhook URL to: `https://yourdomain.com/api/v1/payments/webhook`
6. Add to your `.env` file:
   ```
   PAYSTACK_SECRET_KEY=sk_live_your_key_here
   PAYSTACK_PUBLIC_KEY=pk_live_your_key_here
   PAYSTACK_WEBHOOK_SECRET=your_webhook_secret_here
   ```
7. Create subscription plans in Paystack dashboard to match your plans (Free, Freelancer, Pro, Enterprise)
8. After creating plans, update plan codes in Admin Panel → Subscription Plans

### 2. GET AN OPENAI API KEY (Required for TaxMate AI)

1. Go to **https://platform.openai.com** and create an account
2. Go to **API Keys** and create a new secret key
3. Add billing information (usage is pay-per-use)
4. Add to your `.env` file:
   ```
   OPENAI_API_KEY=sk-your_openai_key_here
   OPENAI_MODEL=gpt-4o
   ```
5. Without this key, the AI consultant page will show an error message instead of refusing silently

### 3. SET UP EMAIL (Required for verification emails, password resets)

**Option A: Gmail (easiest for testing)**
1. Enable 2FA on your Gmail account
2. Go to Google Account → Security → App Passwords
3. Create an app password for "Mail"
4. Add to `.env`:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=youremail@gmail.com
   SMTP_PASSWORD=your_app_password_here
   SMTP_FROM_EMAIL=noreply@taxsmartgh.com
   SMTP_FROM_NAME=TaxSmart GH
   ```

**Option B: SendGrid (recommended for production)**
1. Create account at **https://sendgrid.com**
2. Verify your sending domain
3. Create an API key with "Mail Send" permission
4. Add to `.env`:
   ```
   SMTP_HOST=smtp.sendgrid.net
   SMTP_PORT=587
   SMTP_USER=apikey
   SMTP_PASSWORD=your_sendgrid_api_key
   ```

### 4. DEPLOY TO A REAL SERVER

**Recommended: DigitalOcean Droplet or AWS EC2**

Minimum specs: 2 vCPU, 4GB RAM, 40GB SSD (Ubuntu 22.04)

```bash
# On your server:
# 1. Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# 2. Install Docker Compose
sudo apt-get install docker-compose-plugin

# 3. Clone or upload your project
scp -r taxsmart-gh user@your_server_ip:/home/user/

# 4. SSH into server
ssh user@your_server_ip
cd taxsmart-gh

# 5. Edit your .env file with real credentials
nano .env

# 6. Run the rebuild script
chmod +x REBUILD_FRESH.sh
./REBUILD_FRESH.sh
```

### 5. SET UP A DOMAIN & SSL (HTTPS)

```bash
# 1. Point your domain A record to your server IP in your DNS provider
#    (GoDaddy, Cloudflare, etc.)
#    A record: yourdomain.com → YOUR_SERVER_IP

# 2. Install Certbot for free SSL
sudo apt-get install certbot

# 3. Get SSL certificate (stops Docker first, runs on port 80)
sudo docker-compose down
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
sudo docker-compose up -d

# 4. Update nginx.conf to enable HTTPS (uncomment the SSL section)
# 5. Update your .env:
#    FRONTEND_URL=https://yourdomain.com
#    VITE_API_URL=https://yourdomain.com/api/v1
```

### 6. UPDATE YOUR .env FILE (Complete example)

```env
# ── Database ──────────────────────────────────────────────
POSTGRES_DB=taxsmart_gh
POSTGRES_USER=taxsmart
POSTGRES_PASSWORD=CHANGE_THIS_STRONG_PASSWORD_123!

# ── Redis ─────────────────────────────────────────────────
REDIS_PASSWORD=CHANGE_THIS_REDIS_PASSWORD_456!

# ── Security (generate with: openssl rand -hex 32) ────────
SECRET_KEY=GENERATE_A_RANDOM_64_CHARACTER_STRING_HERE

# ── Admin Panel ───────────────────────────────────────────
ADMIN_SLUG=txsmrt-gh-mgmt-2025
SUPER_ADMIN_EMAIL=your_real_admin_email@company.com
SUPER_ADMIN_PASSWORD=YourStrongPassword@2026!

# ── Your Domain ───────────────────────────────────────────
FRONTEND_URL=https://yourdomain.com
VITE_API_URL=https://yourdomain.com/api/v1
ENVIRONMENT=production

# ── Paystack (from Step 1) ────────────────────────────────
PAYSTACK_SECRET_KEY=sk_live_xxxxxxxxxxxxxxxxxxxx
PAYSTACK_PUBLIC_KEY=pk_live_xxxxxxxxxxxxxxxxxxxx
PAYSTACK_WEBHOOK_SECRET=your_webhook_secret

# ── OpenAI (from Step 2) ─────────────────────────────────
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx
OPENAI_MODEL=gpt-4o

# ── Email (from Step 3) ──────────────────────────────────
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM_NAME=TaxSmart GH
SMTP_FROM_EMAIL=noreply@yourdomain.com
```

### 7. FIRST-TIME ADMIN SETUP (do after going live)

Log into Admin Panel → `https://yourdomain.com/txsmrt-gh-mgmt-2025`

**In order, do these:**

1. **Change your admin password** — Profile → Change Password
2. **Update CMS content** — Content Manager → edit all text, upload logo, hero image
3. **Add subscription plans** — Subscription Plans → link Paystack plan codes
4. **Update tax rates** — Tax Rates Manager → verify all 2026 GRA rates are current
5. **Add testimonials** — Testimonials → add real customer reviews
6. **Update policies** — Policies & Legal → review/customise Terms, Privacy, Cookie
7. **Set theme colors** — Theme & Colors → match your brand
8. **Send welcome notification** — Send Notifications → "Welcome to TaxSmart GH" to all users

---

## ARCHITECTURE

```
nginx (port 80/443)
├── /api/*         → FastAPI backend (port 8000)
├── /*             → React frontend (Nginx static files)
└── /uploads/*     → Uploaded files served by backend

PostgreSQL         → All business data
Redis              → JWT blacklist, sessions, Celery queue
Celery Worker      → Background tasks (email, reminders)
Celery Beat        → Scheduled tasks (deadline alerts, daily digest)
```

## SUBSCRIPTION PLANS & FEATURES

| Feature | Free | Freelancer | Pro | Enterprise |
|---------|------|------------|-----|------------|
| Tax Returns | Basic | Unlimited | Unlimited | Unlimited |
| AI Tax Assistant | ✗ | ✓ | ✓ | ✓ |
| PAYE & VAT | Basic | Full | Full | Full |
| Document Storage | — | 5GB | 20GB | Custom |
| Client Management | ✗ | ✗ | ✓ | ✓ |
| Team Members | 1 | 1 | 10 | Unlimited |
| API Access | ✗ | ✗ | ✓ | ✓ |

## GRA TAX RATES (Pre-loaded for 2026)

All rates are seeded automatically. Update in Admin Panel → Tax Rates Manager:
- VAT Standard: 15%
- NHIL: 2.5%
- GETFund: 2.5%
- PAYE: 0% – 35% (6 bands)
- CIT Standard: 25%
- CIT Mining/Petroleum: 35%
- WHT Dividends: 8%
- WHT Services: 5%
- WHT Supply: 3%
- SSNIT Employer: 13%
- SSNIT Employee: 5.5%

## SUPPORT & CUSTOMISATION

- All landing page text: Admin → Content Manager
- Colors & branding: Admin → Theme & Colors
- Legal policies: Admin → Policies & Legal
- Tax rates: Admin → Tax Rates Manager (updates apply immediately to all calculations)
- Subscription pricing: Admin → Subscription Plans

## TROUBLESHOOTING

**Backend not starting:** `docker-compose logs backend`
**Frontend build fails:** `docker-compose logs frontend`
**Database issues:** `docker-compose logs db`
**Complete reset:** `./REBUILD_FRESH.sh`

For urgent issues: check `/api/docs` for API documentation.
