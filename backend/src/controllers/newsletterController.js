import crypto from 'crypto'
import Subscriber from '../models/Subscriber.js'
import { sendNewsletterWelcomeEmail } from '../services/emailService.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Link that goes inside the email. It points to the backend, which marks the subscriber inactive.
const unsubscribeLink = (token) => {
  const base = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`
  return `${base}/api/newsletter/unsubscribe/${token}`
}

// POST /api/newsletter/subscribe   body: { email }
export const subscribe = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase()
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' })
    }

    let subscriber = await Subscriber.findOne({ email })

    if (subscriber && subscriber.isActive) {
      return res.json({ success: true, alreadySubscribed: true, message: 'You are already subscribed' })
    }

    if (subscriber) {
      // subscribed before, then unsubscribed -> turn it back on
      subscriber.isActive = true
      await subscriber.save()
    } else {
      subscriber = await Subscriber.create({
        email,
        unsubscribeToken: crypto.randomBytes(24).toString('hex'),
      })
    }

    // Not awaited: the user gets the response immediately; send() already logs any SMTP error.
    sendNewsletterWelcomeEmail(email, unsubscribeLink(subscriber.unsubscribeToken))

    res.status(201).json({ success: true, message: 'Subscribed! Check your inbox for a welcome email.' })
  } catch (err) {
    next(err)
  }
}

// GET /api/newsletter/unsubscribe/:token   (opened from the link in the email)
export const unsubscribe = async (req, res, next) => {
  try {
    const subscriber = await Subscriber.findOneAndUpdate(
      { unsubscribeToken: req.params.token },
      { isActive: false },
      { new: true }
    )
    const text = subscriber
      ? `${subscriber.email} has been unsubscribed from the Apex newsletter.`
      : 'This unsubscribe link is invalid or has already been used.'
    res.status(subscriber ? 200 : 404).send(`
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 80px auto; text-align: center; color: #0B0B0D;">
        <p style="font-size: 22px; font-weight: 600;">Apex<span style="color:#2E5CFF;">.</span></p>
        <p style="font-size: 15px;">${text}</p>
      </div>`)
  } catch (err) {
    next(err)
  }
}