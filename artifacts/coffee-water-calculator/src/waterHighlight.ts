import { waterWordRanges } from './ChemColor';

/**
 * Paints every "water" on the page in the water color without touching the DOM React owns:
 * the CSS Custom Highlight API styles ranges of text (`::highlight(water)` in index.css).
 * Rescans are batched and run when the browser is idle, so typing and sliders stay smooth.
 * Browsers without the API simply show plain text.
 */
export function startWaterHighlight(root: HTMLElement = document.body): () => void {
  const highlights = typeof CSS === 'undefined' ? undefined : (CSS as { highlights?: Map<string, unknown> }).highlights;
  if (!highlights || typeof Highlight === 'undefined') return () => {};
  const highlight = new Highlight();
  highlights.set('water', highlight);

  const scan = () => {
    pending = false;
    highlight.clear();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const text = node.nodeValue;
        if (!text || !/water/i.test(text)) return NodeFilter.FILTER_REJECT;
        // Spans that style "water" themselves, and text that is not shown as words.
        return node.parentElement?.closest('[data-water-word], script, style, textarea, noscript')
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT;
      },
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const [start, end] of waterWordRanges(node.nodeValue ?? '')) {
        const range = new Range();
        range.setStart(node, start);
        range.setEnd(node, end);
        highlight.add(range);
      }
    }
  };

  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    window.setTimeout(() => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(scan, { timeout: 400 });
      else scan();
    }, 120);
  };
  const observer = new MutationObserver(schedule);
  observer.observe(root, { subtree: true, childList: true, characterData: true });
  scan();
  return () => {
    observer.disconnect();
    highlights.delete('water');
  };
}
