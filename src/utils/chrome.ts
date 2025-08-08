// Chrome API 工具函数
import { ChromeMessage, ChromeResponse } from '@/types'

// 发送消息到background script
export async function sendMessage(message: ChromeMessage): Promise<ChromeResponse | null> {
  try {
    return await chrome.runtime.sendMessage(message)
  } catch (error) {
    console.error('发送消息失败:', error)
    return null
  }
}

// 检查扩展上下文是否有效
export function isExtensionContextValid(): boolean {
  try {
    return !!(chrome.runtime && chrome.runtime.id)
  } catch (error) {
    return false
  }
} 