// "Drops into the bag" effect: a small copy of the product picture flies from where it was
// (the image or button) to the cart icon in the navbar, then the icon gives a little bounce.
// Plain DOM + Web Animations, so any page can call it. Does nothing if the user prefers reduced motion.
export function flyToCart(sourceEl, imageSrc) {
  try {
    if (!sourceEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target = document.querySelector('[data-cart-target]')
    if (!target) return

    const from = sourceEl.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    const size = 64

    const ghost = document.createElement('div')
    Object.assign(ghost.style, {
      position: 'fixed',
      zIndex: '9999',
      left: `${from.left + from.width / 2 - size / 2}px`,
      top: `${from.top + from.height / 2 - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '16px',
      pointerEvents: 'none',
      background: imageSrc ? `center / cover url("${imageSrc}")` : '#ff4d2e',
      boxShadow: '0 12px 30px -8px rgba(0,0,0,0.35)',
    })
    document.body.appendChild(ghost)

    const dx = to.left + to.width / 2 - (from.left + from.width / 2)
    const dy = to.top + to.height / 2 - (from.top + from.height / 2)

    // up and over in a soft arc, shrinking as it reaches the bag
    const anim = ghost.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 70}px) scale(0.7)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.15)`, opacity: 0.2, offset: 1 },
      ],
      { duration: 800, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' }
    )
    anim.onfinish = () => {
      ghost.remove()
      target.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(0.92)' }, { transform: 'scale(1)' }],
        { duration: 420, easing: 'ease-out' }
      )
    }
    anim.oncancel = () => ghost.remove()
  } catch {
    // purely decorative — never break adding to the cart
  }
}
