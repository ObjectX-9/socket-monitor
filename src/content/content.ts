// Content Script - 注入到页面中监控WebSocket
import { ChromeMessage } from '@/types';

// 监控状态
let isMonitoringEnabled = true;


// 注入脚本到页面中
function injectScript() {
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('injected.js');
  script.onload = function() {
    script.remove();
  };
  script.onerror = function() {
  };
  (document.head || document.documentElement).appendChild(script);
}

// 检查扩展上下文是否有效
function isExtensionContextValid(): boolean {
  try {
    return !!(chrome.runtime && chrome.runtime.id);
  } catch (error) {
    return false;
  }
}

// 安全的消息发送函数
function sendMessageSafely(message: ChromeMessage): Promise<any> {
  if (!isExtensionContextValid()) {
    return Promise.resolve(null);
  }
  
  try {
    return chrome.runtime.sendMessage(message);
  } catch (error) {
    return Promise.resolve(null);
  }
}

// 监听来自注入脚本的消息
window.addEventListener('message', function(event: MessageEvent) {
  // 只处理来自同一窗口的消息
  if (event.source !== window) return;
  
  // 检查消息类型
  if (event.data && event.data.type === 'WEBSOCKET_EVENT_FROM_PAGE') {
    // 只有在监控启用时才转发事件
    if (isMonitoringEnabled) {
      // 安全地转发到background script
      sendMessageSafely({
        type: 'WEBSOCKET_EVENT',
        data: event.data.data
      }).catch(() => {
      });
    }
  }
});

// 立即注入脚本，不等待DOM加载
injectScript();

// 获取当前监控状态
sendMessageSafely({ type: 'GET_MONITORING_STATUS' })
  .then(response => {
    if (response && response.isMonitoringEnabled !== undefined) {
      isMonitoringEnabled = response.isMonitoringEnabled;
      // 通知注入脚本当前监控状态
      window.postMessage({
        type: 'MONITORING_STATUS_CHANGED',
        isEnabled: isMonitoringEnabled,
        source: 'websocket-monitor-extension'
      }, '*');
    }
  })
  .catch(() => {});

// 为了确保在所有情况下都能拦截，再次在DOM加载完成后检查
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    if (isExtensionContextValid()) {
      // 通过postMessage检查注入脚本是否正常工作
      window.postMessage({
        type: 'WEBSOCKET_MONITOR_CHECK'
      }, '*');
    }
  });
}

// 监听检查响应
window.addEventListener('message', function(event: MessageEvent) {
  if (event.source !== window) return;
  
  if (event.data && event.data.type === 'WEBSOCKET_MONITOR_STATUS') {
  }
});

// 监听来自background script的消息
chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
  if (message.type === 'SEND_WEBSOCKET_MESSAGE') {
    // 转发发送消息请求到injected script
    window.postMessage({
      type: 'WEBSOCKET_SEND_MESSAGE',
      websocketUrl: message.websocketUrl,
      message: message.message,
      source: 'websocket-monitor-extension'
    }, '*');
  } else if (message.type === 'MONITORING_STATUS_CHANGED') {
    // 更新监控状态
    isMonitoringEnabled = message.isEnabled;
    // 通知注入脚本监控状态变化
    window.postMessage({
      type: 'MONITORING_STATUS_CHANGED',
      isEnabled: message.isEnabled,
      source: 'websocket-monitor-extension'
    }, '*');
  } else if (message.type === 'REFRESH_WEBSOCKET_STATUS') {
    // 刷新WebSocket状态
    window.postMessage({
      type: 'REFRESH_WEBSOCKET_STATUS',
      source: 'websocket-monitor-extension'
    }, '*');
  }
  
  return true;
});

// 监听扩展上下文变化
document.addEventListener('DOMContentLoaded', function() {
  // 定期检查扩展状态（每30秒）
  const checkInterval = setInterval(() => {
    if (!isExtensionContextValid()) {
      clearInterval(checkInterval);
    }
  }, 30000);
  
  // 页面卸载时清理
  window.addEventListener('beforeunload', () => {
    clearInterval(checkInterval);
  });
}); 