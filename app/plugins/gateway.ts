import { createGateway } from '../services/gateway'

export default defineNuxtPlugin(() => ({ provide: { gateway: createGateway() } }))
