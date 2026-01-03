/**
 * Lumina v2 - 后台脚本
 */

// 监听安装事件
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[Lumina] 插件已安装');
  } else if (details.reason === 'update') {
    console.log('[Lumina] 插件已更新到版本:', chrome.runtime.getManifest().version);
  }
});

// 监听来自内容脚本的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'getHighlights') {
    // 获取高亮数据
    chrome.storage.local.get('highlights', (result) => {
      sendResponse(result.highlights || {});
    });
    return true; // 异步响应
  }
  
  if (message.type === 'updateBadge') {
    // 更新徽章
    const count = message.count;
    if (count > 0) {
      chrome.action.setBadgeText({ text: count.toString(), tabId: sender.tab.id });
      chrome.action.setBadgeBackgroundColor({ color: '#667eea' });
    } else {
      chrome.action.setBadgeText({ text: '', tabId: sender.tab.id });
    }
    sendResponse({ success: true });
    return true;
  }
});

