// files.ts — saving and deleting photos (and later signatures) inside the
// app's own private folder ("document directory").
//
// The database stores RELATIVE paths such as 'photos/1732700000000-k3x9.jpg',
// never the full path. The full path to the app folder can be different on
// another phone (for example after restoring a backup), so we only turn a
// relative path into a full URI at the moment we need it, with fileUri().

import { Directory, File, Paths } from 'expo-file-system';

// 'photos/abc.jpg' -> the full file:// URI inside the app folder.
export function fileUri(relativePath: string): string {
  return new File(Paths.document, ...relativePath.split('/')).uri;
}

// Copies a picked image (which lives in a temporary cache that Android may
// clear) into the app folder. Returns its new relative path.
export async function savePhoto(sourceUri: string): Promise<string> {
  const folder = new Directory(Paths.document, 'photos');
  if (!folder.exists) {
    folder.create({ intermediates: true });
  }

  const source = new File(sourceUri);
  const extension = source.extension ? normalizeExtension(source.extension) : '.jpg';
  // Time + a few random letters, so two photos never get the same name.
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}${extension}`;

  await source.copy(new File(folder, name));
  return `photos/${name}`;
}

// Deletes a saved file. A missing file is fine (nothing to delete), and a
// failure here never stops the app: an unused file only wastes some space.
export function deleteFile(relativePath: string): void {
  try {
    const file = new File(Paths.document, ...relativePath.split('/'));
    if (file.exists) {
      file.delete();
    }
  } catch (error) {
    console.warn('Could not delete file', relativePath, error);
  }
}

// 'jpg' or '.JPG' -> '.jpg'
function normalizeExtension(extension: string): string {
  const lower = extension.toLowerCase();
  return lower.startsWith('.') ? lower : `.${lower}`;
}
