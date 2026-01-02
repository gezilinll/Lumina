/**
 * Chrome Storage API 封装
 * 提供统一的数据存储和读取接口
 */

// 使用全局命名空间避免冲突
window.LuminaStorage = window.LuminaStorage || {};

/**
 * 规范化URL（保留Hash，去除Query参数）
 * @param {string} url - 原始URL
 * @returns {string} 规范化后的URL
 */
window.LuminaStorage.normalizeURL = function(url) {
  try {
    const urlObj = new URL(url);
    // 去除Query参数，但保留Hash（SPA应用需要）
    urlObj.search = '';
    return urlObj.href;
  } catch (e) {
    // 如果URL解析失败，返回原URL
    return url;
  }
}

/**
 * 获取所有高亮数据
 * @returns {Promise<Object>} 高亮数据对象 { [url]: Highlight[] }
 */
window.LuminaStorage.getAllHighlights = async function() {
  const result = await chrome.storage.local.get('highlights');
  return result.highlights || {};
}

/**
 * 获取指定URL的高亮数据
 * @param {string} url - 页面URL
 * @returns {Promise<Array>} 该页面的高亮数组
 */
window.LuminaStorage.getHighlightsByURL = async function(url) {
  const normalizedURL = window.LuminaStorage.normalizeURL(url);
  const highlights = await window.LuminaStorage.getAllHighlights();
  return highlights[normalizedURL] || [];
}

/**
 * 保存高亮数据
 * @param {string} url - 页面URL
 * @param {Object} highlight - 高亮对象
 * @returns {Promise<void>}
 */
window.LuminaStorage.saveHighlight = async function(url, highlight) {
  const normalizedURL = window.LuminaStorage.normalizeURL(url);
  const highlights = await window.LuminaStorage.getAllHighlights();
  
  if (!highlights[normalizedURL]) {
    highlights[normalizedURL] = [];
  }
  
  // 生成唯一ID
  if (!highlight.id) {
    highlight.id = `hl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // 添加时间戳
  if (!highlight.timestamp) {
    highlight.timestamp = new Date().toISOString();
  }
  
  highlights[normalizedURL].push(highlight);
  
  await chrome.storage.local.set({ highlights });
  return highlight.id;
}

/**
 * 更新高亮数据
 * @param {string} url - 页面URL
 * @param {string} highlightId - 高亮ID
 * @param {Object} updates - 要更新的字段
 * @returns {Promise<boolean>} 是否更新成功
 */
window.LuminaStorage.updateHighlight = async function(url, highlightId, updates) {
  const normalizedURL = window.LuminaStorage.normalizeURL(url);
  const highlights = await window.LuminaStorage.getAllHighlights();
  
  if (!highlights[normalizedURL]) {
    return false;
  }
  
  const index = highlights[normalizedURL].findIndex(h => h.id === highlightId);
  if (index === -1) {
    return false;
  }
  
  highlights[normalizedURL][index] = {
    ...highlights[normalizedURL][index],
    ...updates
  };
  
  await chrome.storage.local.set({ highlights });
  return true;
}

/**
 * 删除高亮数据
 * @param {string} url - 页面URL
 * @param {string} highlightId - 高亮ID
 * @returns {Promise<boolean>} 是否删除成功
 */
window.LuminaStorage.deleteHighlight = async function(url, highlightId) {
  const normalizedURL = window.LuminaStorage.normalizeURL(url);
  const highlights = await window.LuminaStorage.getAllHighlights();
  
  if (!highlights[normalizedURL]) {
    return false;
  }
  
  const filtered = highlights[normalizedURL].filter(h => h.id !== highlightId);
  
  if (filtered.length === 0) {
    // 如果没有高亮了，删除该URL的键
    delete highlights[normalizedURL];
  } else {
    highlights[normalizedURL] = filtered;
  }
  
  await chrome.storage.local.set({ highlights });
  return true;
}

/**
 * 获取设置
 * @returns {Promise<Object>} 设置对象
 */
window.LuminaStorage.getSettings = async function() {
  const result = await chrome.storage.local.get('settings');
  return result.settings || {
    defaultColor: 'yellow',
    autoHighlight: true,
    theme: 'light',
    viewMode: 'tree'
  };
}

/**
 * 保存设置
 * @param {Object} settings - 设置对象
 * @returns {Promise<void>}
 */
window.LuminaStorage.saveSettings = async function(settings) {
  const currentSettings = await window.LuminaStorage.getSettings();
  await chrome.storage.local.set({
    settings: { ...currentSettings, ...settings }
  });
}

/**
 * 导出所有数据
 * @returns {Promise<string>} JSON字符串
 */
window.LuminaStorage.exportData = async function() {
  const highlights = await window.LuminaStorage.getAllHighlights();
  const settings = await window.LuminaStorage.getSettings();
  
  return JSON.stringify({
    highlights,
    settings,
    version: '1.0.0',
    exportDate: new Date().toISOString()
  }, null, 2);
}

/**
 * 导入数据
 * @param {string} jsonString - JSON字符串
 * @returns {Promise<boolean>} 是否导入成功
 */
window.LuminaStorage.importData = async function(jsonString) {
  try {
    const data = JSON.parse(jsonString);
    
    if (data.highlights) {
      await chrome.storage.local.set({ highlights: data.highlights });
    }
    
    if (data.settings) {
      await chrome.storage.local.set({ settings: data.settings });
    }
    
    return true;
  } catch (e) {
    console.error('导入数据失败:', e);
    return false;
  }
}

/**
 * 清除所有数据
 * @returns {Promise<void>}
 */
window.LuminaStorage.clearAllData = async function() {
  await chrome.storage.local.clear();
}


