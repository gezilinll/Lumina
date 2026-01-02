/**
 * Popup 主脚本
 * 负责笔记列表的显示和管理
 */

// 工具函数已通过HTML按顺序加载
const { getAllHighlights, deleteHighlight, exportData, importData, getSettings } = window.LuminaStorage;
const { formatURLForDisplay, getGroupKey, extractTitleFromURL } = window.LuminaURL;

class PopupManager {
  constructor() {
    this.highlights = {};
    this.filteredHighlights = {};
    this.currentView = 'tree';
    this.searchQuery = '';
    this.colorFilter = '';
    this.sortMode = 'time-desc';
    this.init();
  }

  async init() {
    await this.loadHighlights();
    this.setupEventListeners();
    this.render();
  }

  async loadHighlights() {
    this.highlights = await getAllHighlights();
    this.applyFilters();
  }

  setupEventListeners() {
    // 搜索
    document.getElementById('search-input').addEventListener('input', (e) => {
      this.searchQuery = e.target.value.toLowerCase();
      this.applyFilters();
      this.render();
    });

    // 颜色筛选
    document.getElementById('color-filter').addEventListener('change', (e) => {
      this.colorFilter = e.target.value;
      this.applyFilters();
      this.render();
    });

    // 排序
    document.getElementById('sort-filter').addEventListener('change', (e) => {
      this.sortMode = e.target.value;
      this.applyFilters();
      this.render();
    });

    // 视图切换
    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentView = e.target.dataset.view;
        this.render();
      });
    });

    // 导出
    document.getElementById('export-btn').addEventListener('click', () => {
      this.exportData();
    });

    // 导入
    document.getElementById('import-btn').addEventListener('click', () => {
      document.getElementById('import-file-input').click();
    });

    document.getElementById('import-file-input').addEventListener('change', (e) => {
      this.importData(e.target.files[0]);
    });

    // 设置
    document.getElementById('settings-btn').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
  }

  applyFilters() {
    this.filteredHighlights = {};

    Object.entries(this.highlights).forEach(([url, highlights]) => {
      let filtered = highlights.filter(hl => {
        // 搜索过滤
        if (this.searchQuery) {
          const searchText = `${hl.text} ${hl.note || ''} ${url}`.toLowerCase();
          if (!searchText.includes(this.searchQuery)) {
            return false;
          }
        }

        // 颜色过滤
        if (this.colorFilter && hl.color !== this.colorFilter) {
          return false;
        }

        return true;
      });

      // 排序
      filtered.sort((a, b) => {
        if (this.sortMode === 'time-desc') {
          return new Date(b.timestamp) - new Date(a.timestamp);
        } else if (this.sortMode === 'time-asc') {
          return new Date(a.timestamp) - new Date(b.timestamp);
        }
        return 0;
      });

      if (filtered.length > 0) {
        this.filteredHighlights[url] = filtered;
      }
    });
  }

  render() {
    const container = document.getElementById('highlights-container');
    
    // 更新统计
    this.updateStats();

    // 清空容器
    container.innerHTML = '';

    // 检查是否有数据
    const totalCount = Object.values(this.filteredHighlights).reduce((sum, arr) => sum + arr.length, 0);
    if (totalCount === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <div>${this.searchQuery || this.colorFilter ? '没有找到匹配的笔记' : '还没有笔记，去网页上框选文本创建高亮吧！'}</div>
        </div>
      `;
      return;
    }

    // 根据视图模式渲染
    switch (this.currentView) {
      case 'tree':
        this.renderTreeView(container);
        break;
      case 'list':
        this.renderListView(container);
        break;
      case 'compact':
        this.renderCompactView(container);
        break;
    }
  }

  renderTreeView(container) {
    const ul = document.createElement('ul');
    ul.className = 'tree-view';

    // 按域名+路径分组
    const groups = this.groupByDomainPath();

    Object.entries(groups).forEach(([groupKey, urls]) => {
      const groupLi = document.createElement('li');
      groupLi.className = 'tree-group';

      const header = document.createElement('div');
      header.className = 'tree-group-header';
      header.innerHTML = `
        <span class="toggle-icon">▼</span>
        <span>${groupKey}</span>
      `;
      header.addEventListener('click', () => {
        header.classList.toggle('collapsed');
        content.style.display = header.classList.contains('collapsed') ? 'none' : 'block';
      });

      const content = document.createElement('div');
      content.className = 'tree-group-content';

      urls.forEach(url => {
        const highlights = this.filteredHighlights[url];
        if (highlights.length === 0) return;

        const pageDiv = document.createElement('div');
        pageDiv.className = 'tree-page';

        const title = document.createElement('div');
        title.className = 'tree-page-title';
        title.textContent = formatURLForDisplay(url);
        pageDiv.appendChild(title);

        highlights.forEach(hl => {
          const item = this.createHighlightItem(hl, url, 'tree');
          pageDiv.appendChild(item);
        });

        content.appendChild(pageDiv);
      });

      groupLi.appendChild(header);
      groupLi.appendChild(content);
      ul.appendChild(groupLi);
    });

    container.appendChild(ul);
  }

  renderListView(container) {
    const ul = document.createElement('ul');
    ul.className = 'list-view';

    Object.entries(this.filteredHighlights).forEach(([url, highlights]) => {
      highlights.forEach(hl => {
        const item = this.createHighlightItem(hl, url, 'list');
        ul.appendChild(item);
      });
    });

    container.appendChild(ul);
  }

  renderCompactView(container) {
    const ul = document.createElement('ul');
    ul.className = 'compact-view';

    const groups = this.groupByDomainPath();

    Object.entries(groups).forEach(([groupKey, urls]) => {
      const groupLi = document.createElement('li');
      groupLi.className = 'compact-group';

      const header = document.createElement('div');
      header.className = 'compact-group-header';
      const totalCount = urls.reduce((sum, url) => sum + (this.filteredHighlights[url]?.length || 0), 0);
      header.innerHTML = `<span>${groupKey}</span><span>${totalCount}个笔记</span>`;

      const content = document.createElement('div');
      content.className = 'compact-group-content';

      urls.forEach(url => {
        const highlights = this.filteredHighlights[url];
        if (highlights.length === 0) return;

        const pageDiv = document.createElement('div');
        pageDiv.className = 'compact-page';

        const title = document.createElement('div');
        title.className = 'compact-page-title';
        title.textContent = extractTitleFromURL(url) || formatURLForDisplay(url, 30);

        const colors = document.createElement('div');
        colors.className = 'compact-colors';
        highlights.forEach(hl => {
          const dot = document.createElement('div');
          dot.className = 'compact-color-dot';
          dot.style.backgroundColor = this.getColorValue(hl.color);
          dot.title = hl.text.substring(0, 50);
          colors.appendChild(dot);
        });

        pageDiv.appendChild(title);
        pageDiv.appendChild(colors);
        content.appendChild(pageDiv);
      });

      groupLi.appendChild(header);
      groupLi.appendChild(content);
      ul.appendChild(groupLi);
    });

    container.appendChild(ul);
  }

  createHighlightItem(highlight, url, viewType) {
    const item = document.createElement('div');
    item.className = viewType === 'tree' ? 'tree-highlight-item' : 'list-item';
    item.dataset.color = highlight.color;
    item.dataset.highlightId = highlight.id;

    const text = document.createElement('div');
    text.className = 'highlight-text';
    text.textContent = highlight.text.length > 100 
      ? highlight.text.substring(0, 100) + '...' 
      : highlight.text;

    const meta = document.createElement('div');
    meta.className = 'highlight-meta';
    meta.innerHTML = `
      <span>${this.getColorName(highlight.color)}</span>
      <span>•</span>
      <span>${new Date(highlight.timestamp).toLocaleString()}</span>
    `;

    item.appendChild(text);
    if (viewType === 'list') {
      const urlDiv = document.createElement('div');
      urlDiv.className = 'list-item-url';
      urlDiv.textContent = formatURLForDisplay(url);
      item.insertBefore(urlDiv, text);
    }
    item.appendChild(meta);

    if (highlight.note) {
      const note = document.createElement('div');
      note.className = 'highlight-note';
      note.textContent = `📝 ${highlight.note}`;
      item.appendChild(note);
    }

    const actions = document.createElement('div');
    actions.className = 'highlight-actions';
    actions.innerHTML = `
      <button class="action-btn" data-action="view">查看</button>
      <button class="action-btn" data-action="jump">跳转</button>
      <button class="action-btn delete" data-action="delete">删除</button>
    `;

    actions.querySelector('[data-action="view"]').addEventListener('click', () => {
      this.viewHighlight(highlight);
    });

    actions.querySelector('[data-action="jump"]').addEventListener('click', () => {
      chrome.tabs.create({ url: url });
    });

    actions.querySelector('[data-action="delete"]').addEventListener('click', async () => {
      if (confirm('确定要删除这个高亮吗？')) {
        await deleteHighlight(url, highlight.id);
        await this.loadHighlights();
        this.render();
      }
    });

    item.appendChild(actions);

    return item;
  }

  groupByDomainPath() {
    const groups = {};
    Object.keys(this.filteredHighlights).forEach(url => {
      const groupKey = getGroupKey(url);
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(url);
    });
    return groups;
  }

  updateStats() {
    const totalCount = Object.values(this.filteredHighlights).reduce((sum, arr) => sum + arr.length, 0);
    const pageCount = Object.keys(this.filteredHighlights).length;
    document.getElementById('stats-text').textContent = `总计: ${totalCount}个笔记 | ${pageCount}个页面`;
  }

  getColorName(color) {
    const names = {
      yellow: '黄色',
      green: '绿色',
      blue: '蓝色',
      pink: '粉色'
    };
    return names[color] || color;
  }

  getColorValue(color) {
    const colors = {
      yellow: '#FFEB3B',
      green: '#4CAF50',
      blue: '#2196F3',
      pink: '#E91E63'
    };
    return colors[color] || colors.yellow;
  }

  viewHighlight(highlight) {
    const info = `
文本: ${highlight.text}
颜色: ${this.getColorName(highlight.color)}
备注: ${highlight.note || '无'}
时间: ${new Date(highlight.timestamp).toLocaleString()}
    `.trim();
    alert(info);
  }

  async exportData() {
    try {
      const data = await exportData();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lumina-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('导出失败: ' + e.message);
    }
  }

  async importData(file) {
    if (!file) return;

    try {
      const text = await file.text();
      const success = await importData(text);
      if (success) {
        alert('导入成功！');
        await this.loadHighlights();
        this.render();
      } else {
        alert('导入失败，请检查文件格式');
      }
    } catch (e) {
      alert('导入失败: ' + e.message);
    }
  }
}

// 创建隐藏的文件输入
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.id = 'import-file-input';
fileInput.accept = '.json';
document.body.appendChild(fileInput);

// 初始化
const popupManager = new PopupManager();

