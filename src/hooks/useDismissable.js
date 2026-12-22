import { useEffect, useRef } from 'react'

// Escape closes only the topmost open layer (search over calculator over constants, …)
const stack = []
let listening = false
const onKeyDown = (e) => {
  if (e.key !== 'Escape' || !stack.length) return
  e.preventDefault()
  e.stopPropagation()
  stack[stack.length - 1].current?.()
}

/**
 * For popups, dialogs and drawers.
 * - Escape calls onClose, but only for the most recently opened layer.
 * - With `trapRef`, Tab stays inside that element and focus returns to the opener on close.
 */
export default function useDismissable(active, onClose, trapRef) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!active) return
    stack.push(closeRef)
    if (!listening) {
      window.addEventListener('keydown', onKeyDown, true)
      listening = true
    }
    return () => {
      const i = stack.lastIndexOf(closeRef)
      if (i !== -1) stack.splice(i, 1)
      if (!stack.length && listening) {
        window.removeEventListener('keydown', onKeyDown, true)
        listening = false
      }
    }
  }, [active])

  useEffect(() => {
    if (!active || !trapRef) return
    const opener = document.activeElement
    const focusables = () => [...(trapRef.current?.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ) || [])].filter(el => el.offsetParent !== null || el === document.activeElement)
    const onTab = (e) => {
      if (e.key !== 'Tab' || !trapRef.current) return
      const els = focusables()
      if (!els.length) return
      const first = els[0], last = els[els.length - 1]
      if (!trapRef.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); return }
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    // Move focus in unless something inside (e.g. an autoFocus input) already has it
    const t = setTimeout(() => {
      if (trapRef.current && !trapRef.current.contains(document.activeElement)) focusables()[0]?.focus()
    }, 50)
    document.addEventListener('keydown', onTab)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onTab)
      if (opener && document.contains(opener)) opener.focus?.()
    }
  }, [active, trapRef])
}
