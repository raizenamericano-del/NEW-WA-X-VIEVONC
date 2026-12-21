import { handle, ok, fail } from '@/lib/api'
import { sessionManager } from '@/lib/baileys/session-manager'

export const dynamic = 'force-dynamic'

/**
 * GET /api/sessions/:id/forward-logs
 * Riwayat forward otomatis (anti view once + auto forward) untuk audit di UI.
 */
export async function GET(request: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    const session = await sessionManager.getSession(params.id)
    if (!session) return fail('Sesi tidak ditemukan', 404)

    const limit = Number(new URL(request.url).searchParams.get('limit') ?? 30)
    return ok({ logs: await sessionManager.listForwardLogs(params.id, Number.isFinite(limit) ? limit : 30) })
  })
}
