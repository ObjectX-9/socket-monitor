// 后台脚本 - 处理WebSocket数据和插件事件
import { WebSocketData, ChromeMessage, ChromeResponse } from '@/types';

// 存储WebSocket数据
let websocketData: WebSocketData[] = [];
let monitoredDomains: string[] = [];
let isMonitoringEnabled: boolean = true;
let unreadMessageCount: number = 0;

// 插件安装时初始化
chrome.runtime.onInstalled.addListener(async () => {
  console.log('WebSocket监控器已安装');
  
  // 初始化存储
  const result = await chrome.storage.local.get(['websocketData', 'monitoredDomains', 'isMonitoringEnabled', 'unreadMessageCount']);
  websocketData = result.websocketData || [];
  monitoredDomains = result.monitoredDomains || [];
  isMonitoringEnabled = result.isMonitoringEnabled !== undefined ? result.isMonitoringEnabled : true;
  unreadMessageCount = result.unreadMessageCount || 0;
  
  // 初始化徽章
  updateBadge();
  
  // 如果是首次安装，添加常用域名
  if (result.monitoredDomains === undefined) {
    const defaultDomains = ['wegic.ai'];
    monitoredDomains = defaultDomains;
    await chrome.storage.local.set({ monitoredDomains: defaultDomains });
    console.log('已添加默认监控域名:', defaultDomains);
  }
});

// 从存储中加载数据
chrome.runtime.onStartup.addListener(async () => {
  const result = await chrome.storage.local.get(['websocketData', 'monitoredDomains', 'isMonitoringEnabled', 'unreadMessageCount']);
  websocketData = result.websocketData || [];
  monitoredDomains = result.monitoredDomains || [];
  isMonitoringEnabled = result.isMonitoringEnabled !== undefined ? result.isMonitoringEnabled : true;
  unreadMessageCount = result.unreadMessageCount || 0;
  
  // 初始化徽章
  updateBadge();
});

// 更新徽章显示
function updateBadge() {
  const badgeText = unreadMessageCount > 0 ? unreadMessageCount.toString() : '';
  const badgeColor = unreadMessageCount > 0 ? '#ff4d4f' : '#52c41a';
  
  chrome.action.setBadgeText({ text: badgeText });
  chrome.action.setBadgeBackgroundColor({ color: badgeColor });
}

// 清除未读计数
function clearUnreadCount() {
  unreadMessageCount = 0;
  updateBadge();
  saveToStorage();
}

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((
  message: ChromeMessage,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: ChromeResponse) => void
) => {
  switch (message.type) {
    case 'PING':
      sendResponse({ status: 'pong', timestamp: Date.now() });
      break;
      
    case 'WEBSOCKET_EVENT':
      handleWebSocketEvent(message.data, sender.tab);
      sendResponse({ success: true }); // 发送响应确认事件已处理
      break;
      
    case 'GET_WEBSOCKET_DATA':
      sendResponse({
        data: websocketData,
        domains: monitoredDomains,
        isMonitoringEnabled: isMonitoringEnabled
      });
      break;
      
    case 'ADD_MONITORED_DOMAIN':
      addMonitoredDomain(message.domain!);
      sendResponse({ success: true });
      break;
      
    case 'REMOVE_MONITORED_DOMAIN':
      removeMonitoredDomain(message.domain!);
      sendResponse({ success: true });
      break;
      
    case 'CLEAR_WEBSOCKET_DATA':
      clearWebSocketData();
      sendResponse({ success: true });
      break;
      
    case 'EXPORT_DATA':
      exportData(message.format!);
      sendResponse({ success: true });
      break;
      
    case 'IMPORT_DATA':
      importData(message.importData!);
      sendResponse({ success: true });
      break;
      
    case 'SEND_WEBSOCKET_MESSAGE':
      // 异步发送：如果 sender.tab 不存在（例如来自 popup），则使用当前活动标签页
      (async () => {
        const success = await sendWebSocketMessage(message.websocketUrl!, message.message!, sender.tab);
        sendResponse({ success });
      })();
      return true;
      
    case 'GET_MONITORING_STATUS':
      sendResponse({ isMonitoringEnabled: isMonitoringEnabled });
      break;
      
    case 'SET_MONITORING_STATUS':
      setMonitoringStatus(message.isEnabled!);
      sendResponse({ success: true, isMonitoringEnabled: isMonitoringEnabled });
      break;
      
    case 'REFRESH_CURRENT_TAB_DATA':
      (async () => {
        const success = await refreshCurrentTabData();
        sendResponse({ success });
      })();
      return true;
      
    case 'REFRESH_CURRENT_TAB':
      (async () => {
        const success = await refreshCurrentTab();
        sendResponse({ success });
      })();
      return true;
      
    case 'CLEAR_UNREAD_COUNT':
      clearUnreadCount();
      sendResponse({ success: true });
      break;
  }
  return true; // 保持消息通道开放
});

// 处理WebSocket事件
function handleWebSocketEvent(eventData: Partial<WebSocketData>, tab?: chrome.tabs.Tab) {
  if (!tab || !tab.url || !isMonitoringEnabled) return;
  
  const url = new URL(tab.url);
  const domain = url.hostname;
  
  // 检查是否是被监控的域名
  if (monitoredDomains.length === 0 || monitoredDomains.includes(domain)) {
    const record: WebSocketData = {
      id: generateId(),
      timestamp: Date.now(),
      domain: domain,
      tabUrl: tab.url,
      tabTitle: tab.title || '',
      eventType: eventData.eventType!,
      ...eventData
    };
    
    websocketData.unshift(record); // 添加到开头，最新的在前面
    
    // 对于消息类型的事件，增加未读计数
    if (eventData.eventType === 'message_received' || eventData.eventType === 'message_sent') {
      unreadMessageCount++;
      updateBadge();
    }
    
    // 限制存储数量，避免内存过大
    if (websocketData.length > 1000) {
      websocketData = websocketData.slice(0, 1000);
    }
    
    // 保存到本地存储
    saveToStorage();
    
    // 通知popup和详细页面更新
    notifyDataUpdate();
  }
}

// 添加监控域名
function addMonitoredDomain(domain: string) {
  if (domain && !monitoredDomains.includes(domain)) {
    monitoredDomains.push(domain);
    saveToStorage();
  }
}

// 移除监控域名
function removeMonitoredDomain(domain: string) {
  const index = monitoredDomains.indexOf(domain);
  if (index > -1) {
    monitoredDomains.splice(index, 1);
    saveToStorage();
  }
}

// 设置监控状态
function setMonitoringStatus(enabled: boolean) {
  isMonitoringEnabled = enabled;
  saveToStorage();
  notifyMonitoringStatusChange();
}

// 清除WebSocket数据
function clearWebSocketData() {
  websocketData = [];
  unreadMessageCount = 0; // 清空数据时也清除未读计数
  updateBadge();
  saveToStorage();
  // 不发送 notifyDataUpdate，避免可能的副作用
  // 前端会直接更新本地状态
}

// 导出数据
function exportData(format: 'json' | 'csv') {
  const data = {
    exportTime: new Date().toISOString(),
    monitoredDomains: monitoredDomains,
    websocketData: websocketData
  };
  
  let content: string;
  let filename: string;
  
  if (format === 'json') {
    content = JSON.stringify(data, null, 2);
    filename = `websocket-data-${new Date().toISOString().split('T')[0]}.json`;
  } else if (format === 'csv') {
    content = convertToCSV(websocketData);
    filename = `websocket-data-${new Date().toISOString().split('T')[0]}.csv`;
  } else {
    return;
  }
  
  // 在Service Worker中使用data URL而不是blob URL
  const dataUrl = `data:${format === 'json' ? 'application/json' : 'text/csv'};charset=utf-8,${encodeURIComponent(content)}`;
  
  chrome.downloads.download({
    url: dataUrl,
    filename: filename,
    saveAs: true
  });
}

// 导入数据
function importData(newData: WebSocketData[]) {
  if (!Array.isArray(newData) || newData.length === 0) {
    return;
  }
  
  // 验证数据格式并过滤有效记录
  const validData = newData.filter(item => {
    return item && 
           typeof item.timestamp === 'number' &&
           typeof item.domain === 'string' &&
           typeof item.eventType === 'string' &&
           item.id;
  });
  
  if (validData.length === 0) {
    return;
  }
  
  // 为导入的数据生成新的ID以避免冲突，并更新时间戳
  const processedData = validData.map(item => ({
    ...item,
    id: generateId(),
    timestamp: item.timestamp // 保持原始时间戳，但可以选择更新为当前时间
  }));
  
  // 将新数据添加到现有数据的前面
  websocketData = [...processedData, ...websocketData];
  
  // 限制总数量
  if (websocketData.length > 1000) {
    websocketData = websocketData.slice(0, 1000);
  }
  
  // 保存到存储
  saveToStorage();
  
  // 通知更新
  notifyDataUpdate();
}

// 转换为CSV格式
function convertToCSV(data: WebSocketData[]): string {
  if (data.length === 0) return '';
  
  const headers = ['时间戳', '域名', '页面URL', '页面标题', '事件类型', 'WebSocket URL', '消息内容'];
  const rows = data.map(item => [
    new Date(item.timestamp).toLocaleString(),
    item.domain,
    item.tabUrl,
    item.tabTitle,
    item.eventType,
    item.websocketUrl || '',
    item.message || ''
  ]);
  
  return [headers, ...rows].map(row => 
    row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
  ).join('\n');
}

// 保存到本地存储
async function saveToStorage() {
  await chrome.storage.local.set({
    websocketData: websocketData,
    monitoredDomains: monitoredDomains,
    isMonitoringEnabled: isMonitoringEnabled,
    unreadMessageCount: unreadMessageCount
  });
}

// 通知数据更新
function notifyDataUpdate() {
  // 通知所有监听的页面
  chrome.runtime.sendMessage({
    type: 'DATA_UPDATED',
    data: websocketData,
    domains: monitoredDomains,
    isMonitoringEnabled: isMonitoringEnabled
  }).catch(() => {
    // 忽略没有监听者的错误
  });
}

// 通知监控状态变化
async function notifyMonitoringStatusChange() {
  // 通知popup和其他监听者
  chrome.runtime.sendMessage({
    type: 'MONITORING_STATUS_CHANGED',
    isEnabled: isMonitoringEnabled
  }).catch(() => {
    // 忽略没有监听者的错误
  });
  
  // 通知所有活动标签页的content script
  try {
    const tabs = await chrome.tabs.query({});
    tabs.forEach(tab => {
      if (tab.id && tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
        chrome.tabs.sendMessage(tab.id, {
          type: 'MONITORING_STATUS_CHANGED',
          isEnabled: isMonitoringEnabled
        }).catch(() => {
          // 忽略没有content script的标签页
        });
      }
    });
  } catch (error) {
    console.error('通知标签页监控状态变化失败:', error);
  }
}

// 发送WebSocket消息
async function sendWebSocketMessage(websocketUrl: string, message: string, tab?: chrome.tabs.Tab): Promise<boolean> {
  try {
    let targetTab = tab;
    if (!targetTab) {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      targetTab = tabs[0];
    }
    if (!targetTab || !targetTab.id) {
      return false;
    }

    await chrome.tabs.sendMessage(targetTab.id, {
      type: 'SEND_WEBSOCKET_MESSAGE',
      websocketUrl,
      message
    });
    return true;
  } catch (err) {
    // 可能该页面没有注入 content script（如 chrome:// 或受限页面）
    return false;
  }
}

// 刷新当前标签页数据
async function refreshCurrentTabData(): Promise<boolean> {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentTab = tabs[0];
    
    if (!currentTab || !currentTab.id) {
      return false;
    }

    // 向当前标签页的content script发送刷新请求
    await chrome.tabs.sendMessage(currentTab.id, {
      type: 'REFRESH_WEBSOCKET_STATUS'
    });
    
    return true;
  } catch (err) {
    console.error('刷新当前标签页数据失败:', err);
    return false;
  }
}

// 刷新当前标签页
async function refreshCurrentTab(): Promise<boolean> {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentTab = tabs[0];
    
    if (!currentTab || !currentTab.id) {
      return false;
    }

    // 刷新当前标签页
    await chrome.tabs.reload(currentTab.id);
    
    return true;
  } catch (err) {
    console.error('刷新当前标签页失败:', err);
    return false;
  }
}

// 生成唯一ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
} 