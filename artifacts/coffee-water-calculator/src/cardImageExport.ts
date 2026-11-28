/**
 * Save a card of the page as a JPG.
 *
 * html2canvas mis-draws a few things the cards use, so the copy it renders is tidied first:
 * - text in `overflow: hidden` boxes (Tailwind `truncate`) gets its lower half cut off,
 * - numbered-list markers are drawn too high, so they are replaced by plain "1." text,
 * - buttons marked `data-export-ignore` (Save JPG and similar) are left out.
 */
export async function saveElementAsJpg(element: HTMLElement, fileName: string): Promise<void> {
  const { default: html2canvas } = await import('html2canvas');
  const canvas = await html2canvas(element, {
    backgroundColor: '#0f172a',
    scale: 2,
    useCORS: true,
    logging: false,
    onclone: clonedDocument => {
      clonedDocument
        .querySelectorAll<HTMLElement>('[data-export-ignore], [data-diy-preparation-export-ignore]')
        .forEach(node => node.remove());
      clonedDocument.querySelectorAll<HTMLElement>('*').forEach(node => {
        const style = clonedDocument.defaultView?.getComputedStyle(node);
        if (!style) return;
        if (style.overflow === 'hidden' && (style.textOverflow === 'ellipsis' || node.classList.contains('truncate'))) {
          node.style.overflow = 'visible';
          node.style.textOverflow = 'clip';
          node.style.whiteSpace = 'normal';
        }
        // Give single-line text a little room so descenders and accents are not clipped.
        if (style.lineHeight !== 'normal' && parseFloat(style.lineHeight) < parseFloat(style.fontSize) * 1.25) {
          node.style.lineHeight = '1.3';
        }
      });
      clonedDocument.querySelectorAll<HTMLOListElement>('ol').forEach(list => {
        list.style.listStyle = 'none';
        list.style.paddingLeft = '0';
        Array.from(list.children).forEach((item, index) => {
          const number = clonedDocument.createElement('span');
          number.textContent = `${index + 1}. `;
          number.style.display = 'inline-block';
          number.style.minWidth = '1.6em';
          item.insertBefore(number, item.firstChild);
        });
      });
    },
  });
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
  if (!blob) throw new Error('The image could not be created.');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
