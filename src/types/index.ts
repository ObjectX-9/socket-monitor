// WebSocket数据类型定义

export interface WebSocketData {
  id: string;
  timestamp: number;
  domain: string;
  tabUrl: string;
  tabTitle: string;
  eventType: WebSocketEventType;
  websocketUrl?: string;
  message?: string;
  messageType?: string;
  messageSize?: number;
  readyState?: number;
  protocols?: string[];
  code?: number;
  reason?: string;
  wasClean?: boolean;
  source?: 'extension' | 'page'; // 消息来源：扩展或页面
}

export type WebSocketEventType = 
  | 'connection'
  | 'open' 
  | 'message_sent'
  | 'message_received'
  | 'close'
  | 'close_initiated'
  | 'error';

export interface ChromeMessage {
  type: MessageType;
  data?: any;
  domain?: string;
  format?: 'json' | 'csv';
  message?: string;
  websocketUrl?: string;
  isEnabled?: boolean;
  importData?: WebSocketData[];
}

export type MessageType =
  | 'PING'
  | 'WEBSOCKET_EVENT'
  | 'GET_WEBSOCKET_DATA'
  | 'ADD_MONITORED_DOMAIN'
  | 'REMOVE_MONITORED_DOMAIN'
  | 'CLEAR_WEBSOCKET_DATA'
  | 'EXPORT_DATA'
  | 'IMPORT_DATA'
  | 'DATA_UPDATED'
  | 'SEND_WEBSOCKET_MESSAGE'
  | 'GET_MONITORING_STATUS'
  | 'SET_MONITORING_STATUS'
  | 'MONITORING_STATUS_CHANGED'
  | 'REFRESH_CURRENT_TAB_DATA'
  | 'REFRESH_CURRENT_TAB'
  | 'CLEAR_UNREAD_COUNT';

export interface ChromeResponse {
  status?: string;
  timestamp?: number;
  data?: WebSocketData[];
  domains?: string[];
  success?: boolean;
  isMonitoringEnabled?: boolean;
}

export interface FilterOptions {
  eventType?: string;
  domain?: string;
  timeRange?: string;
  searchText?: string;
} 