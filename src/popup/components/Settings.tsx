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
          <Space>
            <SettingOutlined style={{ color: '#6c757d' }} />
            <span>域名监控设置</span>
          </Space>
        }
        style={{ marginBottom: '20px' }}
      >
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          <div>
            <Text strong style={{ display: 'block', marginBottom: '8px' }}>
              添加监控域名
            </Text>
            <Space.Compact style={{ width: '100%', marginBottom: '12px' }}>
              <Input
                placeholder="输入域名 (如: example.com)"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                onKeyPress={handleKeyPress}
                style={{ borderRadius: '6px 0 0 6px' }}
              />
              <Button 
                type="primary" 
                icon={<PlusOutlined />} 
                onClick={handleAddDomain}
                style={{ borderRadius: '0 6px 6px 0' }}
              >
                添加
              </Button>
            </Space.Compact>
            
            <Button 
              type="default" 
              size="small"
              onClick={getCurrentDomain}
              style={{ marginBottom: '16px' }}
            >
              添加当前标签页域名
            </Button>
          </div>

          <div>
            <Text strong style={{ display: 'block', marginBottom: '8px' }}>
              预设域名
            </Text>
            <Space wrap size={[8, 8]}>
              {presetDomains.map(domain => (
                <Tag
                  key={domain}
                  style={{ 
                    cursor: 'pointer',
                    borderRadius: '4px',
                    opacity: monitoredDomains.includes(domain) ? 0.5 : 1
                  }}
                  onClick={() => addPresetDomain(domain)}
                  color={monitoredDomains.includes(domain) ? 'default' : 'blue'}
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
            <Text strong style={{ display: 'block', marginBottom: '8px' }}>
              当前监控域名 ({monitoredDomains.length})
            </Text>
            {monitoredDomains.length === 0 ? (
              <Text type="secondary">暂无监控域名，所有域名都会被监控</Text>
            ) : (
              <Space wrap size={[8, 8]}>
                {monitoredDomains.map(domain => (
                  <Tag
                    key={domain}
                    closable
                    onClose={() => onRemoveDomain(domain)}
                    closeIcon={<CloseOutlined />}
                    style={{ margin: 0, borderRadius: '4px' }}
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