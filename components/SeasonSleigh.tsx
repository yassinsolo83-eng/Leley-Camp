'use client'
import { useEffect } from 'react'

// Christmas look: Santa's sleigh crosses the screen along the bottom, from 1 December to 6 January only.
// To switch it off, set SLEIGH_ON to false.
const SLEIGH_ON = true
// Temporary preview: plays on every page load, on every page, and again every REPEAT_SECONDS while the tab is open.
// Set SLEIGH_PREVIEW to false before the final version: then it plays only on the home page, once per browser session.
const SLEIGH_PREVIEW = true
const REPEAT_SECONDS = 60

export default function SeasonSleigh() {
  useEffect(() => {
    if (!SLEIGH_ON) return
    const now = new Date(), m = now.getMonth(), day = now.getDate()
    if (!(m === 11 || (m === 0 && day <= 6))) return
    if (document.querySelector('script[data-sleigh]')) return
    const s = document.createElement('script')
    s.src = '/leley-sleigh.js'
    s.async = true
    s.dataset.sleigh = '1'
    if (SLEIGH_PREVIEW) {
      s.setAttribute('data-preview', '')
      s.setAttribute('data-repeat', String(REPEAT_SECONDS))
    }
    document.body.append(s)
  }, [])
  return null
}
