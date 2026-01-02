/**
 * Background Service Worker
 * 处理消息传递和数据同步
 */

// 加载存储工具（background可以使用import）
import('../src/utils/storage.js').then(module => {
  window.LuminaStorage = module;
});

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'highlight_created') {
    // 高亮创建时，可以更新badge等
    updateBadge(message.url);
  }
  
  return true; // 保持消息通道开放
});

/**
 * 更新扩展图标badge
 */
async function updateBadge(url) {
  try {
    // 动态导入存储模块
    const storage = await import('../src/utils/storage.js');
    const highlights = await storage.getAllHighlights();
    const count = Object.values(highlights).reduce((sum, arr) => sum + arr.length, 0);
    
    if (count > 0) {
      chrome.action.setBadgeText({ text: count.toString() });
      chrome.action.setBadgeBackgroundColor({ color: '#2196F3' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  } catch (e) {
    console.error('更新badge失败:', e);
  }
}

// 初始化时更新badge
chrome.runtime.onInstalled.addListener(() => {
  updateBadge();
});


