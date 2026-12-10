import InfoPage from '../components/InfoPage'

const sections = [
  {
    title: 'Using Apex',
    paragraphs: [
      'By creating an account or placing an order you agree to these terms. Apex is a marketplace: independent sellers list and sell products, and Apex provides the platform.',
    ],
  },
  {
    title: 'Your account',
    items: [
      'Give accurate details and keep your password private. You are responsible for activity on your account.',
      'You choose a buyer or seller account when you sign up.',
      'We may suspend or remove accounts that break these terms.',
    ],
  },
  {
    title: 'Orders and prices',
    items: [
      'Prices and stock are checked by our servers when you place an order. If an item sells out first, the order will not go through.',
      'An order is a request to buy. It becomes confirmed when the seller accepts it.',
      'Delivery is Rs 250, and free above Rs 5,000. Coupons follow the rules shown with each code.',
    ],
  },
  {
    title: 'Payments',
    paragraphs: [
      'Cash on delivery is the supported payment method. Online payment options are shown for demonstration, are not connected yet and no money is taken through the site.',
    ],
  },
  {
    title: 'Cancellations and returns',
    paragraphs: [
      'You can cancel an order until it ships. After delivery, returns and refunds are agreed with the seller. See the Returns page for details.',
    ],
  },
  {
    title: 'Seller responsibilities',
    items: [
      'List only products you are allowed to sell, with honest descriptions, prices and images.',
      'Keep stock up to date and fulfil confirmed orders.',
      'Do not list illegal, counterfeit or unsafe goods. Apex may hide a product or store that breaks this rule.',
    ],
  },
  {
    title: 'Acceptable use',
    items: [
      'No fake reviews, abuse, scraping, or attempts to break or overload the service.',
      'AI features, such as chat and smart search, can make mistakes. Check important details yourself.',
    ],
  },
  {
    title: 'Liability',
    paragraphs: [
      'Apex is provided as is, as a university project. We are not responsible for the quality of goods sold by sellers or for losses from using the site, to the extent the law allows.',
    ],
  },
  {
    title: 'Changes',
    paragraphs: [
      'We may update these terms as the project grows. Continuing to use Apex after a change means you accept the new terms.',
    ],
  },
]

export default function Terms() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Terms of service"
      intro="Please read these terms before using Apex. They explain how the marketplace works and what we expect from buyers and sellers."
      sections={sections}
    />
  )
}
