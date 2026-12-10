import InfoPage from '../components/InfoPage'

const sections = [
  {
    title: 'Cancel before it ships',
    paragraphs: [
      'You can cancel an order yourself while its status is pending or confirmed. Open Orders, choose the order and cancel it. The items go back into stock and the seller is notified.',
      'Once an order has shipped, it can no longer be cancelled from your account.',
    ],
  },
  {
    title: 'Problems with a delivered item',
    items: [
      'Wrong, damaged or defective item: contact the seller of that product through their store page as soon as you receive it, and keep the packaging and photos.',
      'Each seller on Apex runs their own store, so the seller decides whether to offer a replacement or refund for a delivered item.',
      'Apex does not yet have a built-in return or refund button. This is planned for a future version.',
    ],
  },
  {
    title: 'Refunds',
    paragraphs: [
      'Cash on delivery orders are paid when the item arrives, so a cancelled order costs you nothing. Online payments are not connected yet, so there is nothing to refund through the site.',
    ],
  },
  {
    title: 'Before you buy',
    items: [
      'Read the product description and reviews from other buyers.',
      'Check the stock, price and delivery charge in your cart before confirming.',
    ],
  },
]

export default function Returns() {
  return (
    <InfoPage
      eyebrow="Support"
      title="Returns & cancellations"
      intro="What you can do if you change your mind or something is not right with your order."
      sections={sections}
    />
  )
}
