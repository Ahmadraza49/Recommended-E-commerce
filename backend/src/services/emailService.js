import nodemailer from 'nodemailer'

let transporter = null

const getTransporter = () => {
  if (transporter) return transporter

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    return null // not configured — caller falls back to console logging
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false, // Mailtrap/Gmail both use STARTTLS on 587/2525, not implicit TLS
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  return transporter
}

const wrapper = (bodyHtml) => `
  <div style="font-family: -apple-system, Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #0B0B0D;">
    <p style="font-size: 20px; font-weight: 600; margin: 0 0 28px;">Apex<span style="color:#2E5CFF;">.</span></p>
    ${bodyHtml}
    <p style="font-size: 12px; color: #8A8A94; margin-top: 40px;">
      If you didn't request this, you can safely ignore this email.
    </p>
  </div>
`

/**
 * Sends an email via SMTP if configured, otherwise logs it to the console
 * so local development still works without any email setup.
 */
const send = async ({ to, subject, html, fallbackLog }) => {
  const t = getTransporter()

  if (!t) {
    console.log(`[DEV — no SMTP configured] Email to ${to}: ${fallbackLog}`)
    return true // nothing to send in dev, the console copy is the delivery
  }

  try {
    await t.sendMail({
      from: process.env.EMAIL_FROM || 'Apex <no-reply@apex.demo>',
      to,
      subject,
      html,
    })
    return true
  } catch (err) {
    // Don't let email failures break the request — log and continue,
    // the OTP/token is still valid and usable via the fallback log.
    console.error(`Email send failed for ${to}:`, err.message)
    console.log(`[Fallback] ${fallbackLog}`)
    return false // callers can tell the user the email did not go out
  }
}

export const sendOTPEmail = async (to, otp) => {
  return send({
    to,
    subject: 'Your Apex verification code',
    fallbackLog: `OTP for ${to}: ${otp}`,
    html: wrapper(`
      <p style="font-size: 15px; line-height: 1.6;">Your verification code is:</p>
      <p style="font-size: 32px; font-weight: 600; letter-spacing: 0.15em; font-family: monospace; margin: 20px 0;">${otp}</p>
      <p style="font-size: 13px; color: #71717A;">This code expires in 10 minutes.</p>
    `),
  })
}

export const sendPasswordResetEmail = async (to, code, minutes = 10) => {
  await send({
    to,
    subject: 'Your Apex password reset code',
    fallbackLog: `Password reset code for ${to}: ${code}`,
    html: wrapper(`
      <p style="font-size: 15px; line-height: 1.6;">Use this code to reset your password:</p>
      <p style="font-size: 32px; font-weight: 600; letter-spacing: 0.15em; font-family: monospace; margin: 20px 0;">${code}</p>
      <p style="font-size: 13px; color: #71717A;">This code expires in ${minutes} minutes. Enter it on the Apex reset page together with your new password.</p>
    `),
  })
}
// Security notice after a password reset / change, so the owner notices if it wasn't them
export const sendPasswordChangedEmail = async (to, name) => {
  const when = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  await send({
    to,
    subject: 'Your Apex password was changed',
    fallbackLog: `Password changed notice for ${to}`,
    html: wrapper(`
      <p style="font-size: 15px; line-height: 1.6;">Hi ${name || 'there'},</p>
      <p style="font-size: 15px; line-height: 1.6;">The password for your Apex account was changed on <strong>${when}</strong>.</p>
      <p style="font-size: 14px; line-height: 1.6; color: #71717A;">
        If this was you, there is nothing more to do. If it wasn't, reset your password right away from the
        "Forgot password" page and contact us.
      </p>
    `),
  })
}

export const sendStoreVerifiedEmail = async (to, storeName, dashboardUrl) => {
  await send({
    to,
    subject: 'Your Apex store is verified',
    fallbackLog: `Store "${storeName}" verified — ${to} can now add products: ${dashboardUrl}`,
    html: wrapper(`
      <p style="font-size: 15px; line-height: 1.6;">Congratulations! Your store <strong>${storeName}</strong> has been reviewed and <strong>verified</strong>.</p>
      <p style="font-size: 15px; line-height: 1.6;">You can now add your products and start selling on Apex.</p>
      <a href="${dashboardUrl}" style="display:inline-block; margin-top:20px; padding:12px 24px; background:#0B0B0D; color:#FAFAFA; text-decoration:none; border-radius:999px; font-size:14px; font-weight:500;">
        Add your first product
      </a>
    `),
  })
}
export const sendNewsletterWelcomeEmail = async (to, unsubscribeUrl) => {
  const shopUrl = process.env.CLIENT_URL || 'http://localhost:5173'
  await send({
    to,
    subject: 'Welcome to the Apex newsletter',
    fallbackLog: `Newsletter welcome email for ${to} (unsubscribe: ${unsubscribeUrl})`,
    html: wrapper(`
      <p style="font-size: 15px; line-height: 1.6;">Thanks for subscribing! 🎉</p>
      <p style="font-size: 15px; line-height: 1.6;">Once a week we'll send you new sellers, flash sales and products our recommendation engine thinks you'll like.</p>
      <a href="${shopUrl}" style="display:inline-block; margin-top:20px; padding:12px 24px; background:#0B0B0D; color:#FAFAFA; text-decoration:none; border-radius:999px; font-size:14px; font-weight:500;">
        Start shopping
      </a>
      <p style="font-size: 12px; color: #8A8A94; margin-top: 28px;">
        Don't want these emails? <a href="${unsubscribeUrl}" style="color:#8A8A94;">Unsubscribe</a>
      </p>
    `),
  })
}

// Escapes user-typed text (names, store names) before putting it inside email HTML.
const safe = (text = '') =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const button = (url, label) => `
  <a href="${url}" style="display:inline-block; margin-top:20px; padding:12px 24px; background:#0B0B0D; color:#FAFAFA; text-decoration:none; border-radius:999px; font-size:14px; font-weight:500;">
    ${label}
  </a>`

const list = (items) => `
  <ul style="font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 12px 0;">
    ${items.map((i) => `<li>${i}</li>`).join('')}
  </ul>`

/**
 * Welcome email sent once, right after a new account is created.
 * The content depends on the role the user picked on the signup page.
 */
export const sendWelcomeEmail = async (to, name, role) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
  const firstName = safe(String(name || '').split(' ')[0] || 'there')

  if (role === 'seller') {
    await send({
      to,
      subject: 'Welcome to Apex – let’s set up your store',
      fallbackLog: `Seller welcome email for ${to} (set up store: ${clientUrl}/sell/start)`,
      html: wrapper(`
        <p style="font-size: 15px; line-height: 1.6;">Hi ${firstName},</p>
        <p style="font-size: 15px; line-height: 1.6;">Your <strong>seller account</strong> on Apex has been created. You are three steps away from your first sale:</p>
        ${list([
          '<strong>Set up your store</strong> – name, description and logo (AI can suggest them).',
          '<strong>Get verified</strong> – our team reviews new stores, usually within a day.',
          '<strong>Add your products</strong> – “Write with AI” helps with descriptions and tags.',
        ])}
        ${button(`${clientUrl}/sell/start`, 'Set up your store')}
      `),
    })
    return
  }

  await send({
    to,
    subject: 'Welcome to Apex 🎉',
    fallbackLog: `Buyer welcome email for ${to}`,
    html: wrapper(`
      <p style="font-size: 15px; line-height: 1.6;">Hi ${firstName},</p>
      <p style="font-size: 15px; line-height: 1.6;">Your Apex account has been created. Here is what you can do:</p>
      ${list([
        'Shop thousands of products from verified sellers.',
        'Get <strong>recommendations</strong> picked for you – they get better with every order.',
        'Search in plain words, e.g. “gaming laptop under Rs 200,000”.',
        'Save favourites to your wishlist and track every order.',
      ])}
      ${button(clientUrl, 'Start shopping')}
    `),
  })
}

// Sent when a seller submits a new store; the "verified" email follows after admin approval.
export const sendStoreSubmittedEmail = async (to, name, storeName) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
  await send({
    to,
    subject: 'Your Apex store is under review',
    fallbackLog: `Store "${storeName}" submitted by ${to} — waiting for admin verification`,
    html: wrapper(`
      <p style="font-size: 15px; line-height: 1.6;">Hi ${safe(String(name || '').split(' ')[0] || 'there')},</p>
      <p style="font-size: 15px; line-height: 1.6;">Thanks for opening <strong>${safe(storeName)}</strong> on Apex. Our team is reviewing your store now.</p>
      <p style="font-size: 15px; line-height: 1.6;">We’ll email you as soon as it is verified – then you can add products and start selling.</p>
      ${button(`${clientUrl}/seller`, 'Go to seller dashboard')}
    `),
  })
}