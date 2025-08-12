# 🚀 WebSocket 监控台使用教程

一款现代化的Chrome浏览器扩展，用于实时监控和管理网页中的WebSocket连接和消息。

![WebSocket Monitor](https://img.shields.io/badge/WebSocket-Monitor-blue?style=for-the-badge)
![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-green?style=for-the-badge)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)

## 📋 目录

- [功能特性](#-功能特性)
- [安装方法](#-安装方法)
- [基础使用](#-基础使用)
- [功能详解](#-功能详解)
- [高级用法](#-高级用法)
- [常见问题](#-常见问题)
- [技术支持](#-技术支持)

## ✨ 功能特性

### 🎯 核心功能
- **实时监控** - 自动捕获网页中的WebSocket连接和消息
- **消息过滤** - 支持按事件类型、域名、内容搜索过滤
- **消息发送** - 向活跃的WebSocket连接发送自定义消息
- **数据导出** - 支持JSON和CSV格式数据导出
- **域名管理** - 灵活的域名监控配置

### 🎨 界面特色
- **现代化UI** - 采用渐变背景和圆角卡片设计
- **响应式布局** - 适配不同屏幕尺寸
- **直观操作** - 简洁明了的操作界面
- **实时状态** - 清晰的连接状态指示

## 🔧 安装方法

### 方法一：开发者模式安装（推荐）

1. **下载源码**
   ```bash
   git clone https://github.com/your-repo/wegic-socket.git
   cd wegic-socket
   ```

2. **安装依赖**
   ```bash
   pnpm install
   # 或使用 npm install
   ```

3. **构建扩展**
   ```bash
   pnpm build
   # 或使用 npm run build
   ```

4. **加载到Chrome**
   - 打开Chrome浏览器
   - 访问 `chrome://extensions/`
   - 开启"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择项目的 `dist` 目录

### 方法二：打包安装

1. 下载最新版本的 `.crx` 文件
2. 拖拽到Chrome扩展管理页面
3. 确认安装

## 📖 基础使用

### 1. 启动监控

![启动监控](docs/images/start-monitoring.png)

1. **打开扩展** - 点击浏览器工具栏中的扩展图标
2. **启用监控** - 确保右上角的开关处于"启用"状态
3. **访问网页** - 打开包含WebSocket连接的网页
4. **查看数据** - 扩展会自动捕获并显示WebSocket活动

### 2. 查看连接信息

每个WebSocket事件都会显示以下信息：

- **⏰ 时间戳** - 事件发生的精确时间
- **🌐 域名** - WebSocket服务器的域名
- **🎯 事件类型** - 连接、消息发送/接收、关闭、错误等
- **🔗 URL** - 完整的WebSocket连接地址
- **💬 消息内容** - 发送或接收的消息数据

### 3. 事件类型说明

| 图标 | 类型 | 说明 |
|------|------|------|
| 🔗 | 连接 | WebSocket连接建立 |
| ↗️ | 发送 | 向服务器发送消息 |
| ↙️ | 接收 | 从服务器接收消息 |
| ❌ | 关闭 | WebSocket连接关闭 |
| ⚠️ | 错误 | 连接或通信错误 |

## 🔍 功能详解

### 消息过滤

![消息过滤](docs/images/message-filter.png)

#### 📝 文本搜索
- 在搜索框中输入关键词
- 支持搜索消息内容
- 实时过滤，无需按回车

#### 🎯 事件类型过滤
选择特定的事件类型：
- **连接** - 只显示连接建立事件
- **发送** - 只显示发送的消息
- **接收** - 只显示接收的消息
- **关闭** - 只显示连接关闭事件
- **错误** - 只显示错误事件

#### 🌐 域名过滤
- 选择特定域名进行过滤
- 下拉列表显示所有活跃域名
- 支持多域名场景

### 发送消息

![发送消息](docs/images/send-message.png)

#### 🚀 发送步骤

1. **点击发送按钮** - 点击主界面的"发送消息"按钮
2. **选择连接** - 从下拉列表选择活跃的WebSocket连接
3. **输入消息** - 在文本框中输入要发送的消息
4. **确认发送** - 点击"发送"按钮

#### 📋 支持的消息格式

**JSON格式**
```json
{
  "type": "message",
  "data": "Hello World",
  "timestamp": 1234567890
}
```

**Socket.IO格式**
```json
["event_name", {"key": "value", "data": "content"}]
```

**纯文本格式**
```
Hello World
```

#### ⚡ 实用技巧

- **快速选择** - 系统会自动列出所有活跃的WebSocket连接
- **手动输入** - 也可以手动输入WebSocket URL
- **格式检查** - 发送前会自动检查消息格式
- **即时反馈** - 发送结果会立即显示

### 数据导出

![数据导出](docs/images/data-export.png)

#### 📤 导出格式

**JSON格式**
- 包含完整的数据结构
- 适合程序处理和分析
- 保留所有字段信息

**CSV格式**
- 表格形式，便于Excel查看
- 适合数据分析和报告
- 支持中文字符

#### 📊 导出内容

导出的数据包含：
- 时间戳
- 域名
- 事件类型
- WebSocket URL
- 消息内容
- 连接状态

### 域名管理

![域名管理](docs/images/domain-management.png)

#### ⚙️ 设置页面

点击"设置"按钮进入域名管理页面：

1. **添加域名** - 手动输入或选择预设域名
2. **当前页面** - 一键添加当前标签页的域名
3. **管理列表** - 查看和删除已监控的域名

#### 🎯 预设域名

系统预置了常用域名：
- `wegic.ai` - Wegic官方域名
- `localhost` - 本地开发环境
- `aibuild-aws.geesdev.com` - 开发服务器

#### 📋 监控规则

- **无域名限制** - 默认监控所有域名
- **白名单模式** - 添加域名后仅监控指定域名
- **灵活配置** - 随时添加或删除监控域名

## 🎓 高级用法

### 开发调试

#### 🔧 开发环境配置

```bash
# 启动开发服务器
pnpm dev

# 监听文件变化
pnpm watch

# 类型检查
pnpm type-check
```

#### 🐛 调试技巧

1. **控制台日志** - 查看浏览器控制台的详细日志
2. **扩展调试** - 在 `chrome://extensions/` 中点击"检查视图"
3. **网络面板** - 使用开发者工具的Network面板配合使用

### 自定义配置

#### ⚙️ 配置文件

修改 `src/types/index.ts` 自定义数据类型：

```typescript
export interface WebSocketData {
  id: string
  timestamp: number
  domain: string
  websocketUrl: string
  eventType: 'connection' | 'open' | 'message_sent' | 'message_received' | 'close' | 'error'
  message?: string
  // 添加自定义字段
  customField?: string
}
```

#### 🎨 样式定制

修改 `src/popup/global.less` 自定义界面样式：

```less
// 自定义主题色
:root {
  --primary-color: #1890ff;
  --success-color: #52c41a;
  --warning-color: #fa8c16;
  --error-color: #ff4d4f;
}
```

### 脚本集成

#### 📜 网页集成

在你的网页中添加以下代码以获得更好的监控效果：

```javascript
// 监听WebSocket事件
const originalWebSocket = window.WebSocket;
window.WebSocket = function(url, protocols) {
  const ws = new originalWebSocket(url, protocols);
  
  // 添加自定义事件监听
  ws.addEventListener('open', (event) => {
    console.log('WebSocket Connected:', url);
  });
  
  ws.addEventListener('message', (event) => {
    console.log('WebSocket Message:', event.data);
  });
  
  return ws;
};
```

## ❓ 常见问题

### 🔧 安装问题

**Q: 扩展安装后无法使用？**

A: 请检查以下几点：
1. 确保Chrome版本 ≥ 88
2. 检查是否开启了开发者模式
3. 尝试重新加载扩展
4. 检查控制台是否有错误信息

**Q: 无法捕获WebSocket连接？**

A: 可能的原因：
1. 网页使用了Service Worker
2. WebSocket连接在扩展加载前已建立
3. 网页使用了特殊的WebSocket库
4. 需要刷新页面重新建立连接

### 📊 功能问题

**Q: 消息显示不完整？**

A: 
1. 检查消息是否过长被截断
2. 点击"查看"按钮查看完整消息
3. 使用导出功能获取完整数据

**Q: 无法发送消息？**

A: 请确认：
1. WebSocket连接仍然活跃
2. 消息格式正确
3. 服务器支持接收该类型消息
4. 网络连接正常

**Q: 数据导出失败？**

A: 可能原因：
1. 数据量过大
2. 浏览器阻止了文件下载
3. 磁盘空间不足
4. 权限问题

### 🔒 安全问题

**Q: 扩展是否会泄露数据？**

A: 
- 所有数据都在本地处理，不会上传到服务器
- 扩展只读取WebSocket通信内容
- 不会访问其他敏感信息

**Q: 如何清除监控数据？**

A: 
1. 点击"清空数据"按钮
2. 或卸载重装扩展
3. 数据存储在本地，卸载后自动清除

## 🛠️ 技术支持

### 📞 联系方式

- **GitHub Issues**: [提交问题](https://github.com/your-repo/wegic-socket/issues)
- **邮箱**: support@wegic.ai
- **文档**: [在线文档](https://docs.wegic.ai/websocket-monitor)

### 🤝 贡献指南

欢迎提交PR和建议：

1. Fork 项目仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建Pull Request

### 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

### 🙏 致谢

感谢以下开源项目：
- [React](https://reactjs.org/)
- [Ant Design](https://ant.design/)
- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/)

---

## 🌟 更新日志

### v2.0.0 (2024-01-15)
- ✨ 全新现代化UI设计
- 🚀 性能优化和代码重构
- 📱 响应式布局支持
- 🔧 改进的消息过滤功能

### v1.5.0 (2023-12-20)
- 📤 添加数据导出功能
- 🎯 域名管理功能
- 💬 消息发送功能
- 🐛 修复若干已知问题

### v1.0.0 (2023-11-01)
- 🎉 首次发布
- 📊 基础监控功能
- 🔍 消息过滤
- ⚙️ 基础设置

---

**🚀 开始使用WebSocket监控台，让WebSocket调试变得简单高效！** 