export const formatPrice = (n) =>
  'Rs ' + Number(n || 0).toLocaleString('en-PK')

export const truncate = (text, len = 60) =>
  text?.length > len ? text.slice(0, len) + '…' : text
