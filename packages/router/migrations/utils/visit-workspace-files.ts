import type { DirEntry, Tree } from '@angular-devkit/schematics';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.nx',
  '.angular',
  '.cache',
  '.nitro',
  '.output',
  'dist',
  'tmp',
  'coverage',
]);

/**
 * Visits workspace files without descending into dependencies, VCS metadata,
 * caches, or build output directories.
 */
export function visitWorkspaceFiles(
  tree: Tree,
  visitor: (filePath: string) => void,
): void {
  visitDirectory(tree.root, visitor);
}

function visitDirectory(
  directory: DirEntry,
  visitor: (filePath: string) => void,
): void {
  const prefix =
    directory.path === '/' ? '' : directory.path.replace(/\/$/, '');
  for (const file of directory.subfiles) {
    visitor(`${prefix}/${file}`);
  }
  for (const subdirectory of directory.subdirs) {
    if (!IGNORED_DIRS.has(subdirectory)) {
      visitDirectory(directory.dir(subdirectory), visitor);
    }
  }
}
