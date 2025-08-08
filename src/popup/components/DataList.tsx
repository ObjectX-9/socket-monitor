import React, { useState } from 'react'
import { List, Typography, Space, Button, Pagination, Empty } from 'antd'
import { EyeOutlined, ArrowUpOutlined, ArrowDownOutlined, LinkOutlined } from '@ant-design/icons'
import { WebSocketData } from '@/types'
import { extractEventName, generateEventTags } from '@/utils/format'

const { Text } = Typography

interface DataListProps {
  data: WebSocketData[]
  onShowDetail: (item: WebSocketData) => void
  formatTime: (timestamp: number) => string
  filters: {
    eventType?: string
    domain?: string
    searchText?: string
  }
}

const DataList: React.FC<DataListProps> = ({ data, onShowDetail, formatTime, filters }) => {
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // 获取筛选后的数据
  const getFilteredData = () => {
    return data.filter(item => {
      if (filters.eventType && item.eventType !== filters.eventType) {
        return false
      }
      if (filters.domain && item.domain !== filters.domain) {
        return false
      }
      if (filters.searchText && 
          !item.message?.toLowerCase().includes(filters.searchText.toLowerCase())) {
        return false
      }
      return true
    }).sort((a, b) => b.timestamp - a.timestamp)
  }

  const filteredData = getFilteredData()
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  const currentData = filteredData.slice(startIndex, endIndex)

  return (
    <div style={{ padding: '0 20px 20px' }}>
      {/* 数据列表 */}
      {currentData.length === 0 ? (
        <Empty description="暂无数据" />
      ) : (
        <>
          <List
            itemLayout="horizontal"
            dataSource={currentData}
            renderItem={(item) => {
              const eventName = extractEventName(item.message)
              const tags = generateEventTags(eventName, item.eventType, item.websocketUrl, item.domain)

              // 标签颜色配置 - 彩色版本
              const getTagColor = (tagType: 'domain' | 'function' | 'operation') => {
                switch (tagType) {
                  case 'domain':
                    return { background: '#e3f2fd', color: '#1976d2', border: '#bbdefb' }
                  case 'function':
                    return { background: '#e8f5e8', color: '#388e3c', border: '#c8e6c9' }
                  case 'operation':
                    return { background: '#fff3e0', color: '#f57c00', border: '#ffcc02' }
                  default:
                    return { background: '#f5f5f5', color: '#666', border: '#d9d9d9' }
                }
              }

              return (
                <List.Item
                  style={{
                    background: '#fdfdfd',
                    marginBottom: '12px',
                    padding: '20px',
                    borderRadius: '8px',
                    border: '1px solid #e9ecef',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.08)'
                    e.currentTarget.style.transform = 'translateY(-1px)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.04)'
                    e.currentTarget.style.transform = 'translateY(0)'
                  }}
                  onClick={
                    () => onShowDetail(item)
                  }
                  actions={[
                    <Button 
                      type="default" 
                      size="middle" 
                      icon={<EyeOutlined />} 
                      onClick={(e) => {
                        e.stopPropagation()
                        onShowDetail(item)
                      }}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px',
                        height: '36px',
                        minWidth: '80px',
                        backgroundColor: '#f8f9fa',
                        borderColor: '#dee2e6',
                        color: '#495057'
                      }}
                    >
                      查看
                    </Button>
                  ]}
                >
                  <List.Item.Meta
                                        title={
                      <div style={{ 
                        marginBottom: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <Text style={{ 
                            fontSize: '15px', 
                            fontWeight: 500,
                            color: '#333',
                            minWidth: '80px'
                          }}>
                            {formatTime(item.timestamp)}
                          </Text>
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '32px',
                            height: '32px',
                            borderRadius: '6px',
                            backgroundColor: item.eventType === 'message_sent' ? '#f6ffed' : 
                                           item.eventType === 'message_received' ? '#e6f7ff' : 
                                           item.eventType === 'connection' || item.eventType === 'open' ? '#fff7e6' :
                                           item.eventType === 'close' ? '#fff1f0' :
                                           item.eventType === 'error' ? '#fff2e8' : '#f5f5f5'
                          }}>
                            {item.eventType === 'message_sent' ? (
                              <ArrowUpOutlined style={{ color: '#52c41a', fontSize: '16px' }} />
                            ) : item.eventType === 'message_received' ? (
                              <ArrowDownOutlined style={{ color: '#1890ff', fontSize: '16px' }} />
                            ) : item.eventType === 'connection' || item.eventType === 'open' ? (
                              <LinkOutlined style={{ color: '#fa8c16', fontSize: '16px' }} />
                            ) : item.eventType === 'close' ? (
                              <span style={{ color: '#f5222d', fontSize: '16px' }}>✕</span>
                            ) : item.eventType === 'error' ? (
                              <span style={{ color: '#ff4d4f', fontSize: '16px' }}>⚠</span>
                            ) : (
                              <Text style={{ fontSize: '12px', color: '#666' }}>
                                {item.eventType}
                              </Text>
                            )}
                          </div>
                        </div>
                      </div>
                    }
                    description={
                      <div style={{ marginTop: '8px' }}>
                        <Space wrap size={[8, 8]}>
                          {tags.map((tag, index) => {
                            const colorConfig = getTagColor(tag.type)
                            return (
                              <span
                                key={index}
                                style={{
                                  display: 'inline-block',
                                  padding: '6px 12px',
                                  borderRadius: '16px',
                                  fontSize: '13px',
                                  fontWeight: 500,
                                  background: colorConfig.background,
                                  color: colorConfig.color,
                                  border: `1px solid ${colorConfig.border}`,
                                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.08)',
                                  transition: 'all 0.2s ease'
                                }}
                              >
                                {tag.text}
                              </span>
                            )
                          })}
                        </Space>
                      </div>
                    }
                  />
                </List.Item>
              )
            }}
          />

          {/* 分页 */}
          {filteredData.length > pageSize && (
            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <Pagination
                current={currentPage}
                pageSize={pageSize}
                total={filteredData.length}
                                 onChange={(page, size) => {
                   setCurrentPage(page)
                   setPageSize(size || 10)
                 }}
                showSizeChanger
                showQuickJumper
                showTotal={(total, range) => 
                  `第 ${range[0]}-${range[1]} 条，共 ${total} 条`
                }
                pageSizeOptions={['10', '20', '50', '100']}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default DataList 