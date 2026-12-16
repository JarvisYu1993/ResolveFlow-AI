import type { Draft, Order, Policy, Ticket } from '../../shared/contracts'

const rules = [
  { pattern: /包裹|物流/, status: 'shipped', id: 'P-SHIP', text: '您的訂單已出貨，到貨日期仍待物流確認。' },
  { pattern: /取消/, status: 'processing', id: 'P-CANCEL', text: '您的訂單仍在備貨中，可提出取消申請，是否取消需人工核對。' },
  { pattern: /退貨/, status: 'delivered', id: 'P-RETURN', text: '您的訂單已送達，可提出退貨需求，資格與後續處理需人工核對。' },
]

export function draftFor(ticket: Ticket, order: Order | undefined, policies: Policy[]): Draft {
  const matches = rules.filter(rule => rule.pattern.test(ticket.question))
  const rule = matches[0]
  if (!rule || matches.length !== 1 || /退款|退費/.test(ticket.question)
    || rule.status !== order?.status || !policies.some(p => p.id === rule.id)) {
    return { recommendation: 'review', text: '', sourcePolicyIds: [] }
  }
  return { recommendation: 'ready_for_review', text: rule.text, sourcePolicyIds: [rule.id] }
}
