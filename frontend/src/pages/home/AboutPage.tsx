import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../store'
import { loadCMSContent, getCMSValue } from '../../store/slices/cmsSlice'

const PublicNavbar: React.FC = () => {
  const { assets } = useAppSelector(s => s.cms)
  const logoUrl = (assets as Record<string, { url: string }>)['logo']?.url
  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          {logoUrl ? <img src={logoUrl} alt="TaxSmart GH" className="h-8" />
            : <><div className="bg-primary rounded-lg p-1.5"><span className="material-symbols-outlined text-white text-base">account_balance_wallet</span></div>
               <span className="font-extrabold text-primary text-base tracking-tight">TaxSmart GH</span></>}
        </Link>
        <div className="flex items-center gap-4">
          <Link to="/about" className="text-sm font-semibold text-slate-600 hover:text-primary">About</Link>
          <Link to="/contact" className="text-sm font-semibold text-slate-600 hover:text-primary">Contact</Link>
          <Link to="/login" className="text-sm font-bold text-slate-700 hover:text-primary px-3 py-2">Log in</Link>
          <Link to="/register" className="bg-primary text-white text-sm font-bold px-5 py-2.5 rounded-lg hover:bg-blue-700">Get Started</Link>
        </div>
      </div>
    </nav>
  )
}

const PublicFooter: React.FC = () => {
  const { content } = useAppSelector(s => s.cms)
  const c = (key: string, fb = '') => getCMSValue(content, key, fb)
  const year = new Date().getFullYear()
  return (
    <footer className="bg-primary text-white py-8">
      <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-3">
        <p className="text-blue-100 text-xs">© {year} {c('footer_copyright', 'TaxSmart GH Ltd. All rights reserved.')}</p>
        <div className="flex gap-4 text-xs">
          <Link to="/policies/terms" className="text-blue-100 hover:text-white">Terms</Link>
          <Link to="/policies/privacy" className="text-blue-100 hover:text-white">Privacy</Link>
          <Link to="/contact" className="text-blue-100 hover:text-white">Contact</Link>
        </div>
      </div>
    </footer>
  )
}

// ─── About Page ───────────────────────────────────────────────────────────────
export const AboutPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { content, assets, loaded } = useAppSelector(s => s.cms)
  const c = (key: string, fb = '') => getCMSValue(content, key, fb)

  useEffect(() => { if (!loaded) dispatch(loadCMSContent()) }, [dispatch, loaded])

  const teamPhoto = (assets as Record<string, { url: string }>)['about_team_photo']?.url
  const aboutVideo = (assets as Record<string, { url: string }>)['about_video']?.url

  const values = [
    { icon: 'verified', title: 'Accuracy', desc: 'We ensure every calculation is GRA-compliant and up-to-date with current Ghana tax laws.' },
    { icon: 'shield', title: 'Security', desc: 'Your financial data is encrypted, backed up, and never shared without your explicit consent.' },
    { icon: 'diversity_3', title: 'Accessibility', desc: 'We believe every Ghanaian business deserves affordable, professional tax compliance tools.' },
    { icon: 'support_agent', title: 'Support', desc: 'Our team of certified Ghana tax professionals is available to guide you when you need it.' },
  ]

  return (
    <div className="min-h-screen bg-white font-display">
      <PublicNavbar />

      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-900 to-primary py-20 text-white">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-black mb-4">{c('about_title', 'About TaxSmart GH')}</h1>
          <p className="text-blue-100 text-lg max-w-2xl mx-auto">{c('about_mission', 'To democratize tax compliance for every Ghanaian business through technology.')}</p>
        </div>
      </section>

      {/* Story */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 mb-4">Our Story</h2>
            <div
              className="prose prose-slate max-w-none text-slate-600 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: c('about_story', '<p>TaxSmart GH was founded with a single mission: to make Ghana tax compliance simple, affordable, and accessible to every business owner and individual.</p>') }}
            />
          </div>
          <div>
            {teamPhoto
              ? <img src={teamPhoto} alt="TaxSmart GH Team" className="rounded-2xl shadow-xl w-full object-cover" />
              : (
                <div className="bg-slate-50 rounded-2xl p-8 text-center border-2 border-dashed border-slate-200">
                  <span className="material-symbols-outlined text-5xl text-slate-300 mb-3 block">groups</span>
                  <p className="text-slate-400 text-sm">Team photo (upload via Admin CMS)</p>
                </div>
              )
            }
          </div>
        </div>

        {/* Video section */}
        {aboutVideo && (
          <div className="mt-12">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Watch Our Story</h3>
            <video controls className="w-full rounded-2xl shadow-xl" src={aboutVideo} />
          </div>
        )}

        {/* Mission & Vision */}
        <div className="grid md:grid-cols-2 gap-6 mt-12">
          <div className="bg-primary/5 rounded-2xl p-6 border border-primary/20">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-white">flag</span>
            </div>
            <h3 className="font-extrabold text-slate-900 mb-2">Our Mission</h3>
            <p className="text-slate-600 text-sm">{c('about_mission', 'To democratize tax compliance for every Ghanaian business through technology.')}</p>
          </div>
          <div className="bg-slate-50 rounded-2xl p-6">
            <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-white">visibility</span>
            </div>
            <h3 className="font-extrabold text-slate-900 mb-2">Our Vision</h3>
            <p className="text-slate-600 text-sm">{c('about_vision', 'A Ghana where every business is tax compliant, penalty-free, and financially empowered.')}</p>
          </div>
        </div>

        {/* Values */}
        <div className="mt-16">
          <h2 className="text-2xl font-extrabold text-slate-900 text-center mb-10">Our Values</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {values.map(v => (
              <div key={v.title} className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <span className="material-symbols-outlined text-primary text-xl">{v.icon}</span>
                </div>
                <p className="font-bold text-slate-900 mb-1">{v.title}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Extra CMS content slot */}
        {c('about_extra') && (
          <div className="mt-12 prose prose-slate max-w-none" dangerouslySetInnerHTML={{ __html: c('about_extra') }} />
        )}

        {/* CTA */}
        <div className="mt-16 text-center bg-primary rounded-2xl p-10 text-white">
          <h2 className="text-2xl font-black mb-3">Ready to simplify your Ghana taxes?</h2>
          <p className="text-blue-100 mb-6">Join thousands of businesses already using TaxSmart GH.</p>
          <Link to="/register" className="bg-white text-primary font-bold px-8 py-3 rounded-lg hover:bg-slate-50 transition-colors inline-block">
            Get Started Free
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}

// ─── Contact Page ─────────────────────────────────────────────────────────────
export const ContactPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { content, assets, loaded } = useAppSelector(s => s.cms)
  const c = (key: string, fb = '') => getCMSValue(content, key, fb)
  const [form, setForm] = React.useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [submitting, setSubmitting] = React.useState(false)
  const [submitted, setSubmitted] = React.useState(false)

  useEffect(() => { if (!loaded) dispatch(loadCMSContent()) }, [dispatch, loaded])

  const contactMap = (assets as Record<string, { url: string }>)['contact_map']?.url

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const { cmsApi } = await import('../../services/api')
      await cmsApi.submitContact(form)
      setSubmitted(true)
    } catch {
      const toast = (await import('react-hot-toast')).default
      toast.error('Failed to send message. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-white font-display">
      <PublicNavbar />

      <section className="bg-gradient-to-br from-slate-900 to-primary py-20 text-white">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h1 className="text-4xl font-black mb-4">Contact Us</h1>
          <p className="text-blue-100 text-lg">{c('contact_tagline', 'We\'re here to help. Reach out to our team anytime.')}</p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 mb-6">Get In Touch</h2>
            <div className="space-y-5">
              {[
                { icon: 'location_on', label: 'Address', value: c('contact_address', '15 Independence Avenue, Accra, Ghana') },
                { icon: 'email', label: 'Email', value: c('contact_email', 'support@taxsmartgh.com') },
                { icon: 'phone', label: 'Phone', value: c('contact_phone', '+233 20 000 0000') },
                { icon: 'schedule', label: 'Hours', value: c('contact_hours', 'Monday - Friday: 8:00 AM - 6:00 PM GMT') },
              ].map(info => (
                <div key={info.label} className="flex gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined text-primary">{info.icon}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{info.label}</p>
                    <p className="text-slate-500 text-sm">{info.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Map image */}
            {contactMap && (
              <div className="mt-8">
                <img src={contactMap} alt="Office location" className="rounded-2xl w-full shadow-md" />
              </div>
            )}

            {/* Extra contact CMS content */}
            {c('contact_extra') && (
              <div className="mt-6 prose prose-slate max-w-none text-sm" dangerouslySetInnerHTML={{ __html: c('contact_extra') }} />
            )}
          </div>

          {/* Contact Form */}
          <div className="bg-slate-50 rounded-2xl p-8">
            {submitted ? (
              <div className="text-center py-8">
                <span className="material-symbols-outlined text-5xl text-green-500 block mb-4">check_circle</span>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Message Sent!</h3>
                <p className="text-slate-500 text-sm">Thank you for reaching out. We'll get back to you within 24 hours.</p>
                <button onClick={() => { setSubmitted(false); setForm({ name: '', email: '', phone: '', subject: '', message: '' }) }} className="mt-4 text-primary font-bold text-sm hover:underline">Send another message</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-lg font-extrabold text-slate-900 mb-4">Send Us a Message</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Full Name *</label>
                    <input required className="input-field" placeholder="Kwame Mensah" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div>
                    <label className="label">Email *</label>
                    <input required type="email" className="input-field" placeholder="kwame@example.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input className="input-field" placeholder="+233 20 000 0000" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Subject</label>
                  <input className="input-field" placeholder="How can we help?" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Message *</label>
                  <textarea required className="input-field h-32 resize-none" placeholder="Tell us more..." value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full justify-center py-3">
                  {submitting ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span> Sending...</> : <><span className="material-symbols-outlined text-sm">send</span> Send Message</>}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}

export default AboutPage
