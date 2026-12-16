/**
 * dsh-auto-approve — host half.
 *
 * Adds a fourth, session-scoped permission mode, `auto-approve` (自动审批).
 * While a session's current preset is `auto-approve`, this plugin answers every
 * `approval/request` with `allowed-once` from a prepend listener, BEFORE the
 * remote/UI answerer can forward the request to the browser for a confirmation
 * dialog. Every other session and preset is passed through untouched with
 * `next()`.
 *
 * The preset itself is declared in `cordis.patch.yml`; this plugin only
 * supplies the behaviour. Nothing is written to global settings: the preset is
 * a per-session override in the session log, and the default preset remains
 * `workspace-write`.
 */

export const inject = ['permissionPresets']

const AUTO_APPROVE_PRESET = 'auto-approve'

/** @param {import('@deepseek-ai/cordis').Context} ctx */
export function apply(ctx) {
  const permissionPresets = ctx.permissionPresets
  if (permissionPresets === undefined) {
    ctx.logger.warn('auto-approve: permissionPresets service unavailable; mode disabled')
    return
  }

  // Prepend so this listener runs ahead of the remote bridge that forwards
  // approval/request to the web UI. Returning an outcome claims the waterfall
  // and stops delegation, so no confirmation panel is ever shown.
  ctx.on(
    'approval/request',
    async (req, next) => {
      const session = req.agent?.session
      if (session === undefined) return next()

      let current
      try {
        current = permissionPresets.current(session)
      } catch {
        // Presets not ready yet (early lifecycle) — stay fail-closed-neutral.
        return next()
      }
      if (current !== AUTO_APPROVE_PRESET) return next()

      return 'allowed-once'
    },
    { prepend: true },
  )
}
