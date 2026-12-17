import { CLOUD_ENABLED } from '../config'
import type { Backend } from '../types'
import { createCloudBackend } from './backendCloud'
import { createLocalBackend } from './backendLocal'

let instance: Backend | null = null

/** 全局唯一后端实例：配置了 Supabase 走云端，否则本机演示模式 */
export function getBackend(): Backend {
  if (!instance) {
    instance = CLOUD_ENABLED ? createCloudBackend() : createLocalBackend()
  }
  return instance
}

export const IS_CLOUD = CLOUD_ENABLED
export { SEED_POSTS } from './backendLocal'
