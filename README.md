# Lumina - 网页笔记高亮插件

## 项目简介

Lumina 是一款 Chrome 浏览器插件，用于在网页上创建、管理和查看高亮笔记。用户可以框选网页内容并添加高亮标记，这些笔记会保存在本地，并在重新访问相同页面时自动显示。

## 核心功能

### 1. 高亮采集
- 用户可以通过鼠标框选网页上的文本内容
- 支持添加高亮标记（多种颜色可选）
- 支持添加笔记备注
- 自动记录高亮的页面URL、时间戳等信息

### 2. 数据存储
- 所有笔记数据存储在本地（Chrome Storage API）
- 支持导出/导入功能（JSON格式）
- 数据按页面URL组织

### 3. 自动高亮展示
- 访问已添加高亮的页面时，自动显示之前的高亮内容
- 高亮内容可点击查看详情和编辑
- 支持显示/隐藏所有高亮

### 4. 笔记管理
- 查看所有笔记列表
- 按页面、时间、标签筛选
- 编辑和删除笔记
- 搜索笔记内容

## 技术架构

- **前端框架**: 原生 JavaScript / 可选 React/Vue
- **存储方案**: Chrome Storage API (chrome.storage.local)
- **数据格式**: JSON
- **UI组件**: 自定义弹窗和侧边栏

## 文件结构

```
Lumina/
├── manifest.json          # 插件配置文件
├── popup/                 # 插件弹窗界面
│   ├── popup.html
│   ├── popup.js
│   └── popup.css
├── content/               # 内容脚本（注入到网页）
│   ├── content.js
│   └── content.css
├── background/            # 后台脚本
│   └── background.js
├── options/               # 设置页面
│   ├── options.html
│   ├── options.js
│   └── options.css
├── assets/                # 静态资源
│   ├── icons/
│   └── images/
└── README.md
```

