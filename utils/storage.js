/**
 * Lumina v2 - 存储模块
 * 简化版，只提供核心存储功能
 */

window.LuminaStorage = {
  /**
   * 规范化URL（去除query参数，保留hash用于SPA）
   */
  normalizeURL(url) {
    try {
      const urlObj = new URL(url);
      urlObj.search = '';
      return urlObj.href;
    } catch (e) {
      return url;
    }
  },

  /**
   * 获取所有高亮数据
   */
  async getAllHighlights() {
    const result = await chrome.storage.local.get('highlights');
    return result.highlights || {};
  },

  /**
   * 获取指定URL的高亮
   */
  async getHighlightsByURL(url) {
    const normalizedURL = this.normalizeURL(url);
    const all = await this.getAllHighlights();
    return all[normalizedURL] || [];
  },

  /**
   * 保存高亮
   */
  async saveHighlight(url, highlight) {
    const normalizedURL = this.normalizeURL(url);
    const all = await this.getAllHighlights();
    
    if (!all[normalizedURL]) {
      all[normalizedURL] = [];
    }
    
    // 生成ID和时间戳
    if (!highlight.id) {
      highlight.id = `hl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    if (!highlight.createdAt) {
      highlight.createdAt = new Date().toISOString();
    }
    
    all[normalizedURL].push(highlight);
    await chrome.storage.local.set({ highlights: all });
    
    return highlight.id;
  },

  /**
   * 更新高亮
   */
  async updateHighlight(url, highlightId, updates) {
    const normalizedURL = this.normalizeURL(url);
    const all = await this.getAllHighlights();
    
    if (!all[normalizedURL]) return false;
    
    const index = all[normalizedURL].findIndex(h => h.id === highlightId);
    if (index === -1) return false;
    
    all[normalizedURL][index] = { ...all[normalizedURL][index], ...updates };
    await chrome.storage.local.set({ highlights: all });
    
    return true;
  },

  /**
   * 删除高亮
   */
  async deleteHighlight(url, highlightId) {
    const normalizedURL = this.normalizeURL(url);
    const all = await this.getAllHighlights();
    
    if (!all[normalizedURL]) return false;
    
    all[normalizedURL] = all[normalizedURL].filter(h => h.id !== highlightId);
    
    if (all[normalizedURL].length === 0) {
      delete all[normalizedURL];
    }
    
    await chrome.storage.local.set({ highlights: all });
    return true;
  },

  /**
   * 获取设置
   */
  async getSettings() {
    const result = await chrome.storage.local.get('settings');
    return result.settings || {
      defaultColor: 'yellow'
    };
  },

  /**
   * 保存设置
   */
  async saveSettings(settings) {
    await chrome.storage.local.set({ settings });
  }
};

