/**
 * URL处理工具
 */

window.LuminaURL = window.LuminaURL || {};

/**
 * 从Hash路由中提取标题
 * @param {string} url - 完整URL
 * @returns {string} 提取的标题，如果没有则返回URL
 */
window.LuminaURL.extractTitleFromURL = function(url) {
  try {
    const urlObj = new URL(url);
    const hash = urlObj.hash;
    
    if (hash) {
      // 匹配 #/./chapter1/第一章 初识智能体 中的标题部分
      const match = hash.match(/\/([^/]+)$/);
      if (match) {
        return decodeURIComponent(match[1]);
      }
      
      // 尝试其他格式
      const parts = hash.split('/').filter(p => p && p !== '.' && p !== '#');
      if (parts.length > 0) {
        const lastPart = parts[parts.length - 1];
        return decodeURIComponent(lastPart);
      }
    }
    
    // 如果没有Hash，返回路径的最后一部分
    const pathParts = urlObj.pathname.split('/').filter(p => p);
    if (pathParts.length > 0) {
      return decodeURIComponent(pathParts[pathParts.length - 1]);
    }
    
    return urlObj.hostname;
  } catch (e) {
    return url;
  }
}

/**
 * 格式化URL用于显示
 * @param {string} url - 完整URL
 * @param {number} maxLength - 最大显示长度
 * @returns {string} 格式化后的URL
 */
window.LuminaURL.formatURLForDisplay = function(url, maxLength = 60) {
  try {
    const urlObj = new URL(url);
    const title = window.LuminaURL.extractTitleFromURL(url);
    const baseURL = `${urlObj.hostname}${urlObj.pathname}`;
    
    if (title && title !== urlObj.hostname) {
      const display = `${baseURL} → ${title}`;
      return display.length > maxLength 
        ? display.substring(0, maxLength - 3) + '...' 
        : display;
    }
    
    const fullURL = urlObj.href;
    return fullURL.length > maxLength 
      ? fullURL.substring(0, maxLength - 3) + '...' 
      : fullURL;
  } catch (e) {
    return url.length > maxLength 
      ? url.substring(0, maxLength - 3) + '...' 
      : url;
  }
}

/**
 * 按域名+路径分组URL
 * @param {string} url - 完整URL
 * @returns {string} 分组键（域名+路径）
 */
window.LuminaURL.getGroupKey = function(url) {
  try {
    const urlObj = new URL(url);
    return `${urlObj.hostname}${urlObj.pathname}`;
  } catch (e) {
    return url;
  }
}


