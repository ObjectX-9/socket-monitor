import React, { useState, useEffect } from 'react'
import { Button, Modal, Space, Typography, message, Tag, Select, Input } from 'antd'
import { ExportOutlined, DeleteOutlined, ThunderboltOutlined, SettingOutlined, SearchOutlined, SendOutlined } from '@ant-design/icons'
import { WebSocketData, ChromeMessage, ChromeResponse } from '@/types'
import { formatTimestamp, getEventTypeText } from '@/utils/format'
import DataList from './components/DataList'
import Settings from './components/Settings'
import './global.less'

const { Title } = Typography

interface AppState {
  websocketData: WebSocketData[]
  monitoredDomains: string[]
  showExportModal: boolean
  showDetailModal: boolean
  showSendMessageModal: boolean
  selectedItem: WebSocketData | null
  currentPage: 'home' | 'settings'
  filters: {
    eventType?: string
    domain?: string
    searchText?: string
  }
  sendMessage: {
    websocketUrl: string
    message: string
  }
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    websocketData: [],
    monitoredDomains: [],
    showExportModal: false,
    showDetailModal: false,
    showSendMessageModal: false,
    selectedItem: null,
    currentPage: 'home',
    filters: {},
    sendMessage: {
      websocketUrl: '',
      message: ''
    }
  })

  // 发送消息到background script
  const sendMessage = async (message: ChromeMessage): Promise<ChromeResponse | null> => {
    try {
      return await chrome.runtime.sendMessage(message)
    } catch (error) {
      console.error('发送消息失败:', error)
      return null
    }
  }

  // 加载数据
  const loadData = async () => {
    const response = await sendMessage({ type: 'GET_WEBSOCKET_DATA' })
    if (response) {
      setState(prev => ({
        ...prev,
        websocketData: response.data || [],
        monitoredDomains: response.domains || []
      }))
    }
  }

  // 监听数据更新
  useEffect(() => {
    loadData()

    const handleMessage = (message: any) => {
      if (message.type === 'DATA_UPDATED') {
        loadData()
      }
    }

    chrome.runtime.onMessage.addListener(handleMessage)
    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage)
    }
  }, [])

  // 添加监控域名
  const addMonitoredDomain = async (domain: string) => {
    const response = await sendMessage({ 
      type: 'ADD_MONITORED_DOMAIN', 
      domain 
    })
    if (response?.success) {
      message.success(`已添加监控域名: ${domain}`)
      loadData()
    }
  }

  // 移除监控域名
  const removeMonitoredDomain = async (domain: string) => {
    const response = await sendMessage({ 
      type: 'REMOVE_MONITORED_DOMAIN', 
      domain 
    })
    if (response?.success) {
      message.success(`已移除监控域名: ${domain}`)
      loadData()
    }
  }

  // 清空数据
  const clearData = async () => {
    const response = await sendMessage({ type: 'CLEAR_WEBSOCKET_DATA' })
    if (response?.success) {
      message.success('数据已清空')
      loadData()
    }
  }

  // 导出数据
  const exportData = async (format: 'json' | 'csv') => {
    const response = await sendMessage({ 
      type: 'EXPORT_DATA', 
      format 
    })
    if (response?.success) {
      message.success(`数据已导出为 ${format.toUpperCase()} 格式`)
      setState(prev => ({ ...prev, showExportModal: false }))
    }
  }

  // 发送WebSocket消息
  const sendWebSocketMessage = async () => {
    if (!state.sendMessage.websocketUrl || !state.sendMessage.message) {
      message.error('请输入WebSocket URL和消息内容')
      return
    }

    const payload = {
      type: 'SEND_WEBSOCKET_MESSAGE' as const,
      websocketUrl: state.sendMessage.websocketUrl,
      message: state.sendMessage.message
    }

    // 先立即关闭弹窗与重置（不等待发送结果）
    setState(prev => ({ 
      ...prev, 
      showSendMessageModal: false,
      sendMessage: { websocketUrl: '', message: '' }
    }))

    // 异步发送并提示结果（不影响已关闭的弹窗）
    sendMessage(payload)
      .then((response) => {
        if (response?.success) {
          message.success('消息发送成功')
        } else {
          message.warning('已尝试发送，但页面可能未注入或未匹配到连接')
        }
      })
      .catch(() => {
        message.warning('已尝试发送，但页面可能未注入或未匹配到连接')
      })
  }

  // 显示详情
  const showDetail = (item: WebSocketData) => {
    setState(prev => ({
      ...prev,
      selectedItem: item,
      showDetailModal: true
    }))
  }

  // 格式化时间
  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp)
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`
  }

  // 格式化详细消息
  const formatDetailMessage = (message?: string): { content: string; isJson: boolean; type: string } => {
    if (!message) return { content: '', isJson: false, type: 'empty' }
    
    try {
      // 尝试解析 Socket.IO 格式消息 (如: 42["event", data])
      if (message.match(/^\d+\[/)) {
        const jsonPart = message.substring(message.indexOf('['))
        const parsed = JSON.parse(jsonPart)
        return {
          content: JSON.stringify(parsed, null, 2),
          isJson: true,
          type: 'socket.io'
        }
      }
      
      // 尝试解析普通 JSON
      if (message.startsWith('{') || message.startsWith('[')) {
        const parsed = JSON.parse(message)
        return {
          content: JSON.stringify(parsed, null, 2),
          isJson: true,
          type: 'json'
        }
      }
      
      // 纯文本消息
      return {
        content: message,
        isJson: false,
        type: 'text'
      }
    } catch {
      // 解析失败，作为纯文本处理
      return {
        content: message,
        isJson: false,
        type: 'text'
      }
    }
  }

  return (
    <div style={{ 
      width: '500px', 
      minHeight: '680px', 
      background: '#fdfdfd',
      borderRadius: '8px',
      overflow: 'hidden',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
      border: '1px solid #e9ecef'
    }}>
      {/* 头部 */}
      <div style={{
        background: '#6c757d',
        color: 'white',
        padding: '20px',
        textAlign: 'center'
      }}>
        <Space align="center" size={12}>
          <ThunderboltOutlined style={{ fontSize: '20px', color: '#fff' }} />
          <Title level={4} style={{ color: 'white', margin: 0, fontWeight: 600 }}>
            WebSocket 监控台
          </Title>
        </Space>
        <div style={{ 
          marginTop: '8px', 
          fontSize: '12px', 
          opacity: 0.9,
          fontWeight: 400
        }}>
          实时监控 WebSocket 连接和消息
        </div>
      </div>

      {/* 操作按钮和状态栏 */}
      <div style={{ 
        background: '#f8f9fa',
        borderBottom: '1px solid #e9ecef'
      }}>
        {/* 第一行：操作按钮和状态信息 */}
        <div style={{ 
          padding: '16px 20px 12px', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center' 
        }}>
          <div>
            {state.currentPage === 'home' && (
              <Space>
                <Button 
                  type="primary" 
                  icon={<SendOutlined />}
                  onClick={() => setState(prev => ({ ...prev, showSendMessageModal: true }))}
                  size="small"
                >
                  发送消息
                </Button>
                <Button 
                  type="default" 
                  icon={<ExportOutlined />}
                  onClick={() => setState(prev => ({ ...prev, showExportModal: true }))}
                  size="small"
                >
                  导出数据
                </Button>
                <Button 
                  danger 
                  icon={<DeleteOutlined />}
                  onClick={clearData}
                  size="small"
                >
                  清空数据
                </Button>
              </Space>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {state.currentPage === 'home' && state.monitoredDomains.length > 0 && (
              <div>
                <Space wrap size={[4, 4]}>
                  {state.monitoredDomains.slice(0, 2).map(domain => (
                    <Tag key={domain} color="blue" style={{ margin: 0, fontSize: '11px' }}>
                      {domain}
                    </Tag>
                  ))}
                  {state.monitoredDomains.length > 2 && (
                    <Tag color="default" style={{ margin: 0, fontSize: '11px' }}>
                      +{state.monitoredDomains.length - 2}
                    </Tag>
                  )}
                </Space>
              </div>
            )}
            <Button 
              type={state.currentPage === 'settings' ? 'primary' : 'default'}
              icon={<SettingOutlined />}
              onClick={() => setState(prev => ({ 
                ...prev, 
                currentPage: prev.currentPage === 'home' ? 'settings' : 'home' 
              }))}
              size="small"
            >
              {state.currentPage === 'settings' ? '返回' : '设置'}
            </Button>
          </div>
        </div>
        
        {/* 第二行：筛选控件 */}
        {state.currentPage === 'home' && (
          <div style={{ 
            padding: '0 20px 16px',
            display: 'flex', 
            gap: '12px',
            alignItems: 'center'
          }}>
            <Input
              placeholder="搜索消息内容"
              value={state.filters.searchText}
              onChange={(e) => setState(prev => ({ 
                ...prev, 
                filters: { ...prev.filters, searchText: e.target.value } 
              }))}
              prefix={<SearchOutlined />}
              size="small"
              style={{ flex: 1, maxWidth: '200px' }}
              allowClear
            />
            <Select
              placeholder="事件类型"
              value={state.filters.eventType}
              onChange={(value) => setState(prev => ({ 
                ...prev, 
                filters: { ...prev.filters, eventType: value } 
              }))}
              size="small"
              style={{ width: '120px' }}
              allowClear
            >
              <Select.Option value="connection">连接</Select.Option>
              <Select.Option value="open">打开</Select.Option>
              <Select.Option value="message_sent">发送</Select.Option>
              <Select.Option value="message_received">接收</Select.Option>
              <Select.Option value="close">关闭</Select.Option>
              <Select.Option value="error">错误</Select.Option>
            </Select>
            <Select
              placeholder="筛选域名"
              value={state.filters.domain}
              onChange={(value) => setState(prev => ({ 
                ...prev, 
                filters: { ...prev.filters, domain: value } 
              }))}
              size="small"
              style={{ width: '120px' }}
              allowClear
            >
              {Array.from(new Set(state.websocketData.map(item => item.domain))).map(domain => (
                <Select.Option key={domain} value={domain}>{domain}</Select.Option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {/* 页面内容 */}
      {state.currentPage === 'home' ? (
        <DataList
          data={state.websocketData}
          onShowDetail={showDetail}
          formatTime={formatTime}
          filters={state.filters}
        />
      ) : (
        <Settings
          monitoredDomains={state.monitoredDomains}
          onAddDomain={addMonitoredDomain}
          onRemoveDomain={removeMonitoredDomain}
        />
      )}

              {/* 发送消息模态框 */}
        <Modal
          title="发送WebSocket消息"
          open={state.showSendMessageModal}
          onCancel={() => setState(prev => ({ ...prev, showSendMessageModal: false }))}
          footer={[
            <Button key="cancel" onClick={() => setState(prev => ({ ...prev, showSendMessageModal: false }))}>
              取消
            </Button>,
            <Button key="send" type="primary" onClick={sendWebSocketMessage}>
              发送
            </Button>,
          ]}
          width={600}
        >
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                WebSocket URL:
              </label>
              <Select
                placeholder="选择活跃的WebSocket连接"
                value={state.sendMessage.websocketUrl}
                onChange={(value) => setState(prev => ({ 
                  ...prev, 
                  sendMessage: { ...prev.sendMessage, websocketUrl: value } 
                }))}
                style={{ width: '100%' }}
                showSearch
                allowClear
              >
                {Array.from(new Set(
                  state.websocketData
                    .filter(item => item.eventType === 'connection' || item.eventType === 'open')
                    .map(item => item.websocketUrl)
                    .filter(Boolean)
                )).map(url => (
                  <Select.Option key={url} value={url}>{url}</Select.Option>
                ))}
              </Select>
              <Input
                placeholder="或手动输入WebSocket URL"
                value={state.sendMessage.websocketUrl}
                onChange={(e) => setState(prev => ({ 
                  ...prev, 
                  sendMessage: { ...prev.sendMessage, websocketUrl: e.target.value } 
                }))}
                style={{ marginTop: '8px' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                消息内容:
              </label>
              <Input.TextArea
                placeholder="输入要发送的消息内容"
                value={state.sendMessage.message}
                onChange={(e) => setState(prev => ({ 
                  ...prev, 
                  sendMessage: { ...prev.sendMessage, message: e.target.value } 
                }))}
                rows={6}
                style={{ fontFamily: 'Monaco, Consolas, "Courier New", monospace' }}
              />
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
                <p>支持的格式:</p>
                <p>• JSON: {`{"type": "message", "data": "hello"}`}</p>
                <p>• Socket.IO: {`["event_name", {"key": "value"}]`}</p>
                <p>• 纯文本: hello world</p>
              </div>
            </div>
          </Space>
        </Modal>

        {/* 导出模态框 */}
        <Modal
          title="导出数据"
          open={state.showExportModal}
          onCancel={() => setState(prev => ({ ...prev, showExportModal: false }))}
          footer={[
            <Button key="cancel" onClick={() => setState(prev => ({ ...prev, showExportModal: false }))}>
              取消
            </Button>,
            <Button key="json" type="primary" onClick={() => exportData('json')}>
              导出为 JSON
            </Button>,
            <Button key="csv" onClick={() => exportData('csv')}>
              导出为 CSV
            </Button>,
          ]}
        >
          <p>选择导出格式：</p>
          <p>• JSON：包含完整数据结构</p>
          <p>• CSV：表格格式，便于Excel查看</p>
        </Modal>

      {/* 详情模态框 */}
      <Modal
        title="消息详情"
        open={state.showDetailModal}
        onCancel={() => setState(prev => ({ ...prev, showDetailModal: false }))}
        footer={[
          <Button key="close" onClick={() => setState(prev => ({ ...prev, showDetailModal: false }))}>
            关闭
          </Button>
        ]}
        width={600}
      >
        {state.selectedItem && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <div><strong>时间:</strong> {formatTimestamp(state.selectedItem.timestamp)}</div>
            <div><strong>域名:</strong> {state.selectedItem.domain}</div>
            <div><strong>事件:</strong> {getEventTypeText(state.selectedItem.eventType)}</div>
            <div><strong>URL:</strong> {state.selectedItem.websocketUrl}</div>
            {state.selectedItem.message && (() => {
              const formatted = formatDetailMessage(state.selectedItem.message)
              return (
                <div>
                  <div style={{ marginBottom: '8px' }}>
                    <strong>消息:</strong>
                    <span style={{ 
                      marginLeft: '8px', 
                      fontSize: '11px', 
                      padding: '2px 6px', 
                      borderRadius: '4px',
                      backgroundColor: formatted.type === 'socket.io' ? '#e6f7ff' : 
                                     formatted.type === 'json' ? '#f6ffed' : '#f5f5f5',
                      color: formatted.type === 'socket.io' ? '#1890ff' : 
                             formatted.type === 'json' ? '#52c41a' : '#666'
                    }}>
                      {formatted.type === 'socket.io' ? 'Socket.IO' : 
                       formatted.type === 'json' ? 'JSON' : '文本'}
                    </span>
                  </div>
                  <pre style={{ 
                    background: formatted.isJson ? '#f9f9f9' : '#f5f5f5',
                    padding: '12px', 
                    borderRadius: '6px',
                    fontSize: formatted.isJson ? '13px' : '12px',
                    maxHeight: '400px',
                    overflow: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                    lineHeight: formatted.isJson ? '1.5' : '1.4',
                    border: `1px solid ${formatted.isJson ? '#e6f7ff' : '#e8e8e8'}`,
                    fontFamily: formatted.isJson ? 'Monaco, Consolas, "Courier New", monospace' : 'inherit'
                  }}>
                    {formatted.content}
                  </pre>
                </div>
              )
            })()}
          </Space>
        )}
      </Modal>
    </div>
  )
}

export default App 