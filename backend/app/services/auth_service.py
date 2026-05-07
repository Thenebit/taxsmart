"""Auth service — bootstrap super admin on first run."""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import structlog

from app.core.database import AsyncSessionLocal
from app.core.security import get_password_hash
from app.core.config import settings
from app.models import User, UserRole, AdminUser

logger = structlog.get_logger()


async def bootstrap_super_admin():
    """Create super admin on first startup if not exists."""
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(
                select(User).where(User.email == settings.SUPER_ADMIN_EMAIL)
            )
            existing = result.scalar_one_or_none()

            if not existing:
                user = User(
                    email=settings.SUPER_ADMIN_EMAIL,
                    hashed_password=get_password_hash(settings.SUPER_ADMIN_PASSWORD),
                    full_name="Super Administrator",
                    role=UserRole.SUPER_ADMIN,
                    is_active=True,
                    is_email_verified=True,
                )
                db.add(user)
                await db.flush()

                admin = AdminUser(
                    user_id=user.id,
                    is_super_admin=True,
                    can_manage_users=True,
                    can_manage_content=True,
                    can_manage_payments=True,
                    can_approve_refunds=True,
                    can_view_audit_logs=True,
                    can_manage_tax_laws=True,
                )
                db.add(admin)
                await db.commit()
                logger.info("super_admin_bootstrapped", email=settings.SUPER_ADMIN_EMAIL)
            else:
                logger.info("super_admin_exists", email=settings.SUPER_ADMIN_EMAIL)

            # Seed default CMS content if empty
            await _seed_default_cms(db)
            # Seed default subscription plans if empty
            await _seed_default_plans(db)
            # Seed default policies if empty
            await _seed_default_policies(db)
            # Seed default testimonials if empty
            await _seed_default_testimonials(db)
            await db.commit()

        except Exception as e:
            logger.error("bootstrap_failed", error=str(e))


async def _seed_default_cms(db: AsyncSession):
    from app.models import CMSContent
    from sqlalchemy import func

    count = await db.scalar(select(func.count(CMSContent.id)))
    if count and count > 0:
        return

    defaults = [
        # ── Hero ──────────────────────────────────────────────────────────
        {"key": "hero_badge", "section": "landing", "content_type": "text",
         "value": "Ghana's #1 AI-Powered Tax Platform — 2026"},
        {"key": "hero_title", "section": "landing", "content_type": "text",
         "value": "File Ghana Taxes Smarter. Grow Faster."},
        {"key": "hero_subtitle", "section": "landing", "content_type": "text",
         "value": "AI-powered VAT, PAYE, CIT and WHT compliance for Ghanaian businesses. Auto-calculate, file, and stay ahead of GRA deadlines in 2026."},
        {"key": "hero_cta_primary", "section": "landing", "content_type": "text",
         "value": "Start for Free"},
        {"key": "hero_cta_secondary", "section": "landing", "content_type": "text",
         "value": "See How It Works"},
        # ── Ticker ────────────────────────────────────────────────────────
        {"key": "ticker_text", "section": "landing", "content_type": "text",
         "value": "VAT Standard Rate: 15%  •  PAYE Top Rate: 35%  •  CIT Rate: 25%  •  WHT Dividends: 8%  •  SSNIT Employer: 13%  •  SSNIT Employee: 5.5%  •  GRA Deadline Alerts  •  TaxMate AI 24/7"},
        # ── Stats ─────────────────────────────────────────────────────────
        {"key": "stat_businesses", "section": "landing", "content_type": "text",
         "value": "2,000+"},
        {"key": "stat_businesses_label", "section": "landing", "content_type": "text",
         "value": "Ghana Businesses Served"},
        {"key": "stat_compliance", "section": "landing", "content_type": "text",
         "value": "95%"},
        {"key": "stat_compliance_label", "section": "landing", "content_type": "text",
         "value": "Compliance Rate"},
        {"key": "stat_savings", "section": "landing", "content_type": "text",
         "value": "50%+"},
        {"key": "stat_savings_label", "section": "landing", "content_type": "text",
         "value": "Tax Savings Found"},
        {"key": "stat_support", "section": "landing", "content_type": "text",
         "value": "24/7"},
        {"key": "stat_support_label", "section": "landing", "content_type": "text",
         "value": "AI Support Coverage"},
        # ── Features section ──────────────────────────────────────────────
        {"key": "features_title", "section": "landing", "content_type": "text",
         "value": "Built for Ghana Tax Compliance"},
        {"key": "features_subtitle", "section": "landing", "content_type": "text",
         "value": "AI combined with deep knowledge of 2026 GRA regulations and Ghana tax law."},
        # ── Testimonials section ──────────────────────────────────────────
        {"key": "testimonials_title", "section": "landing", "content_type": "text",
         "value": "What Our Users Say"},
        {"key": "testimonials_subtitle", "section": "landing", "content_type": "text",
         "value": "Trusted by thousands of Ghanaian businesses and accountants"},
        # ── Pricing section ───────────────────────────────────────────────
        {"key": "pricing_title", "section": "landing", "content_type": "text",
         "value": "Simple, Transparent Pricing"},
        {"key": "pricing_subtitle", "section": "landing", "content_type": "text",
         "value": "All plans include a 14-day free trial. No credit card required."},
        # ── CTA ───────────────────────────────────────────────────────────
        {"key": "cta_title", "section": "landing", "content_type": "text",
         "value": "Ready to File Smarter in 2026?"},
        {"key": "cta_subtitle", "section": "landing", "content_type": "text",
         "value": "Join 2,000+ Ghanaian businesses. Start free today — no credit card needed."},
        # ── About ─────────────────────────────────────────────────────────
        {"key": "about_title", "section": "about", "content_type": "text",
         "value": "About TaxSmart GH"},
        {"key": "about_story", "section": "about", "content_type": "html",
         "value": "<p>TaxSmart GH was founded with a single mission: to make Ghana tax compliance simple, affordable, and accessible to every business owner and individual.</p><p>We understand the challenges Ghanaian businesses face — complex tax laws, changing regulations, and the burden of manual filing. That's why we built an AI-powered platform that handles the heavy lifting for you.</p>"},
        {"key": "about_mission", "section": "about", "content_type": "text",
         "value": "To democratize tax compliance for every Ghanaian business through technology."},
        {"key": "about_vision", "section": "about", "content_type": "text",
         "value": "A Ghana where every business is tax compliant, penalty-free, and financially empowered."},
        # ── Contact ───────────────────────────────────────────────────────
        {"key": "contact_address", "section": "contact", "content_type": "text",
         "value": "15 Independence Avenue, Accra, Ghana"},
        {"key": "contact_email", "section": "contact", "content_type": "text",
         "value": "support@taxsmartgh.com"},
        {"key": "contact_phone", "section": "contact", "content_type": "text",
         "value": "+233 20 000 0000"},
        {"key": "contact_hours", "section": "contact", "content_type": "text",
         "value": "Monday – Friday: 8:00 AM – 6:00 PM GMT"},
        # ── Footer ────────────────────────────────────────────────────────
        {"key": "footer_tagline", "section": "footer", "content_type": "text",
         "value": "AI-powered tax filing and compliance platform built for Ghana's businesses and freelancers. Updated for 2026."},
        {"key": "footer_copyright", "section": "footer", "content_type": "text",
         "value": "TaxSmart GH Ltd. All rights reserved. Registered in Ghana."},
        {"key": "footer_facebook", "section": "footer", "content_type": "text", "value": ""},
        {"key": "footer_twitter", "section": "footer", "content_type": "text", "value": ""},
        {"key": "footer_linkedin", "section": "footer", "content_type": "text", "value": ""},
        {"key": "footer_instagram", "section": "footer", "content_type": "text", "value": ""},
    ]

    for d in defaults:
        db.add(CMSContent(**d))


async def _seed_default_plans(db: AsyncSession):
    from app.models import SubscriptionPlanConfig
    from sqlalchemy import func

    count = await db.scalar(select(func.count(SubscriptionPlanConfig.id)))
    if count and count > 0:
        return

    plans = [
        {"plan_key": "free", "name": "Free", "price_monthly": 0, "price_annual": 0, "features": ["File tax returns", "Track income & expenses", "Basic tax calculator", "GRA form generation", "Community access"], "is_popular": False, "display_order": 1, "max_transactions": 50, "max_employees": 1, "max_users": 1},
        {"plan_key": "freelancer", "name": "Freelancer", "price_monthly": 49, "price_annual": 39 * 12, "features": ["Everything in Free", "Unlimited tax returns", "AI Tax Assistant", "Deduction optimizer", "PAYE & VAT support", "Email support", "Document storage 5GB"], "is_popular": True, "display_order": 2, "max_transactions": -1, "max_employees": 5, "max_users": 1},
        {"plan_key": "pro", "name": "Pro Accountant", "price_monthly": 149, "price_annual": 119 * 12, "features": ["Everything in Freelancer", "Client management", "Bulk tax processing", "Team collaboration", "Advanced reporting", "API access", "Priority support", "Document storage 20GB"], "is_popular": False, "display_order": 3, "max_transactions": -1, "max_employees": -1, "max_users": 10},
        {"plan_key": "enterprise", "name": "Enterprise", "price_monthly": 0, "price_annual": 0, "features": ["Everything in Pro", "Unlimited Pro members", "Custom integrations", "Onboarding for teams", "Compliance monitoring", "Dedicated account rep", "SLA agreement", "Custom storage"], "is_popular": False, "display_order": 4, "max_transactions": -1, "max_employees": -1, "max_users": -1},
    ]

    for p in plans:
        db.add(SubscriptionPlanConfig(**p))


async def _seed_default_testimonials(db: AsyncSession):
    """Seed default testimonials so landing page has content from day one."""
    from app.models import Testimonial
    from sqlalchemy import func

    count = await db.scalar(select(func.count(Testimonial.id)))
    if count and count > 0:
        return

    testimonials = [
        {
            "name": "Kofi Asante",
            "role": "Retail Business Owner, Accra",
            "content": "TaxSmart GH saved us hours every month. Filing VAT used to take 2 days, now it takes 20 minutes. The AI knows exactly what we need.",
            "rating": 5,
            "is_active": True,
            "display_order": 1,
        },
        {
            "name": "Ama Serwaa",
            "role": "Accountant, Kumasi",
            "content": "I was so overwhelmed doing client taxes. TaxSmart GH automated everything. My clients love the detailed reports and fast turnaround.",
            "rating": 5,
            "is_active": True,
            "display_order": 2,
        },
        {
            "name": "Kwabena Ofori",
            "role": "Tech Entrepreneur, Accra",
            "content": "The compliance health check flagged GHS 12,000 in penalties I did not know about. This platform literally saved my business money.",
            "rating": 5,
            "is_active": True,
            "display_order": 3,
        },
        {
            "name": "Abena Darko",
            "role": "Tax Consultant, Takoradi",
            "content": "The PAYE calculator saves my team 3 hours per client each month. The WHT certificate generator is flawless. Highly recommended.",
            "rating": 5,
            "is_active": True,
            "display_order": 4,
        },
        {
            "name": "Yaw Boateng",
            "role": "SME Owner, Kumasi",
            "content": "Filing VAT returns used to take days. Now 30 minutes. The AI explains Ghana tax law in plain language. Every business owner needs this.",
            "rating": 5,
            "is_active": True,
            "display_order": 5,
        },
    ]

    for t in testimonials:
        db.add(Testimonial(**t))


async def _seed_default_policies(db: AsyncSession):
    from app.models import Policy
    from sqlalchemy import func

    count = await db.scalar(select(func.count(Policy.id)))
    if count and count > 0:
        return

    TERMS_CONTENT = """
<h1>Terms of Service</h1>
<p><strong>Effective Date:</strong> January 1, 2025 &nbsp;|&nbsp; <strong>Version:</strong> 1.0</p>
<p>Please read these Terms of Service carefully before using TaxSmart GH. By creating an account or using our platform, you agree to be bound by these terms.</p>

<h2>1. About TaxSmart GH</h2>
<p>TaxSmart GH is an AI-powered tax compliance and accounting platform developed to help Ghanaian businesses and individuals manage their tax obligations efficiently. We are registered in Ghana and operate in compliance with Ghanaian law.</p>

<h2>2. Acceptance of Terms</h2>
<p>By accessing or using TaxSmart GH, you confirm that:</p>
<ul>
<li>You are at least 18 years of age.</li>
<li>You have the legal authority to enter into this agreement on behalf of yourself or your business.</li>
<li>You have read, understood, and agree to be bound by these Terms and our Privacy Policy.</li>
</ul>
<p>If you do not agree to these terms, you must not use our platform.</p>

<h2>3. Description of Services</h2>
<p>TaxSmart GH provides the following services:</p>
<ul>
<li><strong>Tax Computation:</strong> Automated calculation of VAT, PAYE, Corporate Income Tax (CIT), Withholding Tax (WHT), and SSNIT contributions in accordance with Ghana Revenue Authority (GRA) guidelines.</li>
<li><strong>Tax Filing Assistance:</strong> Tools to prepare and review tax returns for submission to the GRA.</li>
<li><strong>AI Tax Consultant:</strong> An AI-powered assistant (TaxMate) that answers questions strictly related to Ghana taxation and GRA regulations.</li>
<li><strong>Document Management:</strong> Secure storage for tax-related documents, receipts, and GRA correspondence.</li>
<li><strong>Payroll Processing:</strong> PAYE computation, payslip generation, and SSNIT tracking.</li>
<li><strong>Financial Reporting:</strong> Generation of financial statements and tax position reports.</li>
</ul>

<h2>4. User Account Responsibilities</h2>
<p>You are responsible for:</p>
<ul>
<li>Providing accurate and truthful information when registering and using the platform.</li>
<li>Maintaining the confidentiality of your login credentials.</li>
<li>All activities that occur under your account.</li>
<li>Notifying us immediately of any unauthorised access to your account.</li>
<li>Ensuring compliance with all applicable Ghana Revenue Authority requirements.</li>
</ul>

<h2>5. Subscription and Payment</h2>
<p>Access to certain features requires a paid subscription. By subscribing:</p>
<ul>
<li>You authorise us to charge your chosen payment method at the applicable subscription rate.</li>
<li>Subscription fees are billed in Ghana Cedis (GHS) and are non-refundable except as set out in our Refund Policy.</li>
<li>We reserve the right to change subscription pricing with 30 days notice.</li>
<li>Failure to pay may result in suspension or termination of your account.</li>
</ul>

<h2>6. Acceptable Use</h2>
<p>You agree not to:</p>
<ul>
<li>Use the platform to file false or fraudulent tax returns.</li>
<li>Attempt to gain unauthorised access to our systems or other users accounts.</li>
<li>Reverse-engineer, decompile, or attempt to extract the source code of our software.</li>
<li>Use the platform for any unlawful purpose or in violation of any Ghanaian law.</li>
<li>Share your account credentials with third parties.</li>
</ul>

<h2>7. AI Disclaimer</h2>
<p>The TaxMate AI assistant is designed to provide general guidance on Ghana tax matters only. It does not constitute legal or professional tax advice. For complex tax situations, decisions involving significant financial amounts, or formal GRA disputes, you should consult a qualified Ghanaian tax professional or legal adviser. TaxSmart GH accepts no liability for actions taken based solely on AI-generated responses.</p>

<h2>8. Data Accuracy</h2>
<p>While we strive to keep our tax rate calculations and GRA form templates up to date, tax laws change frequently. You are responsible for verifying that any tax return prepared using our platform is accurate and compliant before submission to the GRA. TaxSmart GH does not accept liability for penalties arising from incorrect filings.</p>

<h2>9. Intellectual Property</h2>
<p>All content, software, designs, logos, and materials on the TaxSmart GH platform are the intellectual property of TaxSmart GH Ltd. You may not copy, distribute, or create derivative works without our express written permission.</p>

<h2>10. Termination</h2>
<p>We reserve the right to suspend or terminate your account at our discretion if you breach these Terms. Upon termination, your access to the platform will cease. You may export your data before termination using the Data Export feature in Settings.</p>

<h2>11. Limitation of Liability</h2>
<p>To the maximum extent permitted by Ghanaian law, TaxSmart GH shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the platform, including but not limited to loss of data, lost profits, or GRA penalties.</p>

<h2>12. Governing Law</h2>
<p>These Terms are governed by the laws of the Republic of Ghana. Any disputes shall be subject to the exclusive jurisdiction of the courts of Ghana.</p>

<h2>13. Changes to These Terms</h2>
<p>We may update these Terms from time to time. We will notify you of material changes by email or through a notice on the platform. Continued use of TaxSmart GH after changes take effect constitutes your acceptance of the revised Terms.</p>

<h2>14. Contact Us</h2>
<p>If you have questions about these Terms, please contact us at:</p>
<ul>
<li><strong>Email:</strong> legal@taxsmartgh.com</li>
<li><strong>Address:</strong> TaxSmart GH Ltd, Accra, Ghana</li>
</ul>
"""

    PRIVACY_CONTENT = """
<h1>Privacy Policy</h1>
<p><strong>Effective Date:</strong> January 1, 2025 &nbsp;|&nbsp; <strong>Version:</strong> 1.0</p>
<p>TaxSmart GH Ltd (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, store, and share your personal information when you use the TaxSmart GH platform.</p>

<h2>1. Information We Collect</h2>
<h3>1.1 Information You Provide</h3>
<ul>
<li><strong>Account Information:</strong> Full name, email address, phone number, and password when you register.</li>
<li><strong>Business Information:</strong> Business name, TIN (Tax Identification Number), VAT registration number, business address, industry type, and fiscal year end.</li>
<li><strong>Financial Data:</strong> Transaction records, income and expense details, payroll information, and tax computation data you enter into the platform.</li>
<li><strong>Documents:</strong> Receipts, invoices, contracts, and other documents you upload to the Document Storage feature.</li>
<li><strong>Payment Information:</strong> Payment card or mobile money details processed securely through Paystack (we do not store your full card details).</li>
<li><strong>Communications:</strong> Messages you send us through the contact form or support channels.</li>
</ul>
<h3>1.2 Information Collected Automatically</h3>
<ul>
<li><strong>Usage Data:</strong> Pages visited, features used, time spent on the platform, and actions taken.</li>
<li><strong>Device Information:</strong> Browser type, operating system, IP address, and device identifiers.</li>
<li><strong>Log Data:</strong> Server logs including timestamps, error reports, and access records.</li>
</ul>

<h2>2. How We Use Your Information</h2>
<p>We use your information to:</p>
<ul>
<li>Provide, operate, and improve the TaxSmart GH platform and its features.</li>
<li>Calculate tax liabilities and prepare tax returns on your behalf.</li>
<li>Send you important notifications about deadlines, filing reminders, and account activity.</li>
<li>Process your subscription payments through Paystack.</li>
<li>Respond to your support requests and enquiries.</li>
<li>Train and improve our AI Tax Assistant (TaxMate) using anonymised and aggregated data.</li>
<li>Comply with our legal obligations under Ghanaian law.</li>
<li>Detect and prevent fraud, unauthorised access, and security breaches.</li>
</ul>

<h2>3. Legal Basis for Processing</h2>
<p>We process your personal data on the following legal bases:</p>
<ul>
<li><strong>Contractual Necessity:</strong> Processing required to provide the services you have subscribed to.</li>
<li><strong>Legal Obligation:</strong> Processing required to comply with Ghanaian tax, financial, and data protection laws.</li>
<li><strong>Legitimate Interests:</strong> Improving our platform, preventing fraud, and ensuring security.</li>
<li><strong>Consent:</strong> For marketing communications, where we will always ask for your explicit consent.</li>
</ul>

<h2>4. How We Share Your Information</h2>
<p>We do not sell your personal data. We share your information only in these limited circumstances:</p>
<ul>
<li><strong>Ghana Revenue Authority (GRA):</strong> When you initiate a tax filing, relevant data is submitted to the GRA on your behalf.</li>
<li><strong>Paystack:</strong> Payment data is processed by Paystack, our PCI-DSS compliant payment processor. See Paystack's Privacy Policy at paystack.com.</li>
<li><strong>OpenAI:</strong> Queries to the TaxMate AI assistant are processed by OpenAI. We send only the content of your question and anonymised business context. We do not send your TIN, personal identification, or sensitive financial data to OpenAI.</li>
<li><strong>Service Providers:</strong> Trusted third-party providers who assist us in operating our platform (hosting, email, analytics), all bound by data processing agreements.</li>
<li><strong>Legal Requirements:</strong> Where required by Ghanaian law, court order, or regulatory authority.</li>
</ul>

<h2>5. Data Security</h2>
<p>We take the security of your data seriously. Our security measures include:</p>
<ul>
<li>All data transmitted between your browser and our servers is encrypted using TLS/SSL.</li>
<li>Passwords are hashed using industry-standard bcrypt encryption and never stored in plain text.</li>
<li>Access to our systems is protected by multi-factor authentication and role-based access controls.</li>
<li>All audit logs are immutably stored with SHA-256 hash chaining to detect tampering.</li>
<li>Regular security audits and vulnerability assessments.</li>
<li>Data is stored on secure servers hosted in compliant facilities.</li>
</ul>

<h2>6. Data Retention</h2>
<p>We retain your personal data for as long as your account is active and for a period of 7 years after account closure, in accordance with Ghanaian tax record-keeping requirements. You may request deletion of your account and personal data by contacting privacy@taxsmartgh.com, subject to our legal retention obligations.</p>

<h2>7. Your Rights</h2>
<p>You have the following rights regarding your personal data:</p>
<ul>
<li><strong>Right of Access:</strong> Request a copy of the personal data we hold about you.</li>
<li><strong>Right of Rectification:</strong> Request correction of inaccurate or incomplete data.</li>
<li><strong>Right of Erasure:</strong> Request deletion of your personal data, subject to legal retention requirements.</li>
<li><strong>Right to Data Portability:</strong> Export your data in a machine-readable format using the Data Export feature in Settings.</li>
<li><strong>Right to Object:</strong> Object to processing of your data for marketing purposes at any time.</li>
</ul>
<p>To exercise any of these rights, contact us at privacy@taxsmartgh.com. We will respond within 30 days.</p>

<h2>8. Cookies</h2>
<p>We use cookies and similar tracking technologies. Please see our Cookie Policy for full details.</p>

<h2>9. Children's Privacy</h2>
<p>TaxSmart GH is not intended for use by persons under the age of 18. We do not knowingly collect personal data from children. If you believe a child has provided us with personal data, please contact us immediately.</p>

<h2>10. Changes to This Policy</h2>
<p>We may update this Privacy Policy from time to time. We will notify you of significant changes by email or by posting a prominent notice on the platform. The updated policy will include the revision date at the top.</p>

<h2>11. Contact Us</h2>
<p>For privacy-related enquiries or to exercise your rights, contact our Data Protection Officer:</p>
<ul>
<li><strong>Email:</strong> privacy@taxsmartgh.com</li>
<li><strong>Address:</strong> Data Protection Officer, TaxSmart GH Ltd, Accra, Ghana</li>
</ul>
"""

    COOKIE_CONTENT = """
<h1>Cookie Policy</h1>
<p><strong>Effective Date:</strong> January 1, 2025 &nbsp;|&nbsp; <strong>Version:</strong> 1.0</p>
<p>This Cookie Policy explains what cookies are, how TaxSmart GH uses them, and your choices regarding cookies.</p>

<h2>1. What Are Cookies?</h2>
<p>Cookies are small text files that are stored on your device (computer, tablet, or mobile phone) when you visit a website. They help the website remember information about your visit, making your next visit easier and the site more useful to you.</p>

<h2>2. How We Use Cookies</h2>
<p>TaxSmart GH uses cookies for the following purposes:</p>

<h3>2.1 Strictly Necessary Cookies</h3>
<p>These cookies are essential for the platform to function. Without them, you cannot log in, access secure areas, or use core features. They cannot be disabled.</p>
<table>
<tr><th>Cookie Name</th><th>Purpose</th><th>Duration</th></tr>
<tr><td>ts_access_token</td><td>Stores your authentication token to keep you logged in</td><td>30 minutes</td></tr>
<tr><td>ts_refresh_token</td><td>Used to refresh your session without requiring a new login</td><td>7 days</td></tr>
<tr><td>ts_user</td><td>Stores basic user profile information for display purposes</td><td>Session</td></tr>
<tr><td>ts_dark</td><td>Remembers your dark mode preference</td><td>Persistent</td></tr>
</table>

<h3>2.2 Functional Cookies</h3>
<p>These cookies enhance the functionality of the platform by remembering your preferences.</p>
<table>
<tr><th>Cookie Name</th><th>Purpose</th><th>Duration</th></tr>
<tr><td>ts_sidebar</td><td>Remembers whether the sidebar is open or collapsed</td><td>Persistent</td></tr>
<tr><td>ts_lang</td><td>Stores your preferred language setting</td><td>Persistent</td></tr>
</table>

<h3>2.3 Analytics Cookies</h3>
<p>We may use analytics cookies to understand how users interact with the platform so we can improve it. These cookies collect anonymised, aggregated data and do not identify individual users.</p>

<h3>2.4 Payment Cookies</h3>
<p>When you make a payment through Paystack, Paystack may set cookies on your device as part of their secure payment process. These are governed by Paystack's own Cookie Policy.</p>

<h2>3. Third-Party Cookies</h2>
<p>Some features of our platform use third-party services that may set their own cookies:</p>
<ul>
<li><strong>Paystack:</strong> Payment processing. See paystack.com/privacy for details.</li>
<li><strong>Google Fonts:</strong> We load the Manrope font from Google Fonts, which may set cookies. See policies.google.com for details.</li>
</ul>

<h2>4. Managing Your Cookie Preferences</h2>
<p>You can control and manage cookies in the following ways:</p>
<ul>
<li><strong>Browser Settings:</strong> Most browsers allow you to view, delete, and block cookies. Instructions vary by browser:</li>
<ul>
<li>Chrome: Settings > Privacy and Security > Cookies</li>
<li>Firefox: Settings > Privacy and Security > Cookies and Site Data</li>
<li>Edge: Settings > Cookies and Site Permissions</li>
<li>Safari: Preferences > Privacy > Cookies</li>
</ul>
<li><strong>Opt-Out of Analytics:</strong> You can disable analytics tracking by contacting us at privacy@taxsmartgh.com.</li>
</ul>
<p><strong>Please note:</strong> Blocking strictly necessary cookies will prevent you from logging in and using TaxSmart GH. We recommend only blocking analytics or third-party cookies if you wish to limit tracking.</p>

<h2>5. Do Not Track</h2>
<p>Some browsers offer a &quot;Do Not Track&quot; (DNT) setting. We respect DNT signals and will not track users who have enabled DNT for analytics purposes.</p>

<h2>6. Changes to This Cookie Policy</h2>
<p>We may update this Cookie Policy as our use of cookies changes or as required by law. We will post the updated policy on this page with a revised effective date.</p>

<h2>7. Contact Us</h2>
<p>If you have questions about our use of cookies, contact us at:</p>
<ul>
<li><strong>Email:</strong> privacy@taxsmartgh.com</li>
<li><strong>Address:</strong> TaxSmart GH Ltd, Accra, Ghana</li>
</ul>
"""

    policies = [
        {
            "type": "terms",
            "title": "Terms of Service",
            "version": "1.0",
            "content": TERMS_CONTENT.strip(),
        },
        {
            "type": "privacy",
            "title": "Privacy Policy",
            "version": "1.0",
            "content": PRIVACY_CONTENT.strip(),
        },
        {
            "type": "cookie",
            "title": "Cookie Policy",
            "version": "1.0",
            "content": COOKIE_CONTENT.strip(),
        },
    ]

    for p in policies:
        db.add(Policy(**p))

