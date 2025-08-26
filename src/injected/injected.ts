// 注入脚本 - 在页面环境中监控WebSocket
import { WebSocketData } from '@/types';

(function() {
  'use strict';
  
  // 监控状态
  let isMonitoringEnabled = true;
  
  // 调试日志
  function debugLog(message: string, data?: any) {
    // 只有在监控启用时才输出调试日志
    if (isMonitoringEnabled) {
      console.log(`[WebSocket监控器] ${message}`, data || '');
    }
  }
  
  debugLog('WebSocket监控脚本已注入', window.location.href);
  debugLog('当前域名', window.location.hostname);
  
  // 保存原始的WebSocket构造函数
  const OriginalWebSocket = window.WebSocket;
  
  // 存储活跃的WebSocket连接
  const activeWebSockets = new Map<string, WebSocket>();
  
  // 标记当前正在通过扩展发送消息
  let isExtensionSending = false;
  
  // 检查是否已经被代理过
  if ((OriginalWebSocket as any)._isProxied) {
    debugLog('WebSocket已被代理，跳过重复代理');
    return;
  }
  
  if (!OriginalWebSocket) {
    debugLog('警告: WebSocket API 不可用');
    return;
  }
  
  // 创建新的WebSocket构造函数
  function WebSocketProxy(url: string | URL, protocols?: string | string[]) {
    
    // 创建原始WebSocket实例
    const ws = new OriginalWebSocket(url, protocols);
    const urlString = url.toString();
    
    // 存储连接实例
    activeWebSockets.set(urlString, ws);
    
    // 发送连接事件
    sendWebSocketEvent({
      eventType: 'connection',
      websocketUrl: urlString,
      protocols: Array.isArray(protocols) ? protocols : (protocols ? [protocols] : undefined),
      readyState: ws.readyState,
      timestamp: Date.now()
    });
    
    // 监控状态变化
    const originalAddEventListener = ws.addEventListener.bind(ws);
    
    // 劫持addEventListener
    ws.addEventListener = function(type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions) {
      const wrappedListener = function(event: Event) {
        // 记录事件
        if (type === 'open') {
          sendWebSocketEvent({
            eventType: 'open',
            websocketUrl: url.toString(),
            readyState: ws.readyState,
            timestamp: Date.now()
          });
        } else if (type === 'close') {
          const closeEvent = event as CloseEvent;
          sendWebSocketEvent({
            eventType: 'close',
            websocketUrl: url.toString(),
            readyState: ws.readyState,
            code: closeEvent.code,
            reason: closeEvent.reason,
            wasClean: closeEvent.wasClean,
            timestamp: Date.now()
          });
        } else if (type === 'error') {
          sendWebSocketEvent({
            eventType: 'error',
            websocketUrl: url.toString(),
            readyState: ws.readyState,
            timestamp: Date.now()
          });
        } else if (type === 'message') {
          const messageEvent = event as MessageEvent;
          sendWebSocketEvent({
            eventType: 'message_received',
            websocketUrl: url.toString(),
            readyState: ws.readyState,
            message: messageEvent.data,
            messageType: typeof messageEvent.data,
            messageSize: messageEvent.data ? messageEvent.data.length : 0,
            timestamp: Date.now()
          });
        }
        
        // 调用原始监听器
        if (listener) {
          if (typeof listener === 'function') {
            listener.call(ws, event);
          } else {
            listener.handleEvent.call(listener, event);
          }
        }
      };
      
      return originalAddEventListener(type, wrappedListener, options);
    };
    
    // 监控直接设置的事件处理器
    let _onopen: ((this: WebSocket, ev: Event) => any) | null = null;
    let _onclose: ((this: WebSocket, ev: CloseEvent) => any) | null = null;
    let _onerror: ((this: WebSocket, ev: Event) => any) | null = null;
    let _onmessage: ((this: WebSocket, ev: MessageEvent) => any) | null = null;
    
    Object.defineProperty(ws, 'onopen', {
      get: () => _onopen,
      set: (handler: ((this: WebSocket, ev: Event) => any) | null) => {
        _onopen = handler;
        originalAddEventListener('open', function(event: Event) {
          sendWebSocketEvent({
            eventType: 'open',
            websocketUrl: url.toString(),
            readyState: ws.readyState,
            timestamp: Date.now()
          });
          if (_onopen) _onopen.call(ws, event);
        });
      }
    });
    
    Object.defineProperty(ws, 'onclose', {
      get: () => _onclose,
      set: (handler: ((this: WebSocket, ev: CloseEvent) => any) | null) => {
        _onclose = handler;
        originalAddEventListener('close', function(event: Event) {
          const closeEvent = event as CloseEvent;
          // 移除存储的连接
          activeWebSockets.delete(urlString);
          
          sendWebSocketEvent({
            eventType: 'close',
            websocketUrl: urlString,
            readyState: ws.readyState,
            code: closeEvent.code,
            reason: closeEvent.reason,
            wasClean: closeEvent.wasClean,
            timestamp: Date.now()
          });
          if (_onclose) _onclose.call(ws, closeEvent);
        });
      }
    });
    
    Object.defineProperty(ws, 'onerror', {
      get: () => _onerror,
      set: (handler: ((this: WebSocket, ev: Event) => any) | null) => {
        _onerror = handler;
        originalAddEventListener('error', function(event: Event) {
          sendWebSocketEvent({
            eventType: 'error',
            websocketUrl: url.toString(),
            readyState: ws.readyState,
            timestamp: Date.now()
          });
          if (_onerror) _onerror.call(ws, event);
        });
      }
    });
    
    Object.defineProperty(ws, 'onmessage', {
      get: () => _onmessage,
      set: (handler: ((this: WebSocket, ev: MessageEvent) => any) | null) => {
        _onmessage = handler;
        originalAddEventListener('message', function(event: Event) {
          const messageEvent = event as MessageEvent;
          sendWebSocketEvent({
            eventType: 'message_received',
            websocketUrl: url.toString(),
            readyState: ws.readyState,
            message: messageEvent.data,
            messageType: typeof messageEvent.data,
            messageSize: messageEvent.data ? messageEvent.data.length : 0,
            timestamp: Date.now()
          });
          if (_onmessage) _onmessage.call(ws, messageEvent);
        });
      }
    });
    
    // 劫持send方法
    const originalSend = ws.send.bind(ws);
    ws.send = function(data: string | ArrayBufferLike | Blob | ArrayBufferView) {
      // 检查调用栈，判断是否来自扩展
            // 仅用明确标记判断是否来自扩展，避免误将页面心跳帧标记为扩展发送
      const isFromExtension = isExtensionSending;
      
      // 只有在监控启用时才显示控制台信息
      if (isMonitoringEnabled) {
        // 在控制台显示发送信息（区分来源）
        if (isFromExtension) {
          console.log(`%c[WebSocket扩展→Network] ${url.toString()}`, 'color: #2196F3; font-weight: bold');
          console.log('📤 扩展发送:', data);
          console.log('🔍 调用栈匹配: 扩展发送');
          console.log('🔍 消息详细信息:', {
            messageType: typeof data,
            messageLength: data?.toString ? data.toString().length : 'N/A',
            rawData: data,
            stringified: data?.toString ? data.toString() : 'N/A',
            isExtensionSendingFlag: isExtensionSending
          });
        } else {
          console.log(`%c[WebSocket页面→Network] ${url.toString()}`, 'color: #9C27B0; font-weight: bold');
          console.log('📤 页面发送:', data);
          console.log('🔍 调用栈匹配: 页面发送');
          console.log('🔍 消息详细信息:', {
            messageType: typeof data,
            messageLength: data?.toString ? data.toString().length : 'N/A',
            rawData: data,
            stringified: data?.toString ? data.toString() : 'N/A'
          });
        }
      }
      
      // 发送事件记录（sendWebSocketEvent 内部已经检查 isMonitoringEnabled）
      sendWebSocketEvent({
        eventType: 'message_sent',
        websocketUrl: url.toString(),
        readyState: ws.readyState,
        message: data.toString(),
        messageType: typeof data,
        messageSize: data ? data.toString().length : 0,
        timestamp: Date.now(),
        source: isFromExtension ? 'extension' : 'page' // 添加来源标识
      });
      
      // 调用原始send方法，这样Network面板就能捕获到
      return originalSend(data);
    };
    
    // 劫持close方法
    const originalClose = ws.close.bind(ws);
    ws.close = function(code?: number, reason?: string) {
      sendWebSocketEvent({
        eventType: 'close_initiated',
        websocketUrl: url.toString(),
        readyState: ws.readyState,
        code: code,
        reason: reason,
        timestamp: Date.now()
      });
      
      return originalClose(code, reason);
    };
    
    return ws;
  }
  
  // 复制原始WebSocket的属性
  WebSocketProxy.prototype = OriginalWebSocket.prototype;
  (WebSocketProxy as any).CONNECTING = OriginalWebSocket.CONNECTING;
  (WebSocketProxy as any).OPEN = OriginalWebSocket.OPEN;
  (WebSocketProxy as any).CLOSING = OriginalWebSocket.CLOSING;
  (WebSocketProxy as any).CLOSED = OriginalWebSocket.CLOSED;
  
  // 标记代理状态
  (WebSocketProxy as any)._isProxied = true;
  
  // 替换全局WebSocket
  (window as any).WebSocket = WebSocketProxy;
  
  debugLog('WebSocket代理已设置，原始构造函数已替换');
  
  // 发送WebSocket事件到content script
  function sendWebSocketEvent(eventData: Partial<WebSocketData>) {
    // 只有在监控启用时才发送事件
    if (!isMonitoringEnabled) return;
    
    debugLog('发送WebSocket事件', eventData.eventType);
    window.postMessage({
      type: 'WEBSOCKET_EVENT_FROM_PAGE',
      data: eventData
    }, '*');
  }
  
  debugLog('WebSocket代理已设置完成');
  
  // 刷新WebSocket状态 - 重新报告当前活跃的连接
  function refreshWebSocketStatus() {
    debugLog('开始刷新WebSocket状态，当前活跃连接数:', activeWebSockets.size);
    
    // 检查是否有Socket.IO连接
    const hasSocketIO = !!((window as any).io || (window as any).Socket);
    if (hasSocketIO) {
      debugLog('检测到Socket.IO，尝试获取连接信息');
      
      // 尝试从Socket.IO获取连接信息
      try {
        const io = (window as any).io;
        if (io && io.sockets) {
          Object.values(io.sockets).forEach((socket: any) => {
            if (socket && socket.io && socket.io.uri) {
              const socketUrl = socket.io.uri;
              debugLog('发现Socket.IO连接:', socketUrl);
              
              sendWebSocketEvent({
                eventType: 'connection',
                websocketUrl: socketUrl,
                readyState: socket.connected ? WebSocket.OPEN : WebSocket.CONNECTING,
                timestamp: Date.now()
              });
              
              if (socket.connected) {
                setTimeout(() => {
                  sendWebSocketEvent({
                    eventType: 'open',
                    websocketUrl: socketUrl,
                    readyState: WebSocket.OPEN,
                    timestamp: Date.now()
                  });
                }, 50);
              }
            }
          });
        }
      } catch (e) {
        debugLog('获取Socket.IO连接信息时出错:', e);
      }
    }
    
    // 报告已知的WebSocket连接
    activeWebSockets.forEach((ws, url) => {
      // 重新发送连接事件，让监控面板重新识别这个URL
      sendWebSocketEvent({
        eventType: 'connection',
        websocketUrl: url,
        readyState: ws.readyState,
        timestamp: Date.now()
      });
      debugLog('重新报告连接事件:', url);
      
      // 如果连接已经打开，也发送打开事件
      if (ws.readyState === WebSocket.OPEN) {
        setTimeout(() => {
          sendWebSocketEvent({
            eventType: 'open',
            websocketUrl: url,
            readyState: ws.readyState,
            timestamp: Date.now()
          });
          debugLog('重新报告打开事件:', url);
        }, 50); // 稍微延迟以确保事件顺序
      }
    });
    
    // 发送状态汇总
    const summary = {
      activeConnections: activeWebSockets.size,
      hasSocketIO: hasSocketIO,
      timestamp: Date.now()
    };
    
    debugLog('WebSocket状态刷新完成，汇总信息:', summary);
  }
  
  // 监控Socket.IO特殊处理
  if ((window as any).io || (window as any).Socket) {
    debugLog('🔍 检测到Socket.IO库存在');
  }
  
  // 监控可能的延迟加载的WebSocket库
  const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach(function(node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as Element;
            if (element.tagName === 'SCRIPT') {
              const scriptElement = element as HTMLScriptElement;
              if (scriptElement.src.includes('socket.io') || 
                  scriptElement.textContent?.includes('socket.io') ||
                  scriptElement.textContent?.includes('new WebSocket')) {
                
                // 重新确保WebSocket代理仍然有效
                if ((window as any).WebSocket !== WebSocketProxy) {
                  (window as any).WebSocket = WebSocketProxy;
                }
              }
            }
          }
        });
      }
    });
  });
  
  observer.observe(document, {
    childList: true,
    subtree: true
  });
  
  // 页面卸载时清理
  window.addEventListener('beforeunload', function() {
    observer.disconnect();
  });
  

  // 响应状态检查和处理发送消息请求
  window.addEventListener('message', function(event: MessageEvent) {
    if (event.source !== window) return;
    
    if (event.data && event.data.type === 'WEBSOCKET_MONITOR_CHECK') {
      window.postMessage({
        type: 'WEBSOCKET_MONITOR_STATUS',
        status: {
          isActive: (window as any).WebSocket === WebSocketProxy,
          hasSocketIO: !!((window as any).io || (window as any).Socket),
          isMonitoringEnabled: isMonitoringEnabled,
          timestamp: Date.now()
        }
      }, '*');
    }
    
    // 处理监控状态变化
    if (event.data && event.data.type === 'MONITORING_STATUS_CHANGED' && event.data.source === 'websocket-monitor-extension') {
      isMonitoringEnabled = event.data.isEnabled;
      debugLog('监控状态已更新', isMonitoringEnabled ? '启用' : '禁用');
    }
    
    // 处理刷新WebSocket状态请求
    if (event.data && event.data.type === 'REFRESH_WEBSOCKET_STATUS' && event.data.source === 'websocket-monitor-extension') {
      debugLog('收到刷新WebSocket状态请求');
      refreshWebSocketStatus();
    }
    

    
    if (event.data && event.data.type === 'WEBSOCKET_SEND_MESSAGE' && event.data.source === 'websocket-monitor-extension') {
      // 处理发送消息请求
      const { websocketUrl, message } = event.data;
      let ws = activeWebSockets.get(websocketUrl);

      // 若严格匹配失败，尝试宽松匹配：忽略查询参数中的 sid、EIO、transport 等动态参数
      if (!ws) {
        try {
          const target = new URL(websocketUrl);
          const candidates = Array.from(activeWebSockets.keys());
          const pick = candidates.find((u) => {
            const cu = new URL(u);
            const sameOrigin = cu.origin === target.origin;
            const samePath = cu.pathname === target.pathname;
            return sameOrigin && samePath;
          });
          if (pick) ws = activeWebSockets.get(pick);
        } catch (_) {}
      }
      
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          // 设置扩展发送标记
          isExtensionSending = true;
          
          // 通过代理的send方法发送，确保被Network面板捕获
          // 这会触发我们的send代理逻辑，在那里统一处理控制台输出和Network记录
          ws.send(message);
          
          // 重置标记
          isExtensionSending = false;
          
        } catch (error) {
          // 确保重置标记
          isExtensionSending = false;
          
          // 只有在监控启用时才输出错误信息
          if (isMonitoringEnabled) {
            console.error(`%c[WebSocket扩展] 发送消息失败 → ${websocketUrl}`, 'color: #f44336; font-weight: bold');
            console.error('错误信息:', error);
            console.error('消息内容:', message);
            console.error('---');
          }
        }
      } else {
        // 只有在监控启用时才输出警告信息
        if (isMonitoringEnabled) {
          console.warn(`%c[WebSocket扩展] 连接不可用 → ${websocketUrl}`, 'color: #FF9800; font-weight: bold');
          console.warn('连接状态:', ws?.readyState);
          console.warn('可用状态:', ws ? '连接存在但未打开' : '连接不存在');
          console.warn('可用连接列表:', Array.from(activeWebSockets.keys()));
          console.warn('---');
        }
      }
    }
  });
  
})(); 