/**
 * Lumina v2 - 高亮核心模块
 * 使用分段包装法，支持跨节点高亮
 */

window.LuminaHighlight = {
  // 高亮颜色
  COLORS: {
    yellow: '#FFEB3B',
    green: '#4CAF50',
    blue: '#2196F3',
    pink: '#E91E63'
  },

  /**
   * 获取Range内的所有文本节点
   */
  getTextNodesInRange(range) {
    const textNodes = [];
    
    // 获取公共祖先
    const ancestor = range.commonAncestorContainer;
    const root = ancestor.nodeType === Node.TEXT_NODE 
      ? ancestor.parentNode 
      : ancestor;
    
    // 遍历所有文本节点
    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      null
    );
    
    let node;
    while (node = walker.nextNode()) {
      // 检查节点是否与Range相交
      if (range.intersectsNode(node)) {
        // 确保节点内容不为空
        if (node.textContent.trim().length > 0 || 
            (node === range.startContainer || node === range.endContainer)) {
          textNodes.push(node);
        }
      }
    }
    
    return textNodes;
  },

  /**
   * 包装单个文本节点
   */
  wrapTextNode(textNode, range, color, highlightId) {
    // 计算需要高亮的范围
    let startOffset = 0;
    let endOffset = textNode.length;
    
    if (textNode === range.startContainer) {
      startOffset = range.startOffset;
    }
    if (textNode === range.endContainer) {
      endOffset = range.endOffset;
    }
    
    // 验证范围有效性
    if (startOffset >= endOffset || startOffset >= textNode.length) {
      return null;
    }
    
    // 确保endOffset不超过文本长度
    endOffset = Math.min(endOffset, textNode.length);
    
    const parent = textNode.parentNode;
    if (!parent) return null;
    
    // 检查父元素是否已是高亮（避免嵌套）
    if (parent.closest && parent.closest('.lumina-highlight')) {
      return null;
    }
    
    try {
      // 分割文本节点（从后往前，避免偏移量变化）
      let targetNode = textNode;
      
      if (endOffset < textNode.length) {
        textNode.splitText(endOffset);
      }
      
      if (startOffset > 0) {
        targetNode = textNode.splitText(startOffset);
      }
      
      // 创建高亮span
      const span = document.createElement('span');
      span.className = 'lumina-highlight';
      span.dataset.highlightId = highlightId;
      span.dataset.color = color;
      span.style.backgroundColor = this.COLORS[color] || this.COLORS.yellow;
      span.textContent = targetNode.textContent;
      
      // 替换文本节点
      parent.replaceChild(span, targetNode);
      
      return span;
    } catch (e) {
      console.error('[Lumina] 包装文本节点失败:', e);
      return null;
    }
  },

  /**
   * 创建高亮
   */
  create(range, color) {
    const highlightId = `hl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const textNodes = this.getTextNodesInRange(range);
    
    if (textNodes.length === 0) {
      console.warn('[Lumina] 没有找到文本节点');
      return null;
    }
    
    const spans = [];
    
    // 逆序处理，避免DOM变化影响后续节点的偏移量
    for (let i = textNodes.length - 1; i >= 0; i--) {
      const span = this.wrapTextNode(textNodes[i], range, color, highlightId);
      if (span) {
        spans.unshift(span); // 保持正序
      }
    }
    
    if (spans.length === 0) {
      console.warn('[Lumina] 没有创建任何高亮span');
      return null;
    }
    
    // 获取完整的高亮文本
    const text = spans.map(s => s.textContent).join('');
    
    // 获取上下文
    const context = this.getContext(spans[0], spans[spans.length - 1]);
    
    return {
      id: highlightId,
      text: text,
      color: color,
      context: context,
      spans: spans
    };
  },

  /**
   * 获取上下文（前后10个字符）
   */
  getContext(firstSpan, lastSpan) {
    let prefix = '';
    let suffix = '';
    
    try {
      // 获取前缀
      const prevNode = firstSpan.previousSibling;
      if (prevNode) {
        const text = prevNode.textContent || '';
        prefix = text.slice(-10);
      }
      
      // 获取后缀
      const nextNode = lastSpan.nextSibling;
      if (nextNode) {
        const text = nextNode.textContent || '';
        suffix = text.slice(0, 10);
      }
    } catch (e) {
      // 忽略错误
    }
    
    return { prefix, suffix };
  },

  /**
   * 删除高亮
   */
  remove(highlightId) {
    const spans = document.querySelectorAll(`[data-highlight-id="${highlightId}"]`);
    
    if (spans.length === 0) {
      return false;
    }
    
    spans.forEach(span => {
      const textNode = document.createTextNode(span.textContent);
      if (span.parentNode) {
        span.parentNode.replaceChild(textNode, span);
      }
    });
    
    // 合并相邻文本节点
    document.body.normalize();
    
    return true;
  },

  /**
   * 更改高亮颜色
   */
  changeColor(highlightId, newColor) {
    const spans = document.querySelectorAll(`[data-highlight-id="${highlightId}"]`);
    
    spans.forEach(span => {
      span.dataset.color = newColor;
      span.style.backgroundColor = this.COLORS[newColor] || this.COLORS.yellow;
    });
    
    return spans.length > 0;
  },

  /**
   * 检测重叠的高亮
   */
  getOverlappingHighlights(range) {
    const overlapping = new Set();
    const textNodes = this.getTextNodesInRange(range);
    
    textNodes.forEach(node => {
      const parent = node.parentNode;
      if (parent && parent.classList && parent.classList.contains('lumina-highlight')) {
        overlapping.add(parent.dataset.highlightId);
      }
    });
    
    return Array.from(overlapping);
  },

  /**
   * 恢复高亮（根据保存的数据）
   */
  restore(highlight) {
    const { text, color, context, id } = highlight;
    
    if (!text) return false;
    
    // 在页面中搜索匹配的文本
    const range = this.findTextInPage(text, context);
    
    if (!range) {
      console.warn('[Lumina] 无法找到文本:', text.substring(0, 30) + '...');
      return false;
    }
    
    // 使用保存的ID创建高亮
    const textNodes = this.getTextNodesInRange(range);
    
    for (let i = textNodes.length - 1; i >= 0; i--) {
      this.wrapTextNode(textNodes[i], range, color, id);
    }
    
    return true;
  },

  /**
   * 在页面中查找文本
   */
  findTextInPage(searchText, context) {
    const bodyText = document.body.textContent;
    
    // 先尝试精确匹配（带上下文）
    if (context && context.prefix && context.suffix) {
      const fullPattern = context.prefix + searchText + context.suffix;
      let index = bodyText.indexOf(fullPattern);
      if (index !== -1) {
        index += context.prefix.length;
        return this.createRangeFromTextIndex(index, searchText.length);
      }
    }
    
    // 尝试只匹配前缀
    if (context && context.prefix) {
      const prefixPattern = context.prefix + searchText;
      let index = bodyText.indexOf(prefixPattern);
      if (index !== -1) {
        index += context.prefix.length;
        return this.createRangeFromTextIndex(index, searchText.length);
      }
    }
    
    // 回退到简单文本匹配
    const index = bodyText.indexOf(searchText);
    if (index !== -1) {
      return this.createRangeFromTextIndex(index, searchText.length);
    }
    
    return null;
  },

  /**
   * 根据文本索引创建Range
   */
  createRangeFromTextIndex(startIndex, length) {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null
    );
    
    let currentIndex = 0;
    let startNode = null;
    let startOffset = 0;
    let endNode = null;
    let endOffset = 0;
    
    let node;
    while (node = walker.nextNode()) {
      const nodeLength = node.textContent.length;
      const nodeEnd = currentIndex + nodeLength;
      
      // 找到起始节点
      if (!startNode && nodeEnd > startIndex) {
        startNode = node;
        startOffset = startIndex - currentIndex;
      }
      
      // 找到结束节点
      if (startNode && nodeEnd >= startIndex + length) {
        endNode = node;
        endOffset = startIndex + length - currentIndex;
        break;
      }
      
      currentIndex = nodeEnd;
    }
    
    if (startNode && endNode) {
      try {
        const range = document.createRange();
        range.setStart(startNode, Math.min(startOffset, startNode.length));
        range.setEnd(endNode, Math.min(endOffset, endNode.length));
        return range;
      } catch (e) {
        console.error('[Lumina] 创建Range失败:', e);
      }
    }
    
    return null;
  }
};

