/**
 * dsh-auto-approve — client half.
 *
 * The permission picker renders leading icons from a private, hardcoded map
 * keyed by preset machine value. Our custom value `auto-approve` is not in that
 * map, so it renders without an icon while the three built-ins have one. We
 * cannot reuse the built-in `auto` value because that one carries the built-in
 * risk-confirmation gate (which this plugin must avoid).
 *
 * This module watches the DOM and injects the SAME shield artwork the native
 * presets use (the `AutoReviewArtwork` from dsh-client-ui-primitives) in front
 * of the `自动审批` menu row and trigger chip. Injection is idempotent and
 * re-applies after React re-renders / portal menus are recreated.
 */
window.__ModuleLoader__.load({
  id: 'dsh-auto-approve',
  factory() {
    // The host-supplied preset name; displayPresetName() keeps it verbatim in
    // every UI locale because it is not kebab-case.
    const LABEL = '自动审批'

    // AutoReviewArtwork from @deepseek-ai/dsh-client-ui-primitives (16x16,
    // currentColor). Regular stroke = 1, medium stroke = 1.3.
    function artwork(size, stroke) {
      return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 16 16" fill="none" ' +
        'xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="' + stroke + '" ' +
        'style="display:block">' +
        '<path vector-effect="non-scaling-stroke" d="M6.59624 2.14853C7.50155 1.80917 8.49914 1.80919 9.40444 2.14859L14 4V7.11961C14 11.6089 10.5565 13.5975 8.00035 14.5779C5.44423 13.5975 2 11.6089 2 7.11961V4L6.59624 2.14853Z" stroke="currentColor" stroke-linejoin="round"/>' +
        '<path vector-effect="non-scaling-stroke" d="M5.75 10.15L8 4.95L10.25 10.15M6.5 8.5H9.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
    }

    const MENU_SVG = artwork(14, 1)
    const TRIGGER_SVG = artwork(16, 1.3)

    function glyphSpan(html, size, menu) {
      const span = document.createElement('span')
      span.setAttribute('aria-hidden', 'true')
      span.setAttribute('data-aa-glyph', '')
      span.style.cssText =
        'display:inline-flex;flex:0 0 auto;width:' + size + 'px;height:' + size + 'px;' +
        'align-items:center;justify-content:center;' +
        (menu ? 'color:var(--dsw-alias-menu-icon,currentColor);' : 'color:inherit;')
      span.innerHTML = html
      return span
    }

    function decorateMenu(button) {
      if (button.querySelector('[data-aa-glyph]')) return
      if (button.textContent.trim() !== LABEL) return
      // Only the composer permission picker renders leading icons on its rows.
      // The settings-row dropdown has no icons on any row, so skip it to avoid
      // a lone icon. Detect by checking whether a sibling row already has an
      // inline svg (the built-in presets render theirs).
      const list = button.closest('[role="menu"]')
      if (!list) return
      const siblings = list.querySelectorAll('button[role="menuitem"]')
      const usesIcons = Array.from(siblings).some(
        row => row !== button && row.querySelector('svg'),
      )
      if (!usesIcons) return
      button.insertBefore(glyphSpan(MENU_SVG, 14, true), button.firstElementChild)
    }

    function decorateTrigger(button) {
      if (button.querySelector('[data-aa-glyph]')) return
      const label = button.getAttribute('aria-label') || ''
      if (!label.includes(LABEL)) return
      // The label seat is a direct child element whose text is exactly LABEL.
      const labelSpan = Array.from(button.children).find(
        child => child.children.length === 0 && child.textContent.trim() === LABEL,
      )
      if (!labelSpan) return
      button.insertBefore(glyphSpan(TRIGGER_SVG, 16, false), labelSpan)
    }

    function scan(root) {
      if (!root || typeof root.querySelectorAll !== 'function') return
      root.querySelectorAll('button[role="menuitem"]').forEach(decorateMenu)
      root.querySelectorAll('button[aria-label]').forEach(decorateTrigger)
    }

    return {
      inject: [],
      apply(ctx) {
        function start() {
          scan(document.body)
          let pending = false
          const observer = new MutationObserver(() => {
            if (pending) return
            pending = true
            requestAnimationFrame(() => {
              pending = false
              try { scan(document.body) } catch { /* page tearing down */ }
            })
          })
          observer.observe(document.body, { childList: true, subtree: true })
          ctx.effect(() => () => observer.disconnect())
        }
        if (document.body) start()
        else document.addEventListener('DOMContentLoaded', start, { once: true })
      },
    }
  },
})
