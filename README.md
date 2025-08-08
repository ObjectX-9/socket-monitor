# WebSocket 监控器

一个现代化的 Chrome 扩展程序，用于监控和分析网站的 WebSocket 连接。使用 React + TypeScript + Vite + Less 构建。

## ✨ 特性

- 🔍 **实时监控** - 监控网站的 WebSocket 连接活动
- 📊 **数据统计** - 显示连接数、消息数等统计信息
- 🌐 **域名管理** - 可配置监控特定域名
- 📱 **现代界面** - 使用 React 构建的响应式界面
- 💾 **数据导出** - 支持 JSON 和 CSV 格式导出
- 🔧 **TypeScript** - 完整的类型安全支持

## 🛠️ 技术栈

- **React 18** - 用户界面库
- **TypeScript** - 类型安全的 JavaScript
- **Vite** - 快速的构建工具
- **Less** - CSS 预处理器 (模块化)
- **pnpm** - 高效的包管理器
- **Chrome Extension API** - 浏览器扩展接口

## 🚀 开发

### 环境要求

- Node.js 16+
- pnpm 8+

### 安装依赖

```bash
pnpm install
```

### 开发模式

```bash
pnpm dev
```

### 构建

```bash
pnpm build
```

构建完成后，dist 目录将包含所有扩展文件。

## 📦 安装扩展

1. 运行 `pnpm build` 构建项目
2. 打开 Chrome 浏览器
3. 访问 `chrome://extensions/`
4. 开启右上角的"开发者模式"
5. 点击"加载已解压的扩展程序"
6. 选择项目的 `dist` 目录

## 📋 项目结构

```
src/
├── background/          # 后台脚本
│   └── background.ts
├── content/            # 内容脚本
│   └── content.ts
├── injected/           # 注入脚本
│   └── injected.ts
├── popup/              # 弹窗界面
│   ├── App.tsx
│   ├── main.tsx
│   ├── global.less
│   └── index.module.less
├── details/            # 详细页面
│   ├── App.tsx
│   ├── main.tsx
│   ├── global.less
│   └── index.module.less
├── types/              # TypeScript 类型定义
│   └── index.ts
└── utils/              # 工具函数
    ├── chrome.ts
    └── format.ts
```

## 🎯 使用方法

### 监控设置

1. 点击扩展图标打开弹窗
2. 在"监控设置"中添加要监控的域名
3. 留空表示监控所有网站

### 查看数据

- **弹窗界面** - 显示统计信息和最近活动
- **详细页面** - 点击"查看详情"打开完整的数据表格

### 数据导出

- 支持 JSON 和 CSV 两种格式
- 包含完整的 WebSocket 事件数据

## 🔧 开发说明

### CSS 模块化

项目使用 Less 的 CSS 模块化功能：

```typescript
import styles from './index.module.less'

// 使用
<div className={styles.container}>
```

### Chrome API

所有 Chrome API 调用都通过 TypeScript 类型安全的方式进行：

```typescript
import { sendMessage } from '@/utils/chrome'
import { ChromeMessage } from '@/types'

const response = await sendMessage({
  type: 'GET_WEBSOCKET_DATA'
})
```

### 类型定义

完整的 TypeScript 类型定义确保代码的类型安全：

```typescript
interface WebSocketData {
  id: string
  timestamp: number
  domain: string
  eventType: WebSocketEventType
  // ...
}
```

## 📝 更新日志

### v1.0.0

- 🎉 使用现代化技术栈重写
- ✅ React + TypeScript + Vite + Less
- 🎨 全新的 UI 设计
- 🔧 完整的类型安全支持
- 📦 优化的构建流程

## �� 许可证

MIT License 