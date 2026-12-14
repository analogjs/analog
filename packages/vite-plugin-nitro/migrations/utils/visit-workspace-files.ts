import type { DirEntry, Tree } from '@angular-devkit/schematics';

const ALWAYS_IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.nx',
  '.angular',
  '.cache',
  '.nitro',
  '.output',
]);

const ROOT_ONLY_IGNORED_DIRS = new Set(['dist', 'tmp', 'coverage']);

/**
 * Visits workspace files without descending into dependencies, VCS metadata,
 * caches, or top-level build output directories.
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
  const isRoot = directory.path === '/';
  const prefix = isRoot ? '' : directory.path.replace(/\/$/, '');
  for (const file of directory.subfiles) {
    visitor(`${prefix}/${file}`);
  }
  for (const subdirectory of directory.subdirs) {
    if (
      ALWAYS_IGNORED_DIRS.has(subdirectory) ||
      (isRoot && ROOT_ONLY_IGNORED_DIRS.has(subdirectory))
    ) {
      continue;
    }
    visitDirectory(directory.dir(subdirectory), visitor);
  }
}
