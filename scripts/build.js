#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 检查是否为监听模式
const watchMode = process.argv.includes('--watch') || process.argv.includes('-w');

console.log('🚀 开始构建 WebSocket 监控器...');

// 构建函数
function build() {
  console.log('📦 正在执行 Vite 构建...');
  try {
    execSync('pnpm vite build', { stdio: 'inherit' });
    copyFiles();
    console.log('✅ 构建完成！');
    if (!watchMode) {
      showInstructions();
    }
  } catch (error) {
    console.error('❌ 构建失败:', error.message);
  }
}

function copyFiles() {
  // 复制 manifest.json 到 dist 目录
  console.log('📋 复制 manifest.json...');
  fs.copyFileSync(
    path.join(__dirname, '../manifest.json'),
    path.join(__dirname, '../dist/manifest.json')
  );

  // 复制 assets 目录到 dist
  console.log('🖼️ 复制图标资源...');
  const assetsDir = path.join(__dirname, '../src/assets');
  const distAssetsDir = path.join(__dirname, '../dist/assets');

  if (fs.existsSync(assetsDir)) {
    if (!fs.existsSync(distAssetsDir)) {
      fs.mkdirSync(distAssetsDir, { recursive: true });
    }
    
    const files = fs.readdirSync(assetsDir);
    files.forEach(file => {
      fs.copyFileSync(
        path.join(assetsDir, file),
        path.join(distAssetsDir, file)
      );
    });
  }

  // 重命名构建的 HTML 文件
  console.log('🔄 重命名 HTML 文件...');
  const distDir = path.join(__dirname, '../dist');

  // 重命名 popup.html
  const popupSrcPath = path.join(distDir, 'src/popup/index.html');
  const popupDestPath = path.join(distDir, 'popup.html');
  if (fs.existsSync(popupSrcPath)) {
    fs.renameSync(popupSrcPath, popupDestPath);
  }

  // 清理多余的src目录
  console.log('🧹 清理构建文件...');
  const srcBuildDir = path.join(distDir, 'src');
  if (fs.existsSync(srcBuildDir)) {
    fs.rmSync(srcBuildDir, { recursive: true, force: true });
  }
}

function showInstructions() {
  console.log('📂 构建文件位于: ./dist');
  console.log('');
  console.log('📌 接下来的步骤:');
  console.log('1. 打开 Chrome 浏览器');
  console.log('2. 访问 chrome://extensions/');
  console.log('3. 开启开发者模式');
  console.log('4. 点击"加载已解压的扩展程序"');
  console.log('5. 选择 ./dist 目录');
}

// 执行初始构建
build();

// 如果是监听模式，设置文件监听
if (watchMode) {
  console.log('👀 监听文件变化中... (按 Ctrl+C 退出)');
  
  const chokidar = require('chokidar');
  
  // 监听的目录和文件
  const watchPaths = [
    'src/**/*',
    'manifest.json',
    'vite.config.ts',
    'tsconfig.json'
  ];
  
  const watcher = chokidar.watch(watchPaths, {
    ignored: [
      'node_modules/**',
      'dist/**',
      '.git/**',
      '**/*.log'
    ],
    persistent: true,
    ignoreInitial: true
  });
  
  let building = false;
  let pendingBuild = false;
  
  const debouncedBuild = () => {
    if (building) {
      pendingBuild = true;
      return;
    }
    
    building = true;
    console.log('\n🔄 检测到文件变化，重新构建...');
    
    setTimeout(() => {
      build();
      building = false;
      
      if (pendingBuild) {
        pendingBuild = false;
        debouncedBuild();
      }
    }, 100);
  };
  
  watcher.on('change', debouncedBuild);
  watcher.on('add', debouncedBuild);
  watcher.on('unlink', debouncedBuild);
  
  // 优雅退出处理
  process.on('SIGINT', () => {
    console.log('\n👋 停止监听，再见！');
    watcher.close();
    process.exit(0);
  });
} 