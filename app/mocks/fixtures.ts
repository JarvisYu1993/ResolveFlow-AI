import { orderSchema, policySchema } from '../../shared/contracts'

const updatedAt = '2026-12-01T00:00:00Z'
export const orders = orderSchema.array().parse([
  { id: 'DEMO-001', status: 'shipped', shippingStatus: '已出貨', updatedAt },
  { id: 'DEMO-002', status: 'processing', shippingStatus: '備貨中', updatedAt },
  { id: 'DEMO-003', status: 'delivered', shippingStatus: '已送達', updatedAt },
])
export const policies = policySchema.array().parse([
  { id: 'P-SHIP', title: '物流查詢', body: '只提供目前出貨狀態，到貨日期仍待物流確認。' },
  { id: 'P-CANCEL', title: '取消申請', body: '備貨中可提出申請，是否取消需人工核對。' },
  { id: 'P-RETURN', title: '退貨申請', body: '已送達可提出退貨需求，資格與後續處理需人工核對。' },
])
