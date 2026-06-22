# PDF Cut - PDF快捷切分工具

一个基于 Electron + React + TypeScript 开发的桌面端 PDF 工具，提供 PDF 浏览、切分、截图功能。

## 功能特性

### 📄 PDF 可视化浏览
- 支持点击按钮选择本地 PDF 文件
- 支持拖拽 PDF 文件到应用窗口快速打开
- 翻页、缩放、跳转页面（支持页码输入跳转）
- 显示当前页码和总页数

### ✂️ PDF 切分
- 支持灵活的页码范围输入：
  - 单个页码：`3`
  - 连续范围：`1-5`
  - 多个范围混合：`1-5,7,10-12`
- 自定义输出文件名
- 自定义保存路径

### 📸 区域截图
- 点击截图按钮进入截图模式
- 鼠标拖动选择截取区域
- 截图预览
- 自定义文件名后保存为 PNG 图片

## 快捷键

- `Ctrl/Cmd + O` - 打开 PDF 文件
- `←` / `PageUp` - 上一页
- `→` / `PageDown` - 下一页
- `ESC` - 退出截图模式

## 开发

### 安装依赖
```bash
npm install
```

### 启动开发服务器
```bash
npm run dev
```

### 打包应用

> ⚠️ Electron 打包**与平台相关**：在 macOS 上只能打出 macOS 安装包，在 Windows 上只能打出 Windows 安装包。要同时获得两个平台的安装包，推荐用下方的 GitHub Actions 自动构建。

打包当前平台（用于本地测试）：
```bash
npm run build
```

按平台打包发布版本：
```bash
npm run build:mac    # macOS: 输出 .dmg / .zip（含 Intel x64 与 Apple Silicon arm64）
npm run build:win    # Windows: 输出 .exe (NSIS 安装包)
npm run build:linux  # Linux: 输出 .AppImage
```

打包后的安装包位于 `release/` 目录下。

### 跨平台自动构建（推荐）

仓库已配置 GitHub Actions（[.github/workflows/build.yml](.github/workflows/build.yml)），可在云端同时构建 Windows 和 macOS 安装包：

- **打 tag 自动发布**：推送 `v` 开头的 tag 会自动构建两个平台并创建 GitHub Release
  ```bash
  git tag v1.0.0
  git push origin v1.0.0
  ```
- **手动触发**：在 GitHub 仓库的 Actions 页面点击 "Build & Release" → "Run workflow"

构建产物会作为 artifacts 上传，tag 触发时还会自动附加到 Release。

## 技术栈

- **桌面框架**: Electron
- **前端框架**: React 19 + TypeScript
- **构建工具**: Vite
- **PDF 渲染**: PDF.js (pdfjs-dist)
- **PDF 处理**: pdf-lib
- **截图**: html2canvas
- **样式**: Tailwind CSS

## 项目结构

```
pdfcut/
├── src/
│   ├── main/                 # Electron 主进程
│   │   └── main.ts          # 主进程入口、IPC 处理
│   └── renderer/             # 渲染进程（前端）
│       ├── main.tsx         # React 入口
│       ├── App.tsx          # 主应用组件
│       ├── index.css        # 全局样式
│       ├── components/
│       │   ├── PDFViewer.tsx     # PDF 显示组件
│       │   ├── Toolbar.tsx       # 顶部工具栏
│       │   ├── SplitPanel.tsx    # 切分控制面板
│       │   └── ScreenshotTool.tsx # 截图工具
│       └── utils/
│           └── validate.ts   # 输入验证工具
├── index.html               # HTML 入口
├── vite.config.ts           # Vite 配置
├── tsconfig.json            # TypeScript 配置
├── tailwind.config.js       # Tailwind CSS 配置
└── package.json
```

## License

ISC
