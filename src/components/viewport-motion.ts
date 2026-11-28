/** Start once enough of the subject is visible, and pause again on exit. */
export function observeMotion(
  element: Element,
  setPlaying: (playing: boolean) => void,
) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      setPlaying(entry.intersectionRatio >= 0.2)
    },
    { threshold: [0, 0.2] },
  )
  observer.observe(element)
  return () => observer.disconnect()
}
