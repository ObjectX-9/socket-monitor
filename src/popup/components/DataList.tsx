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
  const [pageSize, setPageSize] = useState(100)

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
    <div style={{ padding: '20px' }}>
      {/* 数据列表 */}
      {currentData.length === 0 ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 20px',
          color: '#8c8c8c'
        }}>
          <div style={{
            fontSize: '48px',
            marginBottom: '16px',
            opacity: 0.3
          }}>📡</div>
          <Empty 
            description={
              <span style={{ fontSize: '14px', color: '#8c8c8c' }}>
                暂无WebSocket数据
              </span>
            } 
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </div>
      ) : (
        <>
          <List
            itemLayout="horizontal"
            dataSource={currentData}
            renderItem={(item) => {
              const eventName = extractEventName(item.message)
              const tags = generateEventTags(eventName, item.eventType, item.websocketUrl, item.domain)

              // 标签颜色配置 - 更现代化的颜色
              const getTagColor = (tagType: 'domain' | 'function' | 'operation') => {
                switch (tagType) {
                  case 'domain':
                    return { background: 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)', color: '#0958d9', border: '#91d5ff' }
                  case 'function':
                    return { background: 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)', color: '#389e0d', border: '#b7eb8f' }
                  case 'operation':
                    return { background: 'linear-gradient(135deg, #fff7e6 0%, #ffe7ba 100%)', color: '#d46b08', border: '#ffd666' }
                  default:
                    return { background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', color: '#666', border: '#d9d9d9' }
                }
              }

              return (
                <List.Item
                  style={{
                    background: 'linear-gradient(135deg, #ffffff 0%, #fafafa 100%)',
                    marginBottom: '16px',
                    padding: '24px',
                    borderRadius: '16px',
                    border: '1px solid rgba(0, 0, 0, 0.06)',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 8px 30px rgba(0, 0, 0, 0.12)'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.borderColor = 'rgba(24, 144, 255, 0.2)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.08)'
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.borderColor = 'rgba(0, 0, 0, 0.06)'
                  }}
                  onClick={() => onShowDetail(item)}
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
                        borderRadius: '10px',
                        fontSize: '14px',
                        height: '40px',
                        minWidth: '90px',
                        background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
                        border: '1px solid rgba(0, 0, 0, 0.08)',
                        color: '#495057',
                        fontWeight: 500,
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      查看
                    </Button>
                  ]}
                >
                  {/* 装饰性渐变条 */}
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '3px',
                    background: item.eventType === 'message_sent' ? 'linear-gradient(90deg, #52c41a, #73d13d)' : 
                               item.eventType === 'message_received' ? 'linear-gradient(90deg, #1890ff, #40a9ff)' : 
                               item.eventType === 'connection' || item.eventType === 'open' ? 'linear-gradient(90deg, #fa8c16, #ffa940)' :
                               item.eventType === 'close' ? 'linear-gradient(90deg, #f5222d, #ff4d4f)' :
                               item.eventType === 'error' ? 'linear-gradient(90deg, #ff4d4f, #ff7875)' : 
                               'linear-gradient(90deg, #d9d9d9, #f0f0f0)'
                  }} />
                  
                  <List.Item.Meta
                    title={
                      <div style={{ 
                        marginBottom: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          <Text style={{ 
                            fontSize: '16px', 
                            fontWeight: 600,
                            color: '#262626',
                            minWidth: '80px',
                            fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'
                          }}>
                            {formatTime(item.timestamp)}
                          </Text>
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '40px',
                            height: '40px',
                            borderRadius: '12px',
                            background: item.eventType === 'message_sent' ? 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)' : 
                                       item.eventType === 'message_received' ? 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)' : 
                                       item.eventType === 'connection' || item.eventType === 'open' ? 'linear-gradient(135deg, #fff7e6 0%, #ffe7ba 100%)' :
                                       item.eventType === 'close' ? 'linear-gradient(135deg, #fff1f0 0%, #ffccc7 100%)' :
                                       item.eventType === 'error' ? 'linear-gradient(135deg, #fff2e8 0%, #ffd8bf 100%)' : 
                                       'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
                            border: '2px solid rgba(255, 255, 255, 0.8)',
                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                          }}>
                            {item.eventType === 'message_sent' ? (
                              <ArrowUpOutlined style={{ color: '#389e0d', fontSize: '18px' }} />
                            ) : item.eventType === 'message_received' ? (
                              <ArrowDownOutlined style={{ color: '#0958d9', fontSize: '18px' }} />
                            ) : item.eventType === 'connection' || item.eventType === 'open' ? (
                              <LinkOutlined style={{ color: '#d46b08', fontSize: '18px' }} />
                            ) : item.eventType === 'close' ? (
                              <span style={{ color: '#cf1322', fontSize: '18px', fontWeight: 'bold' }}>✕</span>
                            ) : item.eventType === 'error' ? (
                              <span style={{ color: '#d4380d', fontSize: '18px', fontWeight: 'bold' }}>⚠</span>
                            ) : (
                              <Text style={{ fontSize: '12px', color: '#666', fontWeight: 600 }}>
                                {item.eventType}
                              </Text>
                            )}
                          </div>
                        </div>
                      </div>
                    }
                    description={
                      <div style={{ marginTop: '12px' }}>
                        <Space wrap size={[8, 8]}>
                          {tags.map((tag, index) => {
                            const colorConfig = getTagColor(tag.type)
                            return (
                              <span
                                key={index}
                                style={{
                                  display: 'inline-block',
                                  padding: '4px 10px',
                                  borderRadius: '12px',
                                  fontSize: '11px',
                                  fontWeight: 500,
                                  background: colorConfig.background,
                                  color: colorConfig.color,
                                  border: `1px solid ${colorConfig.border}`,
                                  boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
                                  transition: 'all 0.2s ease',
                                  cursor: 'pointer'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform = 'translateY(-1px)'
                                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.12)'
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = 'translateY(0)'
                                  e.currentTarget.style.boxShadow = '0 1px 4px rgba(0, 0, 0, 0.08)'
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
            <div style={{ 
              textAlign: 'center', 
              marginTop: '32px',
              padding: '20px',
              background: 'linear-gradient(135deg, #fafafa 0%, #f0f0f0 100%)',
              borderRadius: '16px',
              border: '1px solid rgba(0, 0, 0, 0.06)'
            }}>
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
                style={{
                  fontSize: '14px'
                }}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default DataList 