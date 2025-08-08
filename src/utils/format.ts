// 格式化工具函数

// 格式化时间戳
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// 格式化相对时间
export function formatRelativeTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  if (diff < 60000) {
    return '刚刚'
  } else if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}分钟前`
  } else if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)}小时前`
  } else {
    return date.toLocaleDateString()
  }
}

// 截断文本
export function truncateText(text: string, maxLength: number): string {
  if (!text) return ''
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
}

// 格式化消息预览
export function formatMessagePreview(message?: string): string {
  if (!message) return ''
  
  try {
    // Socket.IO消息格式
    if (typeof message === 'string' && message.match(/^\d+\[/)) {
      const jsonPart = message.substring(message.indexOf('['))
      const parsed = JSON.parse(jsonPart)
      if (Array.isArray(parsed) && parsed.length > 0) {
        const eventName = parsed[0]
        const data = parsed[1] || {}
        const dataStr = Object.keys(data).length > 0 ? 
          ` ${JSON.stringify(data).substring(0, 20)}...` : ''
        return `🔌[${eventName}]${dataStr}`
      }
    } 
    // 普通JSON
    else if (message.startsWith('{') || message.startsWith('[')) {
      const parsed = JSON.parse(message)
      const preview = JSON.stringify(parsed).substring(0, 30)
      return `📋${preview}...`
    }
  } catch (e) {
    // 如果解析失败，返回截断的原始消息
  }
  
  return `📝${truncateText(message, 30)}`
}

// 获取事件类型文本
export function getEventTypeText(eventType: string): string {
  const typeMap: Record<string, string> = {
    'connection': '连接',
    'open': '打开',
    'message_sent': '发送',
    'message_received': '接收',
    'close': '关闭',
    'close_initiated': '主动关闭',
    'error': '错误'
  }
  return typeMap[eventType] || eventType
}

// 获取连接状态文本
export function getReadyStateText(readyState: number): string {
  const stateMap: Record<number, string> = {
    0: 'CONNECTING (连接中)',
    1: 'OPEN (已连接)',
    2: 'CLOSING (关闭中)',
    3: 'CLOSED (已关闭)'
  }
  return stateMap[readyState] || `未知状态 (${readyState})`
}

// HTML转义
export function escapeHtml(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

// 验证域名格式
export function validateDomain(domain: string): boolean {
  const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/
  return domainRegex.test(domain)
}

// 提取Socket.IO事件名称
export function extractEventName(message?: string): string {
  if (!message) return ''
  
  try {
    // Socket.IO消息格式: 42["eventName", {...}]
    if (typeof message === 'string' && message.match(/^\d+\[/)) {
      const jsonPart = message.substring(message.indexOf('['))
      const parsed = JSON.parse(jsonPart)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed[0] || ''
      }
    }
  } catch (e) {
    // 解析失败
  }
  
  return ''
}

// 从URL中提取干净的域名
export function extractCleanDomain(url?: string): string {
  if (!url) return ''
  
  try {
    const urlObj = new URL(url)
    let hostname = urlObj.hostname
    
    // 移除www前缀
    if (hostname.startsWith('www.')) {
      hostname = hostname.substring(4)
    }
    
    return hostname
  } catch (e) {
    return ''
  }
}

// 获取事件方向（接收/发送）
export function getEventDirection(eventType: string): string {
  if (eventType === 'message_sent') return '发送'
  if (eventType === 'message_received') return '接收'
  if (eventType === 'open' || eventType === 'connection') return '连接'
  if (eventType === 'close' || eventType === 'close_initiated') return '断开'
  if (eventType === 'error') return '错误'
  return eventType
}

// 从URL中提取域名关键词作为标签
export function extractDomainTag(url?: string, domain?: string): string {
  if (url) {
    try {
      const urlObj = new URL(url)
      let hostname = urlObj.hostname
      
      // 移除www和子域名前缀，提取主域名
      if (hostname.startsWith('www.')) {
        hostname = hostname.substring(4)
      }
      
      // 提取域名的主要部分作为标签
      const parts = hostname.split('.')
      if (parts.length >= 2) {
        return parts[0] // 返回主域名部分，如 "wegic" from "wegic.ai"
      }
      
      return hostname
    } catch (e) {
      // URL解析失败，使用domain
    }
  }
  
  if (domain) {
    const parts = domain.split('.')
    return parts[0] || domain
  }
  
  return 'unknown'
}

// 分析事件名称，提取功能模块标签
export function extractFunctionTag(eventName: string): string {
  if (!eventName || typeof eventName !== 'string') return 'unknown'
  
  // 直接返回事件名称作为功能标签
  return eventName
}

// 基于事件名称生成操作类型标签
export function extractOperationTag(eventName: string): string {
  if (!eventName || typeof eventName !== 'string') return 'action'
  
  // 根据事件名称推断操作类型
  if (eventName.includes('login') || eventName.includes('signin') || eventName.includes('signup')) {
    return 'auth'
  } else if (eventName.includes('page') || eventName.includes('view') || eventName.includes('website')) {
    return 'navigation'
  } else if (eventName.includes('survey') || eventName.includes('form')) {
    return 'form'
  } else if (eventName.includes('message') || eventName.includes('chat')) {
    return 'communication'
  } else if (eventName.includes('data') || eventName.includes('sync')) {
    return 'data'
  } else if (eventName.includes('function') || eventName.includes('basic')) {
    return 'function'
  } else {
    return 'action'
  }
}

// 为事件生成三种标签：域名、功能、操作类型
export function generateEventTags(eventName: string, _eventType: string, websocketUrl?: string, domain?: string): Array<{text: string, type: 'domain' | 'function' | 'operation'}> {
  const tags: Array<{text: string, type: 'domain' | 'function' | 'operation'}> = []
  
  // 1. 域名标签 (紫色)
  const domainTag = extractDomainTag(websocketUrl, domain)
  tags.push({ text: domainTag, type: 'domain' })
  
  // 2. 功能标签 (绿色)
  if (eventName) {
    const functionTag = extractFunctionTag(eventName)
    tags.push({ text: functionTag, type: 'function' })
  }
  
  // 3. 操作类型标签 (橙色)
  if (eventName) {
    const operationTag = extractOperationTag(eventName)
    tags.push({ text: operationTag, type: 'operation' })
  }
  
  return tags
} 