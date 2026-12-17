(function () {
  'use strict';

  // Only runs after the visitor explicitly chooses a language.
  // Requests are proxied through the existing Vercel translation endpoint.
  var API = 'https://wongming-ai.vercel.app/api/translate';
  var originals = new Map();
  var activeTarget = '';
  var runId = 0;
  var toast = null;
  var toastTimer = 0;

  var MESSAGES = {
    'zh-Hant': {
      starting: '正在翻譯頁面…',
      progress: '翻譯中… ',
      done: '頁面翻譯完成。',
      restored: '已恢復繁體中文原文。',
      empty: '這個頁面沒有可翻譯的中文內容。',
      failed: '翻譯暫時失敗：'
    },
    'zh-Hans': {
      starting: '正在翻译页面…',
      progress: '翻译中… ',
      done: '页面翻译完成。',
      restored: '已恢复繁体中文原文。',
      empty: '此页面没有可翻译的中文内容。',
      failed: '翻译暂时失败：'
    },
    en: {
      starting: 'Translating this page…',
      progress: 'Translating… ',
      done: 'Page translation complete.',
      restored: 'Restored the original Traditional Chinese text.',
      empty: 'There is no Chinese text to translate on this page.',
      failed: 'Translation failed: '
    },
    ja: {
      starting: 'ページを翻訳しています…',
      progress: '翻訳中… ',
      done: 'ページの翻訳が完了しました。',
      restored: '繁体字中国語の原文に戻しました。',
      empty: '翻訳できる中国語の文章がありません。',
      failed: '翻訳に失敗しました：'
    },
    ko: {
      starting: '페이지를 번역하는 중…',
      progress: '번역 중… ',
      done: '페이지 번역이 완료되었습니다.',
      restored: '번체 중국어 원문으로 복원했습니다.',
      empty: '번역할 중국어 문장이 없습니다.',
      failed: '번역 실패: '
    }
  };

  function messages(target) {
    return MESSAGES[target] || MESSAGES.en;
  }

  function showStatus(text, autoHide) {
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'wm-translation-status';
      toast.style.cssText =
        'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:2147482999;' +
        'padding:10px 16px;border-radius:999px;background:rgba(26,28,46,.94);color:#fff;' +
        'font:600 13px/1.5 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);' +
        'pointer-events:none;max-width:calc(100vw - 40px);text-align:center;';
      (document.body || document.documentElement).appendChild(toast);
    }
    toast.textContent = text;
    toast.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    if (autoHide !== false) {
      toastTimer = setTimeout(function () {
        if (toast) {
          toast.remove();
          toast = null;
        }
        toastTimer = 0;
      }, 2600);
    }
  }

  function restoreOriginals() {
    originals.forEach(function (value, node) {
      try {
        if (node && node.isConnected) node.nodeValue = value;
      } catch (error) {}
    });
    originals.clear();
    activeTarget = '';
  }

  function collectTextNodes() {
    var result = [];
    if (!document.body) return result;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      var node = walker.currentNode;
      var parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest(
        '#avatar-widget-root,script,style,noscript,textarea,input,select,option,button,' +
        '[contenteditable="true"],[translate="no"],.notranslate'
      )) continue;
      var value = node.nodeValue || '';
      var trimmed = value.trim();
      if (trimmed.length < 2 || trimmed.length > 900) continue;
      if (!/[\\u3400-\\u9fff]/.test(trimmed)) continue;
      result.push({ node: node, original: value, text: trimmed });
    }
    return result;
  }

  async function translateBatch(target, items) {
    var response = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ target: target, items: items })
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    var payload = await response.json();
    if (!payload || !Array.isArray(payload.translations) ||
        payload.translations.length !== items.length) {
      throw new Error('Invalid translation response');
    }
    return payload.translations.map(function (value, index) {
      return String(value || items[index]);
    });
  }

  async function translatePage(target) {
    target = String(target || '');
    if (['zh-Hant', 'zh-Hans', 'en', 'ja', 'ko'].indexOf(target) < 0) return;

    var currentRun = ++runId;
    try {
      sessionStorage.setItem('wm_site_language_manual', target);
    } catch (error) {}

    if (target === 'zh-Hant') {
      restoreOriginals();
      showStatus(messages(target).restored);
      return;
    }
    if (activeTarget === target) {
      showStatus(messages(target).done);
      return;
    }

    restoreOriginals();
    var nodes = collectTextNodes();
    if (!nodes.length) {
      showStatus(messages(target).empty);
      return;
    }

    nodes.forEach(function (entry) {
      originals.set(entry.node, entry.original);
    });

    var batches = [];
    for (var offset = 0; offset < nodes.length; offset += 25) {
      batches.push({
        start: offset,
        entries: nodes.slice(offset, offset + 25)
      });
    }

    var nextBatch = 0;
    var completed = 0;
    var failed = null;
    var total = batches.length;
    showStatus(messages(target).starting, false);

    async function worker() {
      while (nextBatch < batches.length && !failed) {
        if (currentRun !== runId) return;
        var batchIndex = nextBatch++;
        var batch = batches[batchIndex];
        try {
          var translated = await translateBatch(
            target,
            batch.entries.map(function (entry) { return entry.text; })
          );
          if (currentRun !== runId) return;
          batch.entries.forEach(function (entry, index) {
            if (entry.node && entry.node.isConnected) {
              var leading = (entry.original.match(/^\\s*/) || [''])[0];
              var trailing = (entry.original.match(/\\s*$/) || [''])[0];
              entry.node.nodeValue = leading + translated[index] + trailing;
            }
          });
          completed++;
          showStatus(
            messages(target).progress + Math.round(completed / total * 100) +
            '% (' + completed + '/' + total + ')',
            false
          );
        } catch (error) {
          failed = error;
        }
      }
    }

    try {
      await Promise.all([worker(), worker()]);
      if (currentRun !== runId) return;
      if (failed) throw failed;
      activeTarget = target;
      showStatus(messages(target).done);
    } catch (error) {
      if (currentRun !== runId) return;
      restoreOriginals();
      showStatus(messages(target).failed + String(error && error.message || error));
      console.warn('[Wongming translation]', error);
    }
  }

  window.__WM_TRANSLATE_PAGE__ = function (target) {
    return translatePage(target);
  };
})();
