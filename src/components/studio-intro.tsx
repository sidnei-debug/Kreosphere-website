import mark from '../../Logomark.png'

// Run before the first paint so returning visitors never see the cover flash.
export const introBootstrap = `(() => {
  const root = document.documentElement
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (motion.matches) return
  try {
    if (sessionStorage.getItem('kreosphere.intro.seen')) return
    sessionStorage.setItem('kreosphere.intro.seen', '1')
  } catch { return }

  root.dataset.studioIntro = 'playing'
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const finish = () => {
    clearTimeout(deadline)
    listeners.abort()
    delete root.dataset.studioIntro
    document.dispatchEvent(new Event('studio-intro-end'))
  }
  const deadline = setTimeout(finish, 2400)
  document.addEventListener('animationend', event => {
    if (event.animationName === 'studio-intro-exit') finish()
  }, options)
  document.addEventListener('keydown', finish, options)
  document.addEventListener('pointerdown', finish, options)
  document.addEventListener('wheel', finish, { ...options, passive: true })
  window.addEventListener('pagehide', finish, options)
  motion.addEventListener('change', finish, options)
})()`

export function StudioIntro() {
  return (
    <div className="studio-intro" aria-hidden="true">
      <div className="intro-emblem">
        <img src={mark} alt="" />
      </div>
    </div>
  )
}
