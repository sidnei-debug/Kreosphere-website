import mark from '../../Logomark.png'

// Keep the status audible while the brand mark provides visual feedback.
export function SessionLoader() {
  return (
    <div className="session-loader" role="status">
      <img src={mark} alt="" width="60" height="60" />
      <span className="sr-only">Loading staff workspace…</span>
    </div>
  )
}
