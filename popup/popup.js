/**
 * Lumina v2 - Popup脚本
 * 树形视图展示高亮
 */

document.addEventListener('DOMContentLoaded', async () => {
  const searchInput = document.getElementById('searchInput');
  const highlightList = document.getElementById('highlightList');
  const emptyState = document.getElementById('emptyState');
  const statsText = document.getElementById('statsText');
  const settingsBtn = document.getElementById('settingsBtn');
  const langBtn = document.getElementById('langBtn');

  // 颜色映射
  const COLORS = {
    yellow: '#FFEB3B',
    green: '#4CAF50',
    blue: '#2196F3',
    pink: '#E91E63'
  };

  // 当前语言
  let currentLang = 'en';

  // 加载语言
  async function loadLanguage() {
    currentLang = await window.LuminaI18n.getLanguage();
    await updateUI();
  }

  // 更新UI文本
  async function updateUI() {
    try {
      // 更新搜索框
      searchInput.placeholder = await window.LuminaI18n.t('popup.searchPlaceholder', currentLang);
      
      // 更新空状态
      const emptyStateText = emptyState.querySelector('p[data-i18n="popup.emptyState"]');
      const emptyHintText = emptyState.querySelector('p[data-i18n="popup.emptyHint"]');
      if (emptyStateText) {
        emptyStateText.textContent = await window.LuminaI18n.t('popup.emptyState', currentLang);
      }
      if (emptyHintText) {
        emptyHintText.textContent = await window.LuminaI18n.t('popup.emptyHint', currentLang);
      }
      
      // 更新按钮标题
      if (settingsBtn) {
        settingsBtn.title = await window.LuminaI18n.t('popup.settings', currentLang);
      }
      if (langBtn) {
        langBtn.title = currentLang === 'en' ? '中文' : 'English';
      }
      
      // 更新统计（需要重新渲染）
      await renderHighlights();
    } catch (e) {
      console.error('[Lumina] Failed to update UI:', e);
    }
  }

  // 切换语言
  async function toggleLanguage() {
    currentLang = currentLang === 'en' ? 'zh' : 'en';
    await window.LuminaI18n.setLanguage(currentLang);
    await updateUI();
  }

  // 加载数据
  let allHighlights = {};
  
  async function loadHighlights() {
    try {
      allHighlights = await window.LuminaStorage.getAllHighlights();
      console.log('[Lumina] Loaded highlights:', Object.keys(allHighlights).length, 'URLs');
      const totalCount = Object.values(allHighlights).reduce((sum, arr) => sum + arr.length, 0);
      console.log('[Lumina] Total highlights:', totalCount);
      await renderHighlights();
    } catch (e) {
      console.error('[Lumina] Failed to load highlights:', e);
    }
  }

  // 渲染高亮列表
  async function renderHighlights(searchTerm = '') {
    // 清空列表
    highlightList.innerHTML = '';
    
    // 按域名分组
    const grouped = groupByDomain(allHighlights, searchTerm);
    console.log('[Lumina] Grouped highlights:', Object.keys(grouped).length, 'domains');
    
    // 统计总数
    let totalCount = 0;
    
    if (Object.keys(grouped).length === 0) {
      highlightList.appendChild(emptyState);
      statsText.textContent = await window.LuminaI18n.tf('popup.stats', { count: 0 }, currentLang);
      console.log('[Lumina] No highlights to display');
      return;
    }

    // 渲染域名组
    for (const [domain, paths] of Object.entries(grouped)) {
      const domainEl = await createDomainGroup(domain, paths);
      highlightList.appendChild(domainEl);
      
      // 统计
      for (const highlights of Object.values(paths)) {
        totalCount += highlights.length;
      }
    }

    statsText.textContent = await window.LuminaI18n.tf('popup.stats', { count: totalCount }, currentLang);
  }

  // 按域名分组
  function groupByDomain(data, searchTerm = '') {
    const grouped = {};
    
    if (!data || typeof data !== 'object') {
      console.warn('[Lumina] Invalid highlights data:', data);
      return grouped;
    }
    
    for (const [url, highlights] of Object.entries(data)) {
      if (!Array.isArray(highlights)) {
        console.warn('[Lumina] Invalid highlights array for URL:', url, highlights);
        continue;
      }
      
      // 过滤搜索
      let filtered = highlights;
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filtered = highlights.filter(h => 
          h && h.text && h.text.toLowerCase().includes(term)
        );
      }
      
      if (filtered.length === 0) continue;
      
      try {
        const urlObj = new URL(url);
        const domain = urlObj.hostname;
        const path = urlObj.pathname + urlObj.hash;
        
        if (!grouped[domain]) {
          grouped[domain] = {};
        }
        
        if (!grouped[domain][path]) {
          grouped[domain][path] = [];
        }
        
        // 添加URL信息
        filtered.forEach(h => {
          if (h && h.text) {
            grouped[domain][path].push({ ...h, url });
          }
        });
      } catch (e) {
        console.warn('[Lumina] Failed to parse URL:', url, e);
      }
    }
    
    return grouped;
  }

  // 创建域名组
  async function createDomainGroup(domain, paths) {
    const group = document.createElement('div');
    group.className = 'domain-group';
    
    // 计算总数
    let count = 0;
    for (const highlights of Object.values(paths)) {
      count += highlights.length;
    }
    
    // 域名头
    const header = document.createElement('div');
    header.className = 'domain-header';
    header.innerHTML = `
      <span class="domain-toggle">▼</span>
      <span class="domain-icon">🌐</span>
      <span class="domain-name">${domain}</span>
      <span class="domain-count">${count}</span>
    `;
    
    // 路径容器
    const pathsContainer = document.createElement('div');
    pathsContainer.className = 'paths-container';
    
    for (const [path, highlights] of Object.entries(paths)) {
      const pathEl = await createPathGroup(path, highlights);
      pathsContainer.appendChild(pathEl);
    }
    
    // 折叠功能
    const toggle = header.querySelector('.domain-toggle');
    header.addEventListener('click', () => {
      const isCollapsed = toggle.classList.toggle('collapsed');
      pathsContainer.classList.toggle('hidden', isCollapsed);
    });
    
    group.appendChild(header);
    group.appendChild(pathsContainer);
    
    return group;
  }

  // 创建路径组
  async function createPathGroup(path, highlights) {
    const group = document.createElement('div');
    group.className = 'path-group';
    
    // 路径头
    const header = document.createElement('div');
    header.className = 'path-header';
    
    // 格式化路径显示
    const displayPath = formatPath(path);
    
    header.innerHTML = `
      <span class="path-toggle">▼</span>
      <span class="path-name" title="${path}">${displayPath}</span>
      <span class="path-count">${highlights.length}</span>
    `;
    
    // 高亮项容器
    const itemsContainer = document.createElement('div');
    itemsContainer.className = 'highlight-items';
    
    for (const highlight of highlights) {
      const item = await createHighlightItem(highlight);
      itemsContainer.appendChild(item);
    }
    
    // 折叠功能
    const toggle = header.querySelector('.path-toggle');
    header.addEventListener('click', () => {
      const isCollapsed = toggle.classList.toggle('collapsed');
      itemsContainer.classList.toggle('hidden', isCollapsed);
    });
    
    group.appendChild(header);
    group.appendChild(itemsContainer);
    
    return group;
  }

  // 格式化路径
  function formatPath(path) {
    // 解码URL
    try {
      path = decodeURIComponent(path);
    } catch (e) {}
    
    // 如果路径太长，截断
    if (path.length > 40) {
      return path.substring(0, 37) + '...';
    }
    
    return path || '/';
  }

  // 创建高亮项
  async function createHighlightItem(highlight) {
    const item = document.createElement('div');
    item.className = 'highlight-item';
    item.dataset.id = highlight.id;
    item.dataset.url = highlight.url;
    
    const color = COLORS[highlight.color] || COLORS.yellow;
    
    const deleteText = await window.LuminaI18n.t('popup.delete', currentLang);
    item.innerHTML = `
      <span class="highlight-color" style="background-color: ${color}"></span>
      <span class="highlight-text">${escapeHtml(highlight.text)}</span>
      <button class="highlight-delete" title="${deleteText}">🗑️</button>
    `;
    
    // 点击跳转
    item.addEventListener('click', (e) => {
      if (e.target.classList.contains('highlight-delete')) return;
      
      chrome.tabs.create({ url: highlight.url });
    });
    
    // 删除
    item.querySelector('.highlight-delete').addEventListener('click', async (e) => {
      e.stopPropagation();
      
      await window.LuminaStorage.deleteHighlight(highlight.url, highlight.id);
      await loadHighlights();
    });
    
    return item;
  }

  // HTML转义
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 搜索功能
  searchInput.addEventListener('input', async (e) => {
    await renderHighlights(e.target.value);
  });

  // 设置按钮
  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
  }

  // 语言切换按钮
  if (langBtn) {
    langBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      await toggleLanguage();
    });
  }

  // 初始加载
  try {
    // 检查必要的模块是否加载
    if (!window.LuminaStorage) {
      console.error('[Lumina] LuminaStorage not found!');
      return;
    }
    if (!window.LuminaI18n) {
      console.error('[Lumina] LuminaI18n not found!');
      // 即使i18n失败，也尝试加载高亮
      await loadHighlights();
      return;
    }
    
    console.log('[Lumina] Initializing popup...');
    await loadLanguage();
    await loadHighlights();
    console.log('[Lumina] Popup initialized');
  } catch (e) {
    console.error('[Lumina] Initialization failed:', e);
    // 即使i18n失败，也尝试加载高亮
    if (window.LuminaStorage) {
      await loadHighlights();
    }
  }
});

