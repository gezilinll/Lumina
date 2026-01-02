/**
 * Content Script - 注入到网页中的脚本
 * 负责：文本选择检测、高亮创建、高亮渲染
 */

// 工具函数已通过manifest.json按顺序加载
const { getHighlightsByURL, saveHighlight, updateHighlight, deleteHighlight, normalizeURL } = window.LuminaStorage;
const { getTextPosition, restoreRange } = window.LuminaPosition;

// 高亮颜色配置
const HIGHLIGHT_COLORS = {
  yellow: '#FFEB3B',
  green: '#4CAF50',
  blue: '#2196F3',
  pink: '#E91E63'
};

class HighlightManager {
  constructor() {
    this.currentSelection = null;
    this.toolbar = null;
    this.highlights = new Map(); // 存储当前页面的高亮元素
    this.init();
  }

  async init() {
    // 等待页面加载完成
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.onPageLoad());
    } else {
      this.onPageLoad();
    }

    // 监听文本选择
    document.addEventListener('mouseup', (e) => this.handleTextSelection(e));
    
    // 监听Hash变化（SPA路由切换）
    window.addEventListener('hashchange', () => this.onPageLoad());
    
    // 监听DOM变化（动态内容加载）
    this.observeDOMChanges();
  }

  async onPageLoad() {
      const url = window.LuminaStorage.normalizeURL(window.location.href);
      const highlights = await window.LuminaStorage.getHighlightsByURL(url);
    
    // 延迟渲染，确保DOM完全加载
    setTimeout(() => {
      this.renderHighlights(highlights);
    }, 100);
  }

  observeDOMChanges() {
    const observer = new MutationObserver(() => {
      // 防抖处理
      clearTimeout(this.renderTimeout);
      this.renderTimeout = setTimeout(() => {
        this.onPageLoad();
      }, 300);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  handleTextSelection(e) {
    // 延迟一点点以确保selection已经完成
    setTimeout(() => {
      const selection = window.getSelection();
      const selectedText = selection.toString().trim();

      console.log('[Lumina] 文本选择:', selectedText.substring(0, 50));

      if (selectedText.length === 0) {
        this.hideToolbar();
        return;
      }

      // 检查是否点击在高亮区域内
      if (e.target.closest('.lumina-highlight')) {
        console.log('[Lumina] 点击在高亮区域内，跳过');
        return;
      }

      // 检查是否点击在工具栏内
      if (e.target.closest('.lumina-toolbar')) {
        console.log('[Lumina] 点击在工具栏内，跳过');
        return;
      }

      this.currentSelection = selection;
      this.showToolbar(e);
    }, 50);
  }

  showToolbar(e) {
    console.log('[Lumina] 显示工具栏');
    
    // 移除旧工具栏
    if (this.toolbar) {
      this.toolbar.remove();
      this.toolbar = null;
    }

    // 创建工具栏
    this.toolbar = document.createElement('div');
    this.toolbar.className = 'lumina-toolbar';
    this.toolbar.innerHTML = `
      <div class="lumina-toolbar-colors">
        <button class="lumina-color-btn" data-color="yellow" title="黄色" type="button"></button>
        <button class="lumina-color-btn" data-color="green" title="绿色" type="button"></button>
        <button class="lumina-color-btn" data-color="blue" title="蓝色" type="button"></button>
        <button class="lumina-color-btn" data-color="pink" title="粉色" type="button"></button>
      </div>
      <button class="lumina-toolbar-btn lumina-note-btn" title="添加备注" type="button">📝</button>
      <button class="lumina-toolbar-btn lumina-cancel-btn" title="取消" type="button">✕</button>
    `;

    // 定位工具栏
    const range = this.currentSelection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    // 确保工具栏在视窗内
    let top = rect.top + window.scrollY - 45;
    let left = rect.left + window.scrollX + rect.width / 2;
    
    // 如果超出屏幕顶部，显示在选择区域下方
    if (top < window.scrollY) {
      top = rect.bottom + window.scrollY + 5;
    }
    
    this.toolbar.style.position = 'absolute';
    this.toolbar.style.top = `${top}px`;
    this.toolbar.style.left = `${left}px`;
    this.toolbar.style.transform = 'translateX(-50%)';

    // 添加到body
    document.body.appendChild(this.toolbar);
    
    console.log('[Lumina] 工具栏已添加到DOM');

    // 绑定事件 - 使用事件委托
    this.toolbar.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const target = e.target;
      console.log('[Lumina] 工具栏点击:', target.className);
      
      // 颜色按钮
      if (target.classList.contains('lumina-color-btn')) {
        const color = target.dataset.color;
        console.log('[Lumina] 选择颜色:', color);
        this.createHighlight(color);
        return;
      }
      
      // 备注按钮
      if (target.classList.contains('lumina-note-btn')) {
        console.log('[Lumina] 点击备注按钮');
        this.showNoteDialog();
        return;
      }
      
      // 取消按钮
      if (target.classList.contains('lumina-cancel-btn')) {
        console.log('[Lumina] 点击取消按钮');
        this.hideToolbar();
        window.getSelection().removeAllRanges();
        return;
      }
    });

    // 防止工具栏上的mouseup事件冒泡导致隐藏
    this.toolbar.addEventListener('mouseup', (e) => {
      e.stopPropagation();
    });

    // 点击外部区域隐藏工具栏
    setTimeout(() => {
      document.addEventListener('mousedown', this.handleOutsideClick.bind(this), { once: true });
    }, 100);
  }

  handleOutsideClick(e) {
    console.log('[Lumina] 检查外部点击');
    if (this.toolbar && !this.toolbar.contains(e.target)) {
      console.log('[Lumina] 点击外部，隐藏工具栏');
      this.hideToolbar();
    } else if (this.toolbar) {
      // 如果点击在工具栏内，重新添加监听
      setTimeout(() => {
        document.addEventListener('mousedown', this.handleOutsideClick.bind(this), { once: true });
      }, 10);
    }
  }

  hideToolbar() {
    console.log('[Lumina] 隐藏工具栏');
    if (this.toolbar) {
      this.toolbar.remove();
      this.toolbar = null;
    }
    this.currentSelection = null;
  }

  async showNoteDialog() {
    const note = prompt('添加备注（可选）:');
    if (note !== null) {
      // 用户点击了确定，等待选择颜色
      // 这里可以改进为更友好的对话框
    }
  }

  async createHighlight(color, note = '') {
    console.log('[Lumina] 创建高亮，颜色:', color);
    
    if (!this.currentSelection) {
      console.error('[Lumina] 没有选择内容');
      return;
    }

    const position = window.LuminaPosition.getTextPosition(this.currentSelection);
    if (!position) {
      console.error('[Lumina] 无法获取位置信息');
      return;
    }

    const highlight = {
      text: position.text,
      color: color,
      note: note,
      position: position
    };

    console.log('[Lumina] 高亮数据:', highlight);

    try {
      const highlightId = await window.LuminaStorage.saveHighlight(window.location.href, highlight);
      highlight.id = highlightId;
      console.log('[Lumina] 高亮已保存，ID:', highlightId);

      // 渲染高亮
      this.renderSingleHighlight(highlight);

      // 隐藏工具栏
      this.hideToolbar();
      window.getSelection().removeAllRanges();

      // 通知background更新
      chrome.runtime.sendMessage({
        type: 'highlight_created',
        url: window.LuminaStorage.normalizeURL(window.location.href)
      });
      
      console.log('[Lumina] 高亮创建完成');
    } catch (e) {
      console.error('[Lumina] 保存高亮失败:', e);
      alert('保存高亮失败，请重试');
    }
  }

  renderHighlights(highlights) {
    // 清除旧的高亮
    this.clearHighlights();

    highlights.forEach(highlight => {
      this.renderSingleHighlight(highlight);
    });
  }

  renderSingleHighlight(highlight) {
    const range = window.LuminaPosition.restoreRange(highlight.position);
    if (!range) {
      console.warn('无法恢复高亮位置:', highlight.id);
      return;
    }

    try {
      const span = document.createElement('span');
      span.className = 'lumina-highlight';
      span.dataset.highlightId = highlight.id;
      span.dataset.color = highlight.color;
      span.style.backgroundColor = HIGHLIGHT_COLORS[highlight.color] || HIGHLIGHT_COLORS.yellow;
      span.style.cursor = 'pointer';
      span.title = highlight.note || highlight.text;

      // 如果Range跨越多个节点，需要特殊处理
      if (range.collapsed) {
        return;
      }

      try {
        range.surroundContents(span);
      } catch (e) {
        // Range跨越多个节点，需要提取内容
        const contents = range.extractContents();
        span.appendChild(contents);
        range.insertNode(span);
      }

      // 绑定点击事件
      span.addEventListener('click', (e) => {
        e.stopPropagation();
        this.showHighlightMenu(e, highlight);
      });

      // 存储引用
      this.highlights.set(highlight.id, span);
    } catch (e) {
      console.error('渲染高亮失败:', e);
    }
  }

  showHighlightMenu(e, highlight) {
    // 移除旧菜单
    const oldMenu = document.querySelector('.lumina-menu');
    if (oldMenu) {
      oldMenu.remove();
    }

    const menu = document.createElement('div');
    menu.className = 'lumina-menu';
    menu.innerHTML = `
      <button class="lumina-menu-item" data-action="edit">编辑</button>
      <button class="lumina-menu-item" data-action="delete">删除</button>
      <button class="lumina-menu-item" data-action="view">查看详情</button>
    `;

    const rect = e.target.getBoundingClientRect();
    menu.style.top = `${rect.bottom + window.scrollY + 5}px`;
    menu.style.left = `${rect.left + window.scrollX}px`;

    document.body.appendChild(menu);

    // 绑定事件
    menu.querySelector('[data-action="edit"]').addEventListener('click', () => {
      this.editHighlight(highlight);
      menu.remove();
    });

    menu.querySelector('[data-action="delete"]').addEventListener('click', () => {
      this.deleteHighlight(highlight);
      menu.remove();
    });

    menu.querySelector('[data-action="view"]').addEventListener('click', () => {
      this.viewHighlight(highlight);
      menu.remove();
    });

    // 点击外部关闭菜单
    setTimeout(() => {
      document.addEventListener('click', () => menu.remove(), { once: true });
    }, 100);
  }

  async editHighlight(highlight) {
    const newColor = prompt('选择颜色 (yellow/green/blue/pink):', highlight.color);
    if (!newColor || !HIGHLIGHT_COLORS[newColor]) return;

    const newNote = prompt('修改备注:', highlight.note || '');
    if (newNote === null) return; // 用户取消

    const success = await window.LuminaStorage.updateHighlight(
      window.location.href,
      highlight.id,
      { color: newColor, note: newNote }
    );

    if (success) {
      // 重新渲染
      this.onPageLoad();
    }
  }

  async deleteHighlight(highlight) {
    if (!confirm('确定要删除这个高亮吗？')) return;

    const success = await window.LuminaStorage.deleteHighlight(window.location.href, highlight.id);
    if (success) {
      const element = this.highlights.get(highlight.id);
      if (element) {
        // 移除高亮样式，恢复原文本
        const parent = element.parentNode;
        parent.replaceChild(document.createTextNode(element.textContent), element);
        parent.normalize();
        this.highlights.delete(highlight.id);
      }
    }
  }

  viewHighlight(highlight) {
    const info = `
文本: ${highlight.text}
颜色: ${highlight.color}
备注: ${highlight.note || '无'}
时间: ${new Date(highlight.timestamp).toLocaleString()}
    `.trim();
    alert(info);
  }

  clearHighlights() {
    this.highlights.forEach(element => {
      // 移除高亮样式，恢复原文本
      const parent = element.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(element.textContent), element);
        parent.normalize();
      }
    });
    this.highlights.clear();
  }
}

// 初始化
const highlightManager = new HighlightManager();


