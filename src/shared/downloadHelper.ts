/**
 * Android-Chrome-reliable download & system Share helpers for JPG and PDF exports.
 */
export async function downloadDataUrl(
  dataUrl: string,
  filename: string
): Promise<void> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

export async function downloadPdfBlob(
  blob: Blob,
  filename: string
): Promise<void> {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return await res.blob();
}

export async function shareFileOrDownload(
  blob: Blob,
  filename: string,
  title: string
): Promise<'shared' | 'cancelled' | 'downloaded'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
      const shareData: ShareData = {
        title,
        files: [file],
      };
      if (
        typeof navigator.canShare !== 'function' ||
        navigator.canShare(shareData)
      ) {
        await navigator.share(shareData);
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to direct download when share fails or is unsupported in iframe/browser
    }
  }

  await downloadPdfBlob(blob, filename);
  return 'downloaded';
}
