import React, { useState } from 'react'
import { Input, Button, Tag, Space, Typography, Card } from 'antd'
import { PlusOutlined, CloseOutlined, SettingOutlined } from '@ant-design/icons'

const { Text } = Typography

interface SettingsProps {
  monitoredDomains: string[]
  onAddDomain: (domain: string) => void
  onRemoveDomain: (domain: string) => void
}

const Settings: React.FC<SettingsProps> = ({
  monitoredDomains,
  onAddDomain,
  onRemoveDomain
}) => {
  const [domainInput, setDomainInput] = useState('')

  // 预设域名列表
  const presetDomains = [
    'wegic.ai',
    'localhost',
    'aibuild-aws.geesdev.com',
  ]

  const handleAddDomain = () => {
    if (domainInput.trim()) {
      onAddDomain(domainInput.trim())
      setDomainInput('')
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddDomain()
    }
  }

  const addPresetDomain = (domain: string) => {
    if (!monitoredDomains.includes(domain)) {
      onAddDomain(domain)
    }
  }

  // 获取当前标签页的域名
  const getCurrentDomain = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (tab.url) {
        const url = new URL(tab.url)
        const domain = url.hostname
        if (domain && !monitoredDomains.includes(domain)) {
          onAddDomain(domain)
        }
      }
    } catch (error) {
      console.error('获取当前域名失败:', error)
    }
  }



  return (
    <div style={{ padding: '20px' }}>
      {/* 域名管理 */}
      <Card 
        title={
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '16px',
            fontWeight: 600,
            color: '#262626'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #722ed1 0%, #531dab 100%)',
              color: 'white'
            }}>
              <SettingOutlined style={{ fontSize: '16px' }} />
            </div>
            <span>⚙️ 域名监控设置</span>
          </div>
        }
        style={{ 
          marginBottom: '20px',
          borderRadius: '16px',
          border: '1px solid rgba(0, 0, 0, 0.06)',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
        }}
        bodyStyle={{
          padding: '24px'
        }}
      >
        <Space direction="vertical" style={{ width: '100%' }} size={24}>
          <div>
            <Text strong style={{ 
              display: 'block', 
              marginBottom: '16px',
              fontSize: '14px',
              color: '#262626'
            }}>
              ➕ 添加监控域名
            </Text>
            <Space.Compact style={{ width: '100%', marginBottom: '16px' }}>
              <Input
                placeholder="输入域名 (如: example.com)"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                onKeyPress={handleKeyPress}
                size="large"
                style={{ 
                  borderRadius: '8px 0 0 8px',
                  border: '1px solid #d9d9d9',
                  fontSize: '14px'
                }}
              />
              <Button 
                type="primary" 
                icon={<PlusOutlined />} 
                onClick={handleAddDomain}
                size="large"
                style={{ 
                  borderRadius: '0 8px 8px 0',
                  background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
                  border: 'none',
                  fontWeight: 500,
                  boxShadow: '0 4px 12px rgba(82, 196, 26, 0.3)'
                }}
              >
                添加
              </Button>
            </Space.Compact>
            
            <Button 
              type="default" 
              size="middle"
              onClick={getCurrentDomain}
              style={{ 
                marginBottom: '20px',
                borderRadius: '8px',
                height: '36px',
                fontWeight: 500,
                background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
                border: '1px solid #d9d9d9',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
              }}
            >
              🌐 添加当前标签页域名
            </Button>
          </div>

          <div>
            <Text strong style={{ 
              display: 'block', 
              marginBottom: '16px',
              fontSize: '14px',
              color: '#262626'
            }}>
              🎯 预设域名
            </Text>
            <Space wrap size={[8, 8]}>
              {presetDomains.map(domain => (
                <Tag
                  key={domain}
                  style={{ 
                    cursor: 'pointer',
                    borderRadius: '12px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 500,
                    opacity: monitoredDomains.includes(domain) ? 0.6 : 1,
                    background: monitoredDomains.includes(domain) 
                      ? 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)' 
                      : 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)',
                    border: `1px solid ${monitoredDomains.includes(domain) ? '#d9d9d9' : '#91d5ff'}`,
                    color: monitoredDomains.includes(domain) ? '#666' : '#0958d9',
                    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
                    transition: 'all 0.2s ease'
                  }}
                  onClick={() => addPresetDomain(domain)}
                  onMouseEnter={(e) => {
                    if (!monitoredDomains.includes(domain)) {
                      e.currentTarget.style.transform = 'translateY(-1px)'
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.12)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 1px 4px rgba(0, 0, 0, 0.08)'
                  }}
                >
                  {domain}
                  {!monitoredDomains.includes(domain) && (
                    <PlusOutlined style={{ marginLeft: '4px', fontSize: '10px' }} />
                  )}
                </Tag>
              ))}
            </Space>
          </div>

          <div>
            <Text strong style={{ 
              display: 'block', 
              marginBottom: '16px',
              fontSize: '14px',
              color: '#262626'
            }}>
              📋 当前监控域名 ({monitoredDomains.length})
            </Text>
            {monitoredDomains.length === 0 ? (
              <div style={{
                background: 'linear-gradient(135deg, #f6f8fa 0%, #e1e8ed 100%)',
                padding: '20px',
                borderRadius: '12px',
                border: '1px solid #e1e8ed',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '24px', marginBottom: '8px', opacity: 0.5 }}>🌐</div>
                <Text type="secondary" style={{ fontSize: '13px' }}>
                  暂无监控域名，所有域名都会被监控
                </Text>
              </div>
            ) : (
              <Space wrap size={[8, 8]}>
                {monitoredDomains.map(domain => (
                  <Tag
                    key={domain}
                    closable
                    onClose={() => onRemoveDomain(domain)}
                    closeIcon={<CloseOutlined />}
                    style={{ 
                      margin: 0, 
                      borderRadius: '12px',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: 500,
                      background: 'linear-gradient(135deg, #fff7e6 0%, #ffe7ba 100%)',
                      border: '1px solid #ffd666',
                      color: '#d46b08',
                      boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
                      transition: 'all 0.2s ease'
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
                    {domain}
                  </Tag>
                ))}
              </Space>
            )}
          </div>
        </Space>
      </Card>
    </div>
  )
}

export default Settings 