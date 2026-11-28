/** Start once enough of the subject is visible, and pause again on exit. */
export function observeMotion(
  element: Element,
  setPlaying: (playing: boolean) => void,
) {
  let visible = false
  const sync = () =>
    setPlaying(
      visible && !document.documentElement.hasAttribute('data-studio-intro'),
    )
  document.addEventListener('studio-intro-end', sync)
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.2
      sync()
    },
    { threshold: [0, 0.2] },
  )
  observer.observe(element)
  return () => {
    observer.disconnect()
    document.removeEventListener('studio-intro-end', sync)
  }
}
