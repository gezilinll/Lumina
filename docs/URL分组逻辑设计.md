# URL 分组逻辑设计文档

## 1. 问题分析

### 1.1 用户场景

用户提供了三个URL示例：
1. `https://datawhalechina.github.io/hello-agents/#/./chapter1/第一章 初识智能体`
2. `https://datawhalechina.github.io/hello-agents/#/./chapter2/第二章 智能体发展史`
3. `https://datawhalechina.github.io/hello-agents/#/./chapter4/第四章 智能体经典范式构建`

这三个URL的特点：
- **相同域名**: `datawhalechina.github.io`
- **相同路径**: `/hello-agents/`
- **不同Hash**: `#/./chapter1/...`、`#/./chapter2/...`、`#/./chapter4/...`
- **SPA应用**: 这是典型的单页应用（Single Page Application），使用Hash路由

### 1.2 核心问题

**问题**: 在笔记管理界面中，这三个页面应该如何分组显示？

**选项分析**:

#### 选项A：按完整URL分组（包含Hash）
- ✅ 优点：精确区分每个页面，不会混淆
- ✅ 优点：符合SPA应用的实际使用场景
- ❌ 缺点：同一网站的不同章节会分散显示

#### 选项B：按域名+路径分组（去除Hash）
- ✅ 优点：同一网站的内容聚合在一起
- ❌ 缺点：**会错误地将不同章节合并为一个页面**
- ❌ 缺点：高亮数据会混乱（不同章节的高亮混在一起）

#### 选项C：按域名分组（只保留域名）
- ❌ 缺点：所有页面混在一起，完全不可用

## 2. 设计方案

### 2.1 推荐方案：智能URL规范化

**核心原则**: 
- **存储时**: 保留Hash，确保每个页面独立存储
- **显示时**: 提供多种分组视图，让用户选择

### 2.2 URL规范化规则

```typescript
interface URLNormalizationOptions {
  includeHash: boolean;      // 是否包含Hash（默认：true）
  includeQuery: boolean;    // 是否包含Query参数（默认：false）
  includeProtocol: boolean; // 是否包含协议（默认：true）
}

function normalizeURL(
  url: string, 
  options: URLNormalizationOptions = {
    includeHash: true,      // SPA应用需要保留Hash
    includeQuery: false,    // 通常去除Query参数
    includeProtocol: true
  }
): string {
  const urlObj = new URL(url);
  
  // 移除Query参数（如果不需要）
  if (!options.includeQuery) {
    urlObj.search = '';
  }
  
  // 移除Hash（如果需要）
  if (!options.includeHash) {
    urlObj.hash = '';
  }
  
  // 移除协议（如果需要）
  if (!options.includeProtocol) {
    return urlObj.hostname + urlObj.pathname + urlObj.search + urlObj.hash;
  }
  
  return urlObj.href;
}
```

### 2.3 存储策略

**存储时使用完整URL（包含Hash）**:
```typescript
// 存储键：完整URL
const storageKey = "https://datawhalechina.github.io/hello-agents/#/./chapter1/第一章 初识智能体";

// 存储结构
{
  "highlights": {
    "https://datawhalechina.github.io/hello-agents/#/./chapter1/第一章 初识智能体": [
      { id: "1", text: "...", color: "yellow", ... }
    ],
    "https://datawhalechina.github.io/hello-agents/#/./chapter2/第二章 智能体发展史": [
      { id: "2", text: "...", color: "green", ... }
    ],
    "https://datawhalechina.github.io/hello-agents/#/./chapter4/第四章 智能体经典范式构建": [
      { id: "3", text: "...", color: "blue", ... }
    ]
  }
}
```

## 3. 管理界面展示方案

### 3.1 分组视图选项

提供三种分组视图，用户可以在设置中选择：

#### 视图A：按完整URL分组（默认，推荐）
```
📄 datawhalechina.github.io/hello-agents/
  └─ #/./chapter1/第一章 初识智能体
     • 高亮1 [黄色] 2024-01-01
     • 高亮2 [绿色] 2024-01-02
  
  └─ #/./chapter2/第二章 智能体发展史
     • 高亮3 [蓝色] 2024-01-03
  
  └─ #/./chapter4/第四章 智能体经典范式构建
     • 高亮4 [粉色] 2024-01-04
```

#### 视图B：按域名+路径分组（折叠Hash）
```
📄 datawhalechina.github.io/hello-agents/
  ├─ 第一章 初识智能体 (2个笔记)
  ├─ 第二章 智能体发展史 (1个笔记)
  └─ 第四章 智能体经典范式构建 (1个笔记)
```

#### 视图C：按域名分组（完全折叠）
```
📄 datawhalechina.github.io
  └─ hello-agents (4个笔记)
     ├─ 第一章 初识智能体
     ├─ 第二章 智能体发展史
     └─ 第四章 智能体经典范式构建
```

### 3.2 推荐展示方式（视图A的优化版）

**树形结构 + 可折叠**:

```
┌─────────────────────────────────────────────────┐
│ 🔍 搜索框                                        │
│ 📊 总计: 4个笔记 | 3个页面                      │
├─────────────────────────────────────────────────┤
│ ▼ datawhalechina.github.io/hello-agents/        │
│   ├─ 📄 #/./chapter1/第一章 初识智能体          │
│   │   ├─ 💛 "智能体是..." [黄色] 2024-01-01     │
│   │   └─ 💚 "AI助手..." [绿色] 2024-01-02      │
│   │                                            │
│   ├─ 📄 #/./chapter2/第二章 智能体发展史        │
│   │   └─ 💙 "发展历程..." [蓝色] 2024-01-03     │
│   │                                            │
│   └─ 📄 #/./chapter4/第四章 智能体经典范式构建  │
│       └─ 💗 "范式构建..." [粉色] 2024-01-04     │
│                                                │
│ ▼ example.com                                  │
│   └─ 📄 /article/123                           │
│       └─ 💛 "文章内容..." [黄色] 2024-01-05    │
└─────────────────────────────────────────────────┘
```

### 3.3 URL显示优化

对于Hash路由，提取有意义的标题：

```typescript
function formatURLForDisplay(url: string): string {
  const urlObj = new URL(url);
  
  // 提取Hash中的标题
  const hash = urlObj.hash;
  if (hash) {
    // 匹配 #/./chapter1/第一章 初识智能体 中的标题部分
    const match = hash.match(/\/([^/]+)$/);
    if (match) {
      return `${urlObj.hostname}${urlObj.pathname} → ${decodeURIComponent(match[1])}`;
    }
  }
  
  // 如果没有标题，显示完整URL但截断
  const fullURL = urlObj.href;
  return fullURL.length > 60 ? fullURL.substring(0, 60) + '...' : fullURL;
}
```

**显示效果**:
- `datawhalechina.github.io/hello-agents/ → 第一章 初识智能体`
- `datawhalechina.github.io/hello-agents/ → 第二章 智能体发展史`
- `datawhalechina.github.io/hello-agents/ → 第四章 智能体经典范式构建`

## 4. 实现细节

### 4.1 数据查询逻辑

```typescript
// 获取所有笔记，按域名分组
function getGroupedHighlights(): Map<string, Map<string, Highlight[]>> {
  const highlights = getAllHighlights(); // 从Storage读取
  const grouped = new Map<string, Map<string, Highlight[]>>();
  
  for (const [url, highlightList] of Object.entries(highlights)) {
    const urlObj = new URL(url);
    const domain = urlObj.hostname;
    const path = urlObj.pathname;
    
    // 第一层：按域名+路径分组
    const domainPath = `${domain}${path}`;
    if (!grouped.has(domainPath)) {
      grouped.set(domainPath, new Map());
    }
    
    // 第二层：按完整URL（包含Hash）分组
    const urlMap = grouped.get(domainPath)!;
    urlMap.set(url, highlightList);
  }
  
  return grouped;
}
```

### 4.2 页面匹配逻辑

**页面加载时匹配高亮**:

```typescript
function getHighlightsForCurrentPage(): Highlight[] {
  const currentURL = window.location.href;
  
  // 直接匹配完整URL（包含Hash）
  const highlights = getHighlightsByURL(currentURL);
  
  if (highlights.length > 0) {
    return highlights;
  }
  
  // 如果没找到，可能是Hash变化了（SPA路由变化）
  // 尝试匹配去除Hash的URL（可选，根据需求）
  // const urlWithoutHash = normalizeURL(currentURL, { includeHash: false });
  // return getHighlightsByURL(urlWithoutHash);
  
  return [];
}
```

### 4.3 Hash路由变化监听

对于SPA应用，需要监听Hash变化：

```typescript
// 监听Hash变化（SPA路由切换）
window.addEventListener('hashchange', () => {
  // 重新加载当前页面的高亮
  renderHighlightsForCurrentPage();
});

// 监听pushState/replaceState（某些SPA框架）
const originalPushState = history.pushState;
history.pushState = function(...args) {
  originalPushState.apply(history, args);
  setTimeout(() => {
    renderHighlightsForCurrentPage();
  }, 100);
};
```

## 5. 用户设置选项

### 5.1 视图切换方式

**方案一：弹窗内快速切换（推荐）**
- 在弹窗顶部提供视图切换按钮
- 实时切换，无需进入设置页面
- 切换后的偏好保存到设置中

**方案二：设置页面配置**
- 在设置页面选择默认视图
- 适用于不经常切换的用户

**推荐实现**：结合两种方式
- 弹窗内提供快速切换（临时切换）
- 设置页面保存默认视图偏好

### 5.2 设置选项

```typescript
interface DisplaySettings {
  groupingMode: 'full-url' | 'domain-path' | 'domain-only';  // 分组模式
  showHashInDisplay: boolean;  // 是否在显示时包含Hash（默认：false，显示提取的标题）
  collapseByDefault: boolean;   // 是否默认折叠分组（默认：false）
  maxDisplayLength: number;     // URL显示最大长度（默认：60）
  defaultView: 'tree' | 'list' | 'compact';  // 默认视图样式
}
```

### 5.3 视图切换UI设计

在弹窗顶部添加视图切换器：

```
┌─────────────────────────────────────────────────┐
│  🔍 搜索笔记...    [视图: 树形 ▼] [设置]        │
│     └─ 树形视图                                  │
│     └─ 列表视图                                  │
│     └─ 紧凑视图                                  │
├─────────────────────────────────────────────────┤
│  ...笔记内容...                                  │
└─────────────────────────────────────────────────┘
```

或者使用图标按钮：

```
┌─────────────────────────────────────────────────┐
│  🔍 搜索笔记...    [🌳] [📋] [📦] [⚙️]        │
│                 树形 列表 紧凑 设置              │
├─────────────────────────────────────────────────┤
```

## 6. 总结

### 6.1 核心原则

1. **存储**: 始终使用完整URL（包含Hash）作为键，确保数据精确
2. **显示**: 提供多种分组视图，满足不同用户需求
3. **匹配**: 页面加载时使用完整URL匹配，确保高亮正确恢复

### 6.2 对于用户示例的三个页面

**存储方式**:
- 三个URL分别存储，互不干扰

**显示方式**（默认视图）:
```
📄 datawhalechina.github.io/hello-agents/
  ├─ #/./chapter1/第一章 初识智能体
  ├─ #/./chapter2/第二章 智能体发展史
  └─ #/./chapter4/第四章 智能体经典范式构建
```

**优势**:
- ✅ 每个章节独立显示，不会混淆
- ✅ 高亮数据精确对应到具体页面
- ✅ 支持SPA应用的Hash路由
- ✅ 用户可以通过分组视图灵活查看

