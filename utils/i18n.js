/**
 * Lumina - Internationalization Module
 * Supports Chinese and English
 */

(function() {
  'use strict';

  const translations = {
    en: {
      // Popup
      popup: {
        title: 'Lumina',
        searchPlaceholder: '🔍 Search highlights...',
        emptyState: 'No highlights yet',
        emptyHint: 'Select text on a webpage to start marking',
        stats: 'Total {count} highlights',
        settings: 'Settings',
        delete: 'Delete',
        color: 'Color',
        noHighlights: 'No highlights found'
      },
      // Options
      options: {
        title: 'Lumina Settings',
        defaultColor: 'Default Color',
        defaultColorHint: 'Default color for new highlights',
        pageRules: 'Page Rules',
        pageRulesHint: 'Control which pages allow highlighting',
        modeAll: 'All Pages',
        modeAllDesc: 'Enable highlighting on all web pages',
        modeSelective: 'Selective',
        modeSelectiveDesc: 'Control via allow/block lists',
        modeNone: 'Disable All',
        modeNoneDesc: 'Turn off highlighting feature',
        allowList: 'Allowed URLs',
        allowListHint: 'URLs that allow highlighting (prefix matching)',
        blockList: 'Blocked URLs',
        blockListHint: 'URLs that block highlighting (prefix matching, higher priority)',
        addUrl: 'Add URL',
        removeUrl: 'Remove',
        clearData: 'Clear All Data',
        clearDataHint: 'Permanently delete all highlights and settings',
        clearDataConfirm: 'Are you sure? This action cannot be undone.',
        saved: 'Settings saved',
        language: 'Language',
        languageHint: 'Choose interface language',
        noRules: 'No rules',
        dataCleared: 'Data cleared'
      },
      // Content
      content: {
        color: 'Color',
        delete: '🗑️ Delete',
        cancel: 'Cancel'
      }
    },
    zh: {
      // Popup
      popup: {
        title: 'Lumina',
        searchPlaceholder: '🔍 搜索高亮...',
        emptyState: '还没有高亮',
        emptyHint: '选择网页上的文本开始标记',
        stats: '共 {count} 个高亮',
        settings: '设置',
        delete: '删除',
        color: '颜色',
        noHighlights: '未找到高亮'
      },
      // Options
      options: {
        title: 'Lumina 设置',
        defaultColor: '默认颜色',
        defaultColorHint: '新建高亮的默认颜色',
        pageRules: '页面规则',
        pageRulesHint: '控制哪些页面允许高亮',
        modeAll: '全部页面',
        modeAllDesc: '在所有网页启用高亮',
        modeSelective: '选择性',
        modeSelectiveDesc: '通过允许/禁止列表控制',
        modeNone: '全部禁用',
        modeNoneDesc: '关闭高亮功能',
        allowList: '允许的 URL',
        allowListHint: '允许高亮的 URL（前缀匹配）',
        blockList: '禁止的 URL',
        blockListHint: '禁止高亮的 URL（前缀匹配，优先级更高）',
        addUrl: '添加 URL',
        removeUrl: '删除',
        clearData: '清除所有数据',
        clearDataHint: '永久删除所有高亮和设置',
        clearDataConfirm: '确定吗？此操作无法撤销。',
        saved: '设置已保存',
        language: '语言',
        languageHint: '选择界面语言',
        noRules: '暂无规则',
        dataCleared: '数据已清除'
      },
      // Content
      content: {
        color: '颜色',
        delete: '🗑️ 删除',
        cancel: '取消'
      }
    }
  };

  // Default language
  const DEFAULT_LANG = 'en';

  /**
   * Get current language from storage
   */
  async function getLanguage() {
    try {
      const result = await chrome.storage.local.get('settings');
      const settings = result.settings || {};
      return settings.language || DEFAULT_LANG;
    } catch (e) {
      return DEFAULT_LANG;
    }
  }

  /**
   * Save language preference
   */
  async function setLanguage(lang) {
    try {
      const result = await chrome.storage.local.get('settings');
      const settings = result.settings || {};
      settings.language = lang;
      await chrome.storage.local.set({ settings });
    } catch (e) {
      console.error('[Lumina] Failed to save language:', e);
    }
  }

  /**
   * Get translation
   */
  async function t(key, lang = null) {
    const currentLang = lang || await getLanguage();
    const keys = key.split('.');
    let value = translations[currentLang];
    
    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k];
      } else {
        return key; // Return key if translation not found
      }
    }
    
    return value || key;
  }

  /**
   * Get translation synchronously (requires lang parameter)
   */
  function tSync(key, lang) {
    const keys = key.split('.');
    let value = translations[lang] || translations[DEFAULT_LANG];
    
    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k];
      } else {
        return key;
      }
    }
    
    return value || key;
  }

  /**
   * Format translation with variables
   */
  async function tf(key, vars = {}, lang = null) {
    let text = await t(key, lang);
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, v);
    }
    return text;
  }

  /**
   * Format translation synchronously
   */
  function tfSync(key, vars = {}, lang) {
    let text = tSync(key, lang);
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, v);
    }
    return text;
  }

  // Export to global namespace
  window.LuminaI18n = {
    getLanguage,
    setLanguage,
    t,
    tSync,
    tf,
    tfSync,
    DEFAULT_LANG,
    translations
  };
})();

