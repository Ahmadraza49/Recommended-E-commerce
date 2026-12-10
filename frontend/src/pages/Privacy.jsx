const sections = [
  {
    title: 'Information we collect',
    items: [
      'Account details: your name, email address, phone number, profile picture and a securely hashed password. If you sign in with Google, we receive your name, email and Google ID.',
      'Order details: delivery address, items ordered, payment method and order status.',
      'Seller details: store name, description, logo and the products you list.',
      'Activity on the site: products you view, wishlist, cart, reviews and the searches or questions you send to our AI assistant.',
    ],
  },
  {
    title: 'How we use it',
    items: [
      'To create your account, process orders and deliver them to you.',
      'To send one-time passwords, password-reset links, order updates and notifications.',
      'To suggest products you may like, based on what you view and what other shoppers buy.',
      'To answer your questions through the AI assistant and the smart search.',
      'To keep the marketplace safe, for example by limiting repeated login attempts.',
    ],
  },
  {
    title: 'Who we share it with',
    items: [
      'Sellers see the name, phone number and delivery address of buyers who order their products, so they can fulfil the order.',
      'Service providers that run Apex for us: MongoDB (database), Cloudinary (images), our email provider (OTP and notification emails), Google (sign-in) and Google Gemini (the text of your AI chat and search requests).',
      'We do not sell your personal information.',
    ],
  },
  {
    title: 'Cookies and local storage',
    items: [
      'Apex does not use advertising cookies. Your browser local storage keeps your sign-in session and your light/dark theme choice. Signing out removes the session.',
    ],
  },
  {
    title: 'Security',
    items: [
      'Passwords are hashed, sign-in uses expiring tokens, and requests are rate-limited. No system is perfectly secure, so please use a strong password and keep it private.',
    ],
  },
  {
    title: 'Your choices',
    items: [
      'You can update your name, phone and profile picture from your Profile page.',
      'You can unsubscribe from the newsletter at any time using the link in each email.',
      'To have your account removed, ask the Apex team and we will delete it.',
    ],
  },
]

export default function Privacy() {
  return (
    <div className="pt-32 pb-24 mx-auto max-w-3xl px-6">
      <p className="font-mono text-sm text-signal mb-4">Legal</p>
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-3">Privacy policy</h1>
      <p className="text-sm text-slate-450 mb-8">Last updated: {new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</p>
      <p className="text-slate-550 dark:text-slate-450 leading-relaxed mb-10">
        This page explains what information Apex collects, why we collect it and the choices you have. Apex is a
        university project, and this policy describes how the app actually handles your data.
      </p>

      <div className="space-y-9">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-display font-semibold text-xl tracking-tightest mb-3">{s.title}</h2>
            <ul className="space-y-2.5">
              {s.items.map((t) => (
                <li key={t} className="flex gap-3 text-sm text-slate-550 dark:text-slate-450 leading-relaxed">
                  <span className="mt-2 h-1 w-1 rounded-full bg-signal shrink-0" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
