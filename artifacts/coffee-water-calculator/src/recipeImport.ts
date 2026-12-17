import { useEffect, useRef, useState } from 'react';
import { extractWaterRecipeJsonFromQrText } from './waterRecipeImage';
import { WATER_RECIPE_SHARE_PARAM } from './waterRecipeShare';

/** Any picture, a Watermancer file, or plain text. */
export const RECIPE_IMPORT_ACCEPT = 'image/*,.WATER,.water,.json,.txt,.csv,.md,application/json,text/plain';

/** The name given to text pasted onto the page. */
export const PASTED_TEXT_NAME = 'pasted.txt';

export function isPictureFile(file: Pick<File, 'name' | 'type'>): boolean {
  return file.type.startsWith('image/') || /\.(?:png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
}

/** One of our own data files. If it cannot be opened, its text must not be guessed at. */
export function isWatermancerData(text: string): boolean {
  return /"kind"\s*:\s*"(?:coffee-water|watermancer)/.test(text);
}

/** The recipe inside a QR code from one of our cards: the recovery code or the share link. */
export function recipeTextFromCode(code: string): string | null {
  const recovery = extractWaterRecipeJsonFromQrText(code);
  if (recovery) return recovery;
  try {
    return new URL(code).searchParams.get(WATER_RECIPE_SHARE_PARAM);
  } catch {
    return null;
  }
}

const isTypingTarget = (target: EventTarget | null): boolean => target instanceof HTMLElement
  && (target.isContentEditable || /^(?:input|textarea|select)$/i.test(target.tagName));

/**
 * Lets a recipe be pasted or dropped anywhere on the page. Returns whether a
 * file is being held over it.
 */
export function useRecipeDrop(onFile: (file: File) => void, enabled: boolean): boolean {
  const [over, setOver] = useState(false);
  const latest = useRef(onFile);
  latest.current = onFile;

  useEffect(() => {
    if (!enabled) return;
    const holdsFiles = (event: DragEvent) => Boolean(event.dataTransfer?.types.includes('Files'));
    const onDragOver = (event: DragEvent) => {
      if (!holdsFiles(event)) return;
      event.preventDefault();
      setOver(true);
    };
    const onDragLeave = (event: DragEvent) => { if (!event.relatedTarget) setOver(false); };
    const onDrop = (event: DragEvent) => {
      if (!holdsFiles(event)) return;
      event.preventDefault();
      setOver(false);
      const file = event.dataTransfer?.files[0];
      if (file) latest.current(file);
    };
    const onPaste = (event: ClipboardEvent) => {
      const picture = [...(event.clipboardData?.files ?? [])].find(isPictureFile);
      const text = event.clipboardData?.getData('text/plain') ?? '';
      if (picture) {
        event.preventDefault();
        latest.current(picture);
      } else if (!isTypingTarget(event.target) && /\d/.test(text) && text.trim().length > 5) {
        latest.current(new File([text], PASTED_TEXT_NAME, { type: 'text/plain' }));
      }
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    window.addEventListener('paste', onPaste);
    return () => {
      setOver(false);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('paste', onPaste);
    };
  }, [enabled]);

  return over;
}
