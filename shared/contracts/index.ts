import { z } from 'zod'

const label = z.string().trim().min(1)
export const replySchema = label.refine(value => [...value].length <= 1000, '最多 1000 字')
export const orderIdSchema = z.string().trim().toUpperCase().regex(/^DEMO-[0-9]{3}$/)
export const createSchema = z.strictObject({ orderId: orderIdSchema, question: replySchema })
export const orderSchema = z.strictObject({
  id: orderIdSchema,
  status: z.enum(['processing', 'shipped', 'delivered', 'cancelled']),
  shippingStatus: label,
  updatedAt: z.iso.datetime(),
})
export const policySchema = z.strictObject({ id: label, title: label, body: label })
export const draftSchema = z.discriminatedUnion('recommendation', [
  z.strictObject({
    recommendation: z.literal('ready_for_review'),
    text: replySchema,
    sourcePolicyIds: z.array(label).min(1).refine(ids => new Set(ids).size === ids.length),
  }),
  z.strictObject({
    recommendation: z.literal('review'),
    text: z.literal(''),
    sourcePolicyIds: z.array(label).length(0),
  }),
])
const statusSchema = z.enum(['pending', 'drafted', 'needs_review', 'resolved'])
export const ticketSchema = createSchema.extend({
  id: z.string().regex(/^T-[0-9]{4,}$/),
  createdAt: z.iso.datetime(),
  status: statusSchema,
  draft: draftSchema.optional(),
  resolution: replySchema.optional(),
  resolvedAt: z.iso.datetime().optional(),
}).refine((t) => {
  if (t.status === 'resolved') {
    return !!t.resolution && !!t.resolvedAt && !!t.draft && Date.parse(t.resolvedAt) >= Date.parse(t.createdAt)
  }
  if (t.resolution || t.resolvedAt) return false
  if (t.status === 'pending') return !t.draft
  return t.draft?.recommendation === (t.status === 'drafted' ? 'ready_for_review' : 'review')
}, '案件內容與狀態不符')
export const transitionSchema = z.tuple([statusSchema, statusSchema]).refine(([from, to]) =>
  from === 'pending'
    ? to === 'drafted' || to === 'needs_review'
    : from !== 'resolved' && to === 'resolved',
)
export const suggestionSchema = z.strictObject({
  ticket: ticketSchema, policies: z.array(policySchema),
}).refine(({ ticket, policies }) => {
  const ids = ticket.draft?.sourcePolicyIds
  return (ticket.status === 'drafted' || ticket.status === 'needs_review')
    && ids?.length === policies.length && policies.every((p, i) => ids[i] === p.id)
}, '建議缺少對應政策')
export const errorSchema = z.strictObject({
  code: z.enum(['VALIDATION', 'NOT_FOUND', 'UNAVAILABLE', 'CONFLICT']),
  message: label, retryable: z.boolean(),
}).refine(e => e.retryable === (e.code === 'UNAVAILABLE'))

export type CreateInput = z.infer<typeof createSchema>
export type Ticket = z.infer<typeof ticketSchema>
export type Order = z.infer<typeof orderSchema>
export type Policy = z.infer<typeof policySchema>
export type Draft = z.infer<typeof draftSchema>
export type Suggestion = z.infer<typeof suggestionSchema>
export type AppError = z.infer<typeof errorSchema>
export type Result<T> = { ok: true, data: T } | { ok: false, error: AppError }

export interface TicketGateway {
  createTicket: (input: CreateInput) => Promise<Result<Ticket>>
  listTickets: () => Promise<Result<Ticket[]>>
  getOrder: (orderId: string) => Promise<Result<Order>>
  suggestReply: (ticketId: string) => Promise<Result<Suggestion>>
  resolveTicket: (ticketId: string, editedText: string) => Promise<Result<Ticket>>
}
export type ListState = { status: 'loading' | 'empty' | 'success' } | { status: 'error', error: AppError }
export interface TicketsProps {
  tickets: readonly Ticket[]
  selectedId: string | null
  listState: ListState
  gateway: Pick<TicketGateway, 'createTicket' | 'getOrder'>
}
export interface RepliesProps {
  ticket: Ticket
  gateway: Pick<TicketGateway, 'suggestReply'>
}
export interface ReviewProps {
  ticket: Ticket
  gateway: Pick<TicketGateway, 'resolveTicket'>
}
export type TicketsEvents = { created: [ticket: Ticket], selected: [id: string], retryList: [] }
export type RepliesEvents = { suggested: [suggestion: Suggestion] }
export type ReviewEvents = { resolved: [ticket: Ticket], conflict: [id: string] }
