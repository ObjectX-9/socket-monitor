import React, { useState, useEffect } from 'react'
import { Button, Modal, Space, Typography, message, Tag, Select, Input, Switch } from 'antd'
import { ExportOutlined, ImportOutlined, DeleteOutlined, ThunderboltOutlined, SettingOutlined, SearchOutlined, SendOutlined, PlayCircleOutlined, PauseCircleOutlined, ReloadOutlined } from '@ant-design/icons'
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
  showImportModal: boolean
  showDetailModal: boolean
  showSendMessageModal: boolean
  selectedItem: WebSocketData | null
  currentPage: 'home' | 'settings'
  isMonitoringEnabled: boolean
  selectedFile: File | null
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
    showImportModal: false,
    showDetailModal: false,
    showSendMessageModal: false,
    selectedItem: null,
    currentPage: 'home',
    isMonitoringEnabled: true,
    selectedFile: null,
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
        monitoredDomains: response.domains || [],
        isMonitoringEnabled: response.isMonitoringEnabled !== undefined ? response.isMonitoringEnabled : true
      }))
    }
  }

  // 监听数据更新
  useEffect(() => {
    loadData()
    
    // 清除未读消息计数
    sendMessage({ type: 'CLEAR_UNREAD_COUNT' })

    const handleMessage = (message: any) => {
      if (message.type === 'DATA_UPDATED') {
        loadData()
      } else if (message.type === 'MONITORING_STATUS_CHANGED') {
        setState(prev => ({
          ...prev,
          isMonitoringEnabled: message.isEnabled
        }))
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

  // 切换监控状态
  const toggleMonitoring = async () => {
    const wasEnabled = state.isMonitoringEnabled
    const response = await sendMessage({
      type: 'SET_MONITORING_STATUS',
      isEnabled: !wasEnabled
    })
    if (response?.success) {
      if (wasEnabled) {
        message.success('监控已禁用')
      } else {
        // 启用监控时，提示刷新页面
        Modal.confirm({
          title: '监控已启用',
          content: '为了监控现有的WebSocket连接，建议刷新当前页面。是否立即刷新？',
          okText: '立即刷新',
          cancelText: '稍后手动刷新',
          onOk: async () => {
            const refreshResponse = await sendMessage({ type: 'REFRESH_CURRENT_TAB' })
            if (refreshResponse?.success) {
              message.success('页面已刷新，WebSocket连接将被重新监控')
            } else {
              message.warning('无法自动刷新页面，请手动刷新以监控现有连接')
            }
          },
          onCancel: () => {
            message.info('监控已启用，新建的WebSocket连接将被自动监控')
          }
        })
      }
    }
  }

  // 刷新数据
  const refreshData = async () => {
    try {
      // 首先刷新当前标签页的WebSocket状态
      const refreshResponse = await sendMessage({ type: 'REFRESH_CURRENT_TAB_DATA' })
      
      // 等待一下让injected script有时间处理
      await new Promise(resolve => setTimeout(resolve, 200))
      
      // 然后重新加载所有数据
      await loadData()
      
      if (refreshResponse?.success) {
        message.success('已刷新WebSocket连接状态，重新识别当前页面的连接')
      } else {
        message.warning('刷新完成，但可能无法访问当前标签页（可能是受限页面）')
      }
    } catch (error) {
      message.error('刷新失败')
    }
  }

  // 清空数据
  const clearData = async () => {
    Modal.confirm({
      title: '确认清空监控记录',
      content: '这将清空所有监控记录，但不会断开现有的WebSocket连接。确认继续？',
      okText: '确认清空',
      cancelText: '取消',
      onOk: async () => {
        const response = await sendMessage({ type: 'CLEAR_WEBSOCKET_DATA' })
        if (response?.success) {
          message.success('监控记录已清空，WebSocket连接保持不变')
          // 直接更新本地状态，避免重新加载可能的副作用
          setState(prev => ({
            ...prev,
            websocketData: []
          }))
        }
      }
    })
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

  // 选择文件
  const selectFile = (file: File) => {
    setState(prev => ({ ...prev, selectedFile: file }))
  }

  // 确认导入
  const confirmImport = async () => {
    if (!state.selectedFile) {
      message.error('请先选择要导入的文件')
      return
    }

    try {
      const text = await state.selectedFile.text()
      let importedData: WebSocketData[] = []
      
      if (state.selectedFile.name.endsWith('.json')) {
        const jsonData = JSON.parse(text)
        
        // 处理我们自己导出的JSON格式
        if (jsonData.websocketData && Array.isArray(jsonData.websocketData)) {
          importedData = jsonData.websocketData
        } 
        // 处理直接的WebSocketData数组
        else if (Array.isArray(jsonData)) {
          importedData = jsonData
        } else {
          throw new Error('不支持的JSON格式')
        }
      } else if (state.selectedFile.name.endsWith('.csv')) {
        // 解析CSV格式
        importedData = parseCSVData(text)
      } else {
        throw new Error('不支持的文件格式，请选择JSON或CSV文件')
      }
      
      if (importedData.length === 0) {
        throw new Error('文件中没有找到有效数据')
      }
      
      const response = await sendMessage({
        type: 'IMPORT_DATA',
        importData: importedData
      })
      
      if (response?.success) {
        message.success(`成功导入 ${importedData.length} 条记录`)
        setState(prev => ({ 
          ...prev, 
          showImportModal: false,
          selectedFile: null 
        }))
        loadData() // 重新加载数据
      }
    } catch (error) {
      message.error(`导入失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  // 解析CSV数据
  const parseCSVData = (csvText: string): WebSocketData[] => {
    const lines = csvText.split('\n').filter(line => line.trim())
    if (lines.length < 2) {
      throw new Error('CSV文件格式不正确')
    }
    
    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim())
    const data: WebSocketData[] = []
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.replace(/"/g, '').trim())
      if (values.length < headers.length) continue
      
      try {
        const record: WebSocketData = {
          id: generateId(),
          timestamp: new Date(values[0]).getTime(),
          domain: values[1] || '',
          tabUrl: values[2] || '',
          tabTitle: values[3] || '',
          eventType: values[4] as any,
          websocketUrl: values[5] || '',
          message: values[6] || ''
        }
        data.push(record)
      } catch (e) {
        // 跳过无效行
        continue
      }
    }
    
    return data
  }

  // 生成ID (简单版本，与backend保持一致)
  const generateId = (): string => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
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
      width: '650px', 
      minHeight: '600px', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      borderRadius: '16px',
      overflow: 'hidden',
      boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
      border: 'none',
      position: 'relative'
    }}>
      {/* 装饰性背景元素 */}
      <div style={{
        position: 'absolute',
        top: '-50px',
        right: '-50px',
        width: '150px',
        height: '150px',
        background: 'rgba(255, 255, 255, 0.1)',
        borderRadius: '50%',
        filter: 'blur(40px)'
      }}></div>
      <div style={{
        position: 'absolute',
        bottom: '-30px',
        left: '-30px',
        width: '100px',
        height: '100px',
        background: 'rgba(255, 255, 255, 0.08)',
        borderRadius: '50%',
        filter: 'blur(30px)'
      }}></div>

      {/* 头部 */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.15)',
        backdropFilter: 'blur(10px)',
        color: 'white',
        padding: '24px 20px',
        textAlign: 'center',
        position: 'relative',
        zIndex: 1
      }}>
        <Space align="center" size={12}>
          {state.isMonitoringEnabled ? (
            <ThunderboltOutlined style={{ fontSize: '24px', color: '#fff', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
          ) : (
            <PauseCircleOutlined style={{ fontSize: '24px', color: '#fff', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
          )}
          <Title level={4} style={{ 
            color: 'white', 
            margin: 0, 
            fontWeight: 600,
            textShadow: '0 2px 4px rgba(0,0,0,0.2)',
            fontSize: '18px'
          }}>
            WebSocket 监控台
          </Title>
          <Switch
            checked={state.isMonitoringEnabled}
            onChange={toggleMonitoring}
            checkedChildren="启用"
            unCheckedChildren="禁用"
            size="small"
            style={{
              background: state.isMonitoringEnabled ? '#52c41a' : 'rgba(255, 255, 255, 0.3)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          />
        </Space>
        <div style={{ 
          marginTop: '8px', 
          fontSize: '13px', 
          opacity: 0.9,
          fontWeight: 400,
          textShadow: '0 1px 2px rgba(0,0,0,0.1)'
        }}>
          {state.isMonitoringEnabled ? '实时监控 WebSocket 连接和消息' : '监控已暂停'}
        </div>
        {state.isMonitoringEnabled && (
          <div style={{ 
            marginTop: '6px', 
            fontSize: '11px', 
            opacity: 0.8,
            fontWeight: 300,
            textShadow: '0 1px 2px rgba(0,0,0,0.1)'
          }}>
            💡 刚启用？建议刷新页面以监控现有连接
          </div>
        )}
      </div>

      {/* 主要内容区域 - 白色卡片 */}
      <div style={{
        background: '#ffffff',
        margin: '0px',
        borderRadius: '0px',
        minHeight: '600px',
        position: 'relative',
        zIndex: 1
      }}>
        {/* 操作按钮和状态栏 */}
        <div style={{ 
          background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
          borderBottom: '1px solid #e9ecef'
        }}>
          {/* 第一行：操作按钮 */}
          <div style={{ 
            padding: '20px 20px 16px'
          }}>
            {state.currentPage === 'home' && (
              <div style={{ marginBottom: '16px' }}>
                <Space wrap size={[12, 12]}>
                  <Button 
                    type={state.isMonitoringEnabled ? "default" : "primary"}
                    icon={state.isMonitoringEnabled ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                    onClick={toggleMonitoring}
                    size="middle"
                    danger={state.isMonitoringEnabled}
                    style={{
                      borderRadius: '8px',
                      height: '36px',
                      fontWeight: 500,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      border: 'none'
                    }}
                  >
                    {state.isMonitoringEnabled ? '暂停监控' : '启动监控'}
                  </Button>
                  <Button 
                    type="default" 
                    icon={<ReloadOutlined />}
                    onClick={refreshData}
                    size="middle"
                    style={{
                      borderRadius: '8px',
                      height: '36px',
                      fontWeight: 500,
                      background: 'white',
                      border: '1px solid #d9d9d9',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  >
                    刷新数据
                  </Button>
                  <Button 
                    type="primary" 
                    icon={<SendOutlined />}
                    onClick={() => setState(prev => ({ ...prev, showSendMessageModal: true }))}
                    size="middle"
                    disabled={!state.isMonitoringEnabled}
                    style={{
                      borderRadius: '8px',
                      height: '36px',
                      fontWeight: 500,
                      background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
                      border: 'none',
                      boxShadow: '0 4px 12px rgba(24, 144, 255, 0.3)'
                    }}
                  >
                    发送消息
                  </Button>
                  <Button 
                    type="default" 
                    icon={<ExportOutlined />}
                    onClick={() => setState(prev => ({ ...prev, showExportModal: true }))}
                    size="middle"
                    style={{
                      borderRadius: '8px',
                      height: '36px',
                      fontWeight: 500,
                      background: 'white',
                      border: '1px solid #d9d9d9',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  >
                    导出数据
                  </Button>
                  <Button 
                    type="default" 
                    icon={<ImportOutlined />}
                    onClick={() => setState(prev => ({ ...prev, showImportModal: true }))}
                    size="middle"
                    style={{
                      borderRadius: '8px',
                      height: '36px',
                      fontWeight: 500,
                      background: 'white',
                      border: '1px solid #d9d9d9',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  >
                    导入数据
                  </Button>
                  <Button 
                    danger 
                    icon={<DeleteOutlined />}
                    onClick={clearData}
                    size="middle"
                    style={{
                      borderRadius: '8px',
                      height: '36px',
                      fontWeight: 500,
                      border: 'none',
                    }}
                  >
                    清空数据
                  </Button>
                </Space>
              </div>
            )}
            
            {/* 状态信息和设置按钮 */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ flex: 1, minWidth: '200px' }}>
                {state.currentPage === 'home' && state.monitoredDomains.length > 0 && (
                  <Space wrap size={[4, 4]}>
                    {state.monitoredDomains.slice(0, 3).map(domain => (
                      <Tag key={domain} style={{ 
                        margin: 0, 
                        fontSize: '10px',
                        background: 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)',
                        border: '1px solid #91d5ff',
                        color: '#0958d9',
                        borderRadius: '10px',
                        padding: '2px 8px',
                        fontWeight: 500
                      }}>
                        {domain}
                      </Tag>
                    ))}
                    {state.monitoredDomains.length > 3 && (
                      <Tag style={{ 
                        margin: 0, 
                        fontSize: '10px',
                        background: '#f5f5f5',
                        border: '1px solid #d9d9d9',
                        color: '#666',
                        borderRadius: '10px',
                        padding: '2px 8px',
                        fontWeight: 500
                      }}>
                        +{state.monitoredDomains.length - 3}
                      </Tag>
                    )}
                  </Space>
                )}
              </div>
              <Button 
                type={state.currentPage === 'settings' ? 'primary' : 'default'}
                icon={<SettingOutlined />}
                onClick={() => setState(prev => ({ 
                  ...prev, 
                  currentPage: prev.currentPage === 'home' ? 'settings' : 'home' 
                }))}
                size="middle"
                style={{
                  borderRadius: '8px',
                  height: '36px',
                  fontWeight: 500,
                  background: state.currentPage === 'settings' 
                    ? 'linear-gradient(135deg, #722ed1 0%, #531dab 100%)' 
                    : 'white',
                  border: state.currentPage === 'settings' ? 'none' : '1px solid #d9d9d9',
                  color: state.currentPage === 'settings' ? 'white' : '#666',
                  boxShadow: state.currentPage === 'settings' 
                    ? '0 4px 12px rgba(114, 46, 209, 0.3)' 
                    : '0 2px 8px rgba(0,0,0,0.1)'
                }}
              >
                {state.currentPage === 'settings' ? '返回' : '设置'}
              </Button>
            </div>
          </div>
          
          {/* 第二行：筛选控件 */}
          {state.currentPage === 'home' && (
            <div style={{ 
              padding: '0 20px 20px',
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
                size="middle"
                style={{ 
                  flex: 1, 
                  maxWidth: '200px',
                  borderRadius: '8px',
                  border: '1px solid #d9d9d9',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}
                allowClear
              />
              <Select
                placeholder="事件类型"
                value={state.filters.eventType}
                onChange={(value) => setState(prev => ({ 
                  ...prev, 
                  filters: { ...prev.filters, eventType: value } 
                }))}
                size="middle"
                style={{ 
                  width: '120px',
                  borderRadius: '8px'
                }}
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
                size="middle"
                style={{ 
                  width: '120px',
                  borderRadius: '8px'
                }}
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
          <div>
            {!state.isMonitoringEnabled && (
              <div style={{
                background: 'linear-gradient(135deg, #fff2f0 0%, #ffebe8 100%)',
                border: '1px solid #ffccc7',
                borderRadius: '12px',
                padding: '16px',
                margin: '20px',
                fontSize: '14px',
                color: '#a8071a',
                boxShadow: '0 4px 12px rgba(255, 204, 199, 0.3)'
              }}>
                <Space>
                  <PauseCircleOutlined />
                  <span>监控已暂停，不会记录新的 WebSocket 事件</span>
                </Space>
              </div>
            )}
            <DataList
              data={state.websocketData}
              onShowDetail={showDetail}
              formatTime={formatTime}
              filters={state.filters}
            />
          </div>
        ) : (
          <Settings
            monitoredDomains={state.monitoredDomains}
            onAddDomain={addMonitoredDomain}
            onRemoveDomain={removeMonitoredDomain}
          />
        )}
      </div>

              {/* 发送消息模态框 */}
        <Modal
          title={
            <div style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#262626',
              padding: '8px 0'
            }}>
              🚀 发送WebSocket消息
            </div>
          }
          open={state.showSendMessageModal}
          onCancel={() => setState(prev => ({ ...prev, showSendMessageModal: false }))}
          footer={[
            <Button 
              key="cancel" 
              onClick={() => setState(prev => ({ ...prev, showSendMessageModal: false }))}
              style={{
                borderRadius: '8px',
                height: '40px',
                fontWeight: 500,
                border: '1px solid #d9d9d9',
                background: 'white'
              }}
            >
              取消
            </Button>,
            <Button 
              key="send" 
              type="primary" 
              onClick={sendWebSocketMessage}
              style={{
                borderRadius: '8px',
                height: '40px',
                fontWeight: 500,
                background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
                border: 'none',
                boxShadow: '0 4px 12px rgba(24, 144, 255, 0.3)'
              }}
            >
              🚀 发送
            </Button>,
          ]}
          width={650}
          style={{
            borderRadius: '16px'
          }}
          bodyStyle={{
            padding: '24px'
          }}
        >
          <Space direction="vertical" style={{ width: '100%' }} size={20}>
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '12px', 
                fontWeight: 600,
                color: '#262626',
                fontSize: '14px'
              }}>
                📡 WebSocket URL:
              </label>
              <Select
                placeholder="选择活跃的WebSocket连接"
                value={state.sendMessage.websocketUrl}
                onChange={(value) => setState(prev => ({ 
                  ...prev, 
                  sendMessage: { ...prev.sendMessage, websocketUrl: value } 
                }))}
                style={{ width: '100%' }}
                size="large"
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
                style={{ 
                  marginTop: '12px',
                  borderRadius: '8px',
                  border: '1px solid #d9d9d9'
                }}
                size="large"
              />
            </div>
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '12px', 
                fontWeight: 600,
                color: '#262626',
                fontSize: '14px'
              }}>
                💬 消息内容:
              </label>
              <Input.TextArea
                placeholder="输入要发送的消息内容"
                value={state.sendMessage.message}
                onChange={(e) => setState(prev => ({ 
                  ...prev, 
                  sendMessage: { ...prev.sendMessage, message: e.target.value } 
                }))}
                rows={6}
                style={{ 
                  fontFamily: 'Monaco, Consolas, "Courier New", monospace',
                  borderRadius: '8px',
                  border: '1px solid #d9d9d9',
                  fontSize: '13px'
                }}
              />
              <div style={{ 
                marginTop: '12px', 
                fontSize: '12px', 
                color: '#8c8c8c',
                background: 'linear-gradient(135deg, #f6f8fa 0%, #e1e8ed 100%)',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid #e1e8ed'
              }}>
                <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: '#262626' }}>📋 支持的格式:</p>
                <p style={{ margin: '4px 0' }}>• JSON: {`{"type": "message", "data": "hello"}`}</p>
                <p style={{ margin: '4px 0' }}>• Socket.IO: {`["event_name", {"key": "value"}]`}</p>
                <p style={{ margin: '4px 0 0 0' }}>• 纯文本: hello world</p>
              </div>
            </div>
          </Space>
        </Modal>

        {/* 导入模态框 */}
        <Modal
          title={
            <div style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#262626',
              padding: '8px 0'
            }}>
              📥 导入数据
            </div>
          }
          open={state.showImportModal}
          onCancel={() => setState(prev => ({ ...prev, showImportModal: false }))}
          footer={[
            <Button 
              key="cancel" 
              onClick={() => setState(prev => ({ 
                ...prev, 
                showImportModal: false,
                selectedFile: null 
              }))}
              style={{
                borderRadius: '8px',
                height: '40px',
                fontWeight: 500,
                border: '1px solid #d9d9d9',
                background: 'white'
              }}
            >
              取消
            </Button>,
            <Button 
              key="import" 
              type="primary" 
              onClick={confirmImport}
              disabled={!state.selectedFile}
              style={{
                borderRadius: '8px',
                height: '40px',
                fontWeight: 500,
                background: state.selectedFile 
                  ? 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)' 
                  : '#f5f5f5',
                border: 'none',
                boxShadow: state.selectedFile 
                  ? '0 4px 12px rgba(82, 196, 26, 0.3)' 
                  : 'none',
                color: state.selectedFile ? 'white' : '#bfbfbf'
              }}
            >
              📥 确认导入
            </Button>,
          ]}
          width={600}
          style={{
            borderRadius: '16px'
          }}
          bodyStyle={{
            padding: '24px'
          }}
        >
          <Space direction="vertical" style={{ width: '100%' }} size={20}>
            <div style={{
              background: 'linear-gradient(135deg, #f6f8fa 0%, #e1e8ed 100%)',
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid #e1e8ed'
            }}>
              <p style={{ margin: '0 0 12px 0', fontWeight: 600, color: '#262626', fontSize: '14px' }}>📋 支持的文件格式：</p>
              <p style={{ margin: '8px 0', color: '#666', fontSize: '13px' }}>• <strong>JSON</strong>：由本扩展导出的JSON文件或标准WebSocket数据数组</p>
              <p style={{ margin: '8px 0 0 0', color: '#666', fontSize: '13px' }}>• <strong>CSV</strong>：由本扩展导出的CSV文件</p>
            </div>
            
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '12px', 
                fontWeight: 600,
                color: '#262626',
                fontSize: '14px'
              }}>
                📁 选择文件:
              </label>
                                            <input
                 type="file"
                 accept=".json,.csv"
                 onChange={(e) => {
                   const file = e.target.files?.[0]
                   if (file) {
                     selectFile(file)
                   }
                 }}
                 style={{
                   width: '100%',
                   padding: '12px',
                   border: state.selectedFile 
                     ? '2px solid #52c41a' 
                     : '2px dashed #d9d9d9',
                   borderRadius: '8px',
                   background: state.selectedFile ? '#f6ffed' : '#fafafa',
                   fontSize: '14px',
                   cursor: 'pointer'
                 }}
               />
               {state.selectedFile && (
                 <div style={{
                   marginTop: '12px',
                   padding: '12px',
                   background: 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
                   border: '1px solid #b7eb8f',
                   borderRadius: '8px',
                   fontSize: '14px'
                 }}>
                   <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: '#389e0d' }}>
                     ✅ 已选择文件:
                   </p>
                   <p style={{ margin: 0, color: '#52c41a', fontFamily: 'monospace' }}>
                     📄 {state.selectedFile.name} ({Math.round(state.selectedFile.size / 1024)} KB)
                   </p>
                 </div>
               )}
              <div style={{ 
                marginTop: '12px', 
                fontSize: '12px', 
                color: '#8c8c8c',
                background: 'linear-gradient(135deg, #fff7e6 0%, #ffecc6 100%)',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid #ffd591'
              }}>
                <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: '#d46b08' }}>⚠️ 导入说明:</p>
                <p style={{ margin: '4px 0', color: '#8c4a00' }}>• 导入的数据将添加到现有记录之前</p>
                <p style={{ margin: '4px 0', color: '#8c4a00' }}>• 系统会自动验证数据格式并过滤无效记录</p>
                <p style={{ margin: '4px 0 0 0', color: '#8c4a00' }}>• 为避免ID冲突，导入的记录将分配新的ID</p>
              </div>
            </div>
          </Space>
        </Modal>

        {/* 导出模态框 */}
        <Modal
          title={
            <div style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#262626',
              padding: '8px 0'
            }}>
              📤 导出数据
            </div>
          }
          open={state.showExportModal}
          onCancel={() => setState(prev => ({ ...prev, showExportModal: false }))}
          footer={[
            <Button 
              key="cancel" 
              onClick={() => setState(prev => ({ ...prev, showExportModal: false }))}
              style={{
                borderRadius: '8px',
                height: '40px',
                fontWeight: 500,
                border: '1px solid #d9d9d9',
                background: 'white'
              }}
            >
              取消
            </Button>,
            <Button 
              key="json" 
              type="primary" 
              onClick={() => exportData('json')}
              style={{
                borderRadius: '8px',
                height: '40px',
                fontWeight: 500,
                background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
                border: 'none',
                boxShadow: '0 4px 12px rgba(82, 196, 26, 0.3)',
                marginRight: '8px'
              }}
            >
              📋 导出为 JSON
            </Button>,
            <Button 
              key="csv" 
              onClick={() => exportData('csv')}
              style={{
                borderRadius: '8px',
                height: '40px',
                fontWeight: 500,
                background: 'linear-gradient(135deg, #fa8c16 0%, #d46b08 100%)',
                border: 'none',
                color: 'white',
                boxShadow: '0 4px 12px rgba(250, 140, 22, 0.3)'
              }}
            >
              📊 导出为 CSV
            </Button>,
          ]}
          width={650}
          style={{
            borderRadius: '16px'
          }}
          bodyStyle={{
            padding: '24px'
          }}
        >
          <div style={{
            background: 'linear-gradient(135deg, #f6f8fa 0%, #e1e8ed 100%)',
            padding: '20px',
            borderRadius: '12px',
            border: '1px solid #e1e8ed'
          }}>
            <p style={{ margin: '0 0 12px 0', fontWeight: 600, color: '#262626', fontSize: '14px' }}>📋 选择导出格式：</p>
            <p style={{ margin: '8px 0', color: '#666', fontSize: '13px' }}>• <strong>JSON</strong>：包含完整数据结构，适合程序处理</p>
            <p style={{ margin: '8px 0 0 0', color: '#666', fontSize: '13px' }}>• <strong>CSV</strong>：表格格式，便于Excel查看和分析</p>
          </div>
        </Modal>

      {/* 详情模态框 */}
      <Modal
        title={
          <div style={{
            fontSize: '18px',
            fontWeight: 600,
            color: '#262626',
            padding: '8px 0'
          }}>
            🔍 消息详情
          </div>
        }
        width={550}
        open={state.showDetailModal}
        onCancel={() => setState(prev => ({ ...prev, showDetailModal: false }))}
        footer={[
          <Button 
            key="close" 
            onClick={() => setState(prev => ({ ...prev, showDetailModal: false }))}
            style={{
              borderRadius: '8px',
              height: '40px',
              fontWeight: 500,
              background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
              border: '1px solid #d9d9d9',
              color: '#495057'
            }}
          >
            关闭
          </Button>
        ]}
        style={{
          borderRadius: '16px'
        }}
        bodyStyle={{
          padding: '24px'
        }}
      >
        {state.selectedItem && (
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              padding: '20px',
              background: 'linear-gradient(135deg, #f6f8fa 0%, #e1e8ed 100%)',
              borderRadius: '12px',
              border: '1px solid #e1e8ed'
            }}>
              <div><strong style={{ color: '#262626' }}>⏰ 时间:</strong> <span style={{ color: '#666' }}>{formatTimestamp(state.selectedItem.timestamp)}</span></div>
              <div><strong style={{ color: '#262626' }}>🌐 域名:</strong> <span style={{ color: '#666' }}>{state.selectedItem.domain}</span></div>
              <div><strong style={{ color: '#262626' }}>🎯 事件:</strong> <span style={{ color: '#666' }}>{getEventTypeText(state.selectedItem.eventType)}</span></div>
              <div style={{ gridColumn: '1 / -1' }}><strong style={{ color: '#262626' }}>🔗 URL:</strong> <span style={{ color: '#666', wordBreak: 'break-all' }}>{state.selectedItem.websocketUrl}</span></div>
            </div>
            {state.selectedItem.message && (() => {
              const formatted = formatDetailMessage(state.selectedItem.message)
              return (
                <div>
                  <div style={{ marginBottom: '12px' }}>
                    <strong style={{ color: '#262626' }}>💬 消息:</strong>
                    <span style={{ 
                      marginLeft: '12px', 
                      fontSize: '12px', 
                      padding: '4px 12px', 
                      borderRadius: '16px',
                      background: formatted.type === 'socket.io' ? 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)' : 
                                 formatted.type === 'json' ? 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)' : 
                                 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
                      color: formatted.type === 'socket.io' ? '#0958d9' : 
                             formatted.type === 'json' ? '#389e0d' : '#666',
                      border: `1px solid ${formatted.type === 'socket.io' ? '#91d5ff' : 
                                          formatted.type === 'json' ? '#b7eb8f' : '#d9d9d9'}`,
                      fontWeight: 600
                    }}>
                      {formatted.type === 'socket.io' ? '⚡ Socket.IO' : 
                       formatted.type === 'json' ? '📋 JSON' : '📝 文本'}
                    </span>
                  </div>
                  <pre style={{ 
                    background: formatted.isJson 
                      ? 'linear-gradient(135deg, #f9f9f9 0%, #f0f0f0 100%)' 
                      : 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
                    padding: '20px', 
                    borderRadius: '12px',
                    fontSize: formatted.isJson ? '13px' : '12px',
                    maxHeight: '400px',
                    overflow: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                    lineHeight: formatted.isJson ? '1.6' : '1.4',
                    border: `1px solid ${formatted.isJson ? '#e1e8ed' : '#d9d9d9'}`,
                    fontFamily: formatted.isJson ? 'Monaco, Consolas, "Courier New", monospace' : 'inherit',
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.06)'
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