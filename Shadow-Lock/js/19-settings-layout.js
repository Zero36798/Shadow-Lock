/* Shadow Lock settings layout repair v3.8.3.
 * Splits settings into independent vertical stacks and separates backup actions
 * from text-contrast controls. Existing card nodes are moved, not recreated,
 * so their listeners and IDs remain intact.
 */
(() => {
  'use strict';
  const $ = (selector, root=document) => root.querySelector(selector);
  const titleOf = card => $('.stitle', card)?.textContent?.replace(/\s+/g, ' ').trim() || '';
  let scheduled = false;
  let busy = false;
  const heights = new WeakMap();

  function splitUnifiedSave(grid) {
    const textCard = $('.text-settings', grid);
    if (!textCard || $('.unified-save-settings', grid)) return;
    const headings = Array.from(textCard.querySelectorAll(':scope > .stitle'));
    const saveHeading = headings.find(h => /unified system save/i.test(h.textContent || ''));
    if (!saveHeading) return;

    const separator = saveHeading.previousElementSibling;
    if (separator?.classList.contains('div')) separator.remove();

    const saveCard = document.createElement('section');
    saveCard.className = 'ssec unified-save-settings';
    saveCard.setAttribute('aria-label', 'Unified system save');
    let node = saveHeading;
    while (node) {
      const next = node.nextElementSibling;
      saveCard.appendChild(node);
      node = next;
    }
    textCard.insertAdjacentElement('afterend', saveCard);
  }

  function layoutSettings() {
    if (busy) return;
    const grid = $('#page-settings .sgrid');
    if (!grid) return;
    busy = true;
    try {
      splitUnifiedSave(grid);

      let left = $('.settings-column[data-settings-column="primary"]', grid);
      let right = $('.settings-column[data-settings-column="secondary"]', grid);
      if (!left || !right) {
        left = document.createElement('div');
        left.className = 'settings-column';
        left.dataset.settingsColumn = 'primary';
        right = document.createElement('div');
        right.className = 'settings-column';
        right.dataset.settingsColumn = 'secondary';
        grid.classList.add('settings-columns');
        grid.append(left, right);
      }

      const cards = Array.from(grid.querySelectorAll(':scope > .ssec, :scope > .settings-column > .ssec'));
      const byTitle = new Map();
      for (const card of cards) {
        const title = titleOf(card);
        if (title && !byTitle.has(title)) byTitle.set(title, card);
      }
      const byExact = (label) => byTitle.get(label);
      const care = $('#ap-care-section', grid);
      const accountability = $('#ap-accountability-settings', grid);
      // Logical order; cards are then packed into whichever column is shorter,
      // so both columns end at about the same height (no empty gaps).
      const ordered = [
        byExact('Profile'), byExact('Theme'), byExact('Appearance'), $('#pf-card', grid),
        byExact('Study System'), accountability,
        $('.text-settings', grid), $('.unified-save-settings', grid), care, byExact('Data')
      ].filter(Boolean);
      const assigned = new Set(ordered);
      // Keep any future/unrecognized settings card visible rather than dropping it.
      for (const card of cards) if (!assigned.has(card)) ordered.push(card);

      // Remember last known real height per card (0 when the page is hidden).
      for (const card of ordered) {
        const h = card.offsetHeight;
        if (h > 0) heights.set(card, h);
      }
      const gap = 14;
      const colH = [0, 0];
      const cols = [[], []];
      for (const card of ordered) {
        const h = heights.get(card) || 200; // fallback estimate until measurable
        const i = colH[0] <= colH[1] ? 0 : 1;
        cols[i].push(card);
        colH[i] += h + gap;
      }
      // Only touch the DOM if the assignment actually changed (avoids loops).
      const same = (col, list) => col.children.length === list.length &&
        list.every((n, i) => col.children[i] === n);
      if (!same(left, cols[0])) left.replaceChildren(...cols[0]);
      if (!same(right, cols[1])) right.replaceChildren(...cols[1]);
      grid.classList.add('settings-columns');
    } finally {
      busy = false;
    }
  }

  function scheduleLayout() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      layoutSettings();
    });
  }

  document.addEventListener('DOMContentLoaded', scheduleLayout, { once: true });
  window.addEventListener('load', scheduleLayout, { once: true });
  // A few modules wait for the shared data container before adding their card.
  setTimeout(scheduleLayout, 650);
  setTimeout(scheduleLayout, 1400);

  const grid = $('#page-settings .sgrid');
  if (grid && 'MutationObserver' in window) {
    const observer = new MutationObserver(records => {
      if (busy) return;
      if (records.some(record => Array.from(record.addedNodes).some(node =>
        node.nodeType === 1 && (node.matches?.('.ssec') || node.querySelector?.('.ssec'))
      ))) scheduleLayout();
    });
    observer.observe(grid, { childList: true, subtree: false });
  }

  // Re-pack when the settings page becomes visible or its size changes
  // (card heights are 0 while hidden, and change with font size / wrapping).
  if (grid && 'ResizeObserver' in window) {
    let last = 0;
    new ResizeObserver(() => {
      const w = grid.clientWidth;
      if (w && w !== last) { last = w; scheduleLayout(); }
      else if (w && !busy) scheduleLayout();
    }).observe(grid);
  }
  window.addEventListener('resize', scheduleLayout);
  document.addEventListener('click', () => setTimeout(scheduleLayout, 120), true);
})();
