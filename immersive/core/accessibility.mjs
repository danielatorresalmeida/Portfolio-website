// Keep non-modal controls keyboard accessible, without trapping focus.
export function restoreFocus(preferred, fallback) {
    for (const target of [preferred, fallback]) {
        if (!target?.isConnected || typeof target.focus !== 'function' || target.disabled || target.closest('[hidden], [inert], [aria-hidden="true"]') || !target.getClientRects().length) continue;
        target.focus({preventScroll:true});
        if (target.ownerDocument.activeElement === target) return true;
    }
    return false;
}
export function translateAccessibleLabels(root, language) {
    for (const element of root.querySelectorAll('[data-aria-en][data-aria-pt]')) {
        const label = language === 'pt-PT' ? element.dataset.ariaPt : element.dataset.ariaEn;
        if (element.getAttribute('aria-label') !== label) element.setAttribute('aria-label', label);
    }
}
