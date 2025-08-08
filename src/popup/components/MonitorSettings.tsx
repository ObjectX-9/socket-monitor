import React, { useState } from 'react'
import { Input, Button, Tag, Space, Typography } from 'antd'
import { PlusOutlined, CloseOutlined } from '@ant-design/icons'

const { Text } = Typography

interface MonitorSettingsProps {
  monitoredDomains: string[]
  onAddDomain: (domain: string) => void
  onRemoveDomain: (domain: string) => void
}

const MonitorSettings: React.FC<MonitorSettingsProps> = ({
  monitoredDomains,
  onAddDomain,
  onRemoveDomain
}) => {
  const [domainInput, setDomainInput] = useState('')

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
  return (
    <div style={{
      background: '#fdfdfd',
      borderRadius: '6px',
      padding: '20px',
      border: '1px solid #e9ecef',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)'
    }}>
      <Space direction="vertical" style={{ width: '100%' }} size={16}>
        <div>
          <Text style={{ 
            fontSize: '14px', 
            fontWeight: 600, 
            color: '#262626',
            marginBottom: '8px',
            display: 'block'
          }}>
            添加监控域名
          </Text>
          <Space.Compact style={{ width: '100%' }}>
            <Input
              placeholder="输入域名 (如: example.com)"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              onKeyPress={handleKeyPress}
              style={{
                borderRadius: '6px 0 0 6px'
              }}
            />
            <Button 
              type="primary" 
              icon={<PlusOutlined />} 
              onClick={handleAddDomain}
              style={{
                borderRadius: '0 6px 6px 0'
              }}
            >
              添加
            </Button>
          </Space.Compact>
        </div>
        
        <div>
          <Text style={{ 
            fontSize: '14px', 
            fontWeight: 600, 
            color: '#262626',
            marginBottom: '12px',
            display: 'block'
          }}>
            已监控域名
          </Text>
          <div style={{ 
            minHeight: '60px',
            padding: '12px',
            background: 'rgba(0, 0, 0, 0.02)',
            borderRadius: '8px',
            border: '1px dashed rgba(0, 0, 0, 0.1)'
          }}>
            {monitoredDomains.length === 0 ? (
              <Text type="secondary" style={{ 
                fontSize: '12px',
                fontStyle: 'italic'
              }}>
                暂无监控域名 (空白表示监控所有网站)
              </Text>
            ) : (
              <Space size={[8, 8]} wrap>
                {monitoredDomains.map(domain => (
                  <Tag
                    key={domain}
                    closable
                    closeIcon={<CloseOutlined />}
                    onClose={() => onRemoveDomain(domain)}
                    style={{ 
                      margin: 0,
                      borderRadius: '4px'
                    }}
                  >
                    {domain}
                  </Tag>
                ))}
              </Space>
            )}
          </div>
        </div>
      </Space>
    </div>
  )
}

export default MonitorSettings 