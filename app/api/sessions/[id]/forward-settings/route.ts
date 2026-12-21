import { z } from 'zod'
import { fail, handle, ok } from '@/lib/api'
import { sessionManager } from '@/lib/baileys/session-manager'

export const dynamic = 'force-dynamic'

const schema = z.object({
  forwardTargetNumber: z.string().trim().max(32).nullable().optional(),
  antiViewOnceEnabled: z.boolean().optional(),
  antiViewOnceForward: z.boolean().optional(),
  autoForwardEnabled: z.boolean().optional(),
  autoForwardScope: z.enum(['all', 'private', 'group', 'status', 'viewonce', 'keyword']).optional(),
  autoForwardKeyword: z.string().trim().max(120).nullable().optional(),
})

/**
 * GET /api/sessions/:id/forward-settings
 * Pengaturan Anti View Once + Auto Forward (halaman Otomatis).
 */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    const session = await sessionManager.getSession(params.id)
    if (!session) return fail('Sesi tidak ditemukan', 404)
    return ok({ settings: await sessionManager.getForwardSettings(params.id) })
  })
}

/**
 * PATCH /api/sessions/:id/forward-settings
 * Simpan pengaturan dari form Web Panel (nomor tujuan, filter auto forward).
 */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    const session = await sessionManager.getSession(params.id)
    if (!session) return fail('Sesi tidak ditemukan', 404)

    const body = schema.safeParse(await request.json().catch(() => null))
    if (!body.success) return fail(body.error.issues[0]?.message ?? 'Data pengaturan tidak valid', 422)

    const settings = await sessionManager.updateForwardSettings(params.id, body.data)
    return ok({ settings })
  })
}
