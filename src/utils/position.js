/**
 * 文本位置定位工具
 * 用于精确定位和恢复高亮文本的位置
 */

window.LuminaPosition = window.LuminaPosition || {};

/**
 * 获取节点的XPath
 * @param {Node} node - DOM节点
 * @returns {string} XPath路径
 */
window.LuminaPosition.getXPath = function(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return window.LuminaPosition.getXPath(node.parentNode);
  }
  
  if (node.nodeType === Node.DOCUMENT_NODE) {
    return '/';
  }
  
  const parts = [];
  let current = node;
  
  while (current && current.nodeType !== Node.DOCUMENT_NODE) {
    let index = 1;
    let sibling = current.previousSibling;
    
    while (sibling) {
      if (sibling.nodeName === current.nodeName) {
        index++;
      }
      sibling = sibling.previousSibling;
    }
    
    const tagName = current.nodeName.toLowerCase();
    const prefix = current.prefix ? current.prefix + ':' : '';
    parts.unshift(`${prefix}${tagName}[${index}]`);
    
    current = current.parentNode;
  }
  
  return '/' + parts.join('/');
}

/**
 * 通过XPath获取节点
 * @param {string} xpath - XPath路径
 * @returns {Node|null} DOM节点
 */
window.LuminaPosition.getNodeByXPath = function(xpath) {
  try {
    const result = document.evaluate(
      xpath,
      document,
      null,
      XPathResult.FIRST_ORDERED_NODE_TYPE,
      null
    );
    return result.singleNodeValue;
  } catch (e) {
    console.error('XPath解析失败:', e);
    return null;
  }
}

/**
 * 获取文本选择的位置信息
 * @param {Selection} selection - 文本选择对象
 * @returns {Object|null} 位置信息对象
 */
window.LuminaPosition.getTextPosition = function(selection) {
  if (selection.rangeCount === 0) {
    return null;
  }
  
  const range = selection.getRangeAt(0);
  const startContainer = range.startContainer;
  const endContainer = range.endContainer;
  
  // 获取文本节点的父元素XPath
  const startElement = startContainer.nodeType === Node.TEXT_NODE 
    ? startContainer.parentNode 
    : startContainer;
  const endElement = endContainer.nodeType === Node.TEXT_NODE 
    ? endContainer.parentNode 
    : endContainer;
  
  return {
    xpath: window.LuminaPosition.getXPath(startElement),
    startOffset: range.startOffset,
    endOffset: range.endOffset,
    startContainerXPath: window.LuminaPosition.getXPath(startContainer),
    endContainerXPath: window.LuminaPosition.getXPath(endContainer),
    text: range.toString()
  };
}

/**
 * 通过位置信息恢复Range对象
 * @param {Object} position - 位置信息对象
 * @returns {Range|null} Range对象
 */
window.LuminaPosition.restoreRange = function(position) {
  try {
    const startElement = window.LuminaPosition.getNodeByXPath(position.startContainerXPath);
    const endElement = window.LuminaPosition.getNodeByXPath(position.endContainerXPath);
    
    if (!startElement || !endElement) {
      // 尝试使用元素XPath
      const element = window.LuminaPosition.getNodeByXPath(position.xpath);
      if (!element) {
        return null;
      }
      
      // 在元素中查找文本
      const textNode = window.LuminaPosition._findTextNodeInElement(element, position.startOffset, position.endOffset);
      if (!textNode) {
        return null;
      }
      
      const range = document.createRange();
      range.setStart(textNode, position.startOffset);
      range.setEnd(textNode, position.endOffset);
      return range;
    }
    
    const range = document.createRange();
    
    // 如果是文本节点
    if (startElement.nodeType === Node.TEXT_NODE) {
      range.setStart(startElement, position.startOffset);
    } else {
      // 如果是元素节点，查找其中的文本节点
      const startTextNode = window.LuminaPosition._findTextNodeInElement(startElement, position.startOffset);
      if (!startTextNode) return null;
      range.setStart(startTextNode, position.startOffset);
    }
    
    if (endElement.nodeType === Node.TEXT_NODE) {
      range.setEnd(endElement, position.endOffset);
    } else {
      const endTextNode = window.LuminaPosition._findTextNodeInElement(endElement, position.endOffset);
      if (!endTextNode) return null;
      range.setEnd(endTextNode, position.endOffset);
    }
    
    return range;
  } catch (e) {
    console.error('恢复Range失败:', e);
    return null;
  }
}

/**
 * 在元素中查找文本节点（内部辅助函数）
 * @param {Node} element - 元素节点
 * @param {number} startOffset - 起始偏移量
 * @param {number} endOffset - 结束偏移量（可选）
 * @returns {Node|null} 文本节点
 */
window.LuminaPosition._findTextNodeInElement = function(element, startOffset, endOffset) {
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    null
  );
  
  let currentOffset = 0;
  let startNode = null;
  let endNode = null;
  
  let node;
  while (node = walker.nextNode()) {
    const nodeLength = node.textContent.length;
    
    if (startNode === null && currentOffset + nodeLength >= startOffset) {
      startNode = node;
    }
    
    if (endOffset !== undefined && currentOffset + nodeLength >= endOffset) {
      endNode = node;
      break;
    }
    
    currentOffset += nodeLength;
  }
  
  return endOffset !== undefined ? (startNode === endNode ? startNode : null) : startNode;
}


