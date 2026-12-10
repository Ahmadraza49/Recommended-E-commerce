import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import InfoPage from '../components/InfoPage'

const sections = [
  {
    title: 'Open positions',
    paragraphs: [
      'There are no open roles right now. Apex is a student-built project, and we will post here if that changes.',
    ],
  },
  {
    title: 'What we are building',
    items: [
      'A multi-vendor marketplace with AI search and a recommendation engine.',
      'Tools for sellers: a store page, product management, orders and insights.',
      'Next steps: online payment, a return and refund flow, and more languages.',
    ],
  },
  {
    title: 'Want to be part of it?',
    paragraphs: [
      'The easiest way to join Apex today is to open a store and sell on it.',
    ],
  },
]

export default function Careers() {
  return (
    <InfoPage
      eyebrow="Company"
      title="Careers"
      intro="We are not hiring yet, but here is where Apex is heading."
      sections={sections}
    >
      <Link
        to="/sell/start"
        className="inline-flex items-center gap-2 rounded-full bg-ink text-paper dark:bg-paper dark:text-ink px-5 py-2.5 text-sm font-medium mt-8"
      >
        Become a seller <ArrowRight size={15} />
      </Link>
    </InfoPage>
  )
}
