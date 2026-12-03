import * as vscode from 'vscode';
import * as path from 'path';
import { getMessages } from './i18n';

export interface CachedFile {
  name: string;
  lowerName: string;
  dir: string;
  relativePath: string;
  uriString: string;
}

export interface SearchOptions {
  caseSensitive?: boolean;
  useRegex?: boolean;
}

const DEFAULT_EXCLUDES = [
  '**/node_modules/**',
  '**/.git/**',
  '**/dist/**',
  '**/build/**',
  '**/.next/**',
  '**/vendor/**',
];

export class FileIndexer {
  private _fileCache: CachedFile[] = [];
  private _isScanning = false;
  private _needsRescan = false;
  private readonly _onDidUpdateCache = new vscode.EventEmitter<CachedFile[]>();
  public readonly onDidUpdateCache = this._onDidUpdateCache.event;

  constructor(private readonly _context: vscode.ExtensionContext) {
    this.refreshInBackground();

    const watcher = vscode.workspace.createFileSystemWatcher('**/*');
    watcher.onDidCreate(() => this.refreshInBackground(), null, this._context.subscriptions);
    watcher.onDidDelete(() => this.refreshInBackground(), null, this._context.subscriptions);

    // Re-scan automatically when explorerTreeFilter.exclude setting changes
    const configWatcher = vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('explorerTreeFilter.exclude')) {
        this.refreshInBackground();
      }
    });

    this._context.subscriptions.push(watcher, configWatcher, this._onDidUpdateCache);
  }

  public get allFiles(): CachedFile[] {
    return this._fileCache;
  }

  public search(
    keyword: string,
    options: SearchOptions = {},
    limit = 1000
  ): { files: CachedFile[]; error?: string } {
    const query = keyword.trim();
    if (!query) {
      return { files: this._fileCache };
    }

    const { caseSensitive = false, useRegex = false } = options;

    if (useRegex) {
      let regex: RegExp;
      try {
        regex = new RegExp(query, caseSensitive ? '' : 'i');
      } catch (e: any) {
        return { files: [], error: e?.message || 'Invalid regular expression' };
      }

      const results: CachedFile[] = [];
      for (const file of this._fileCache) {
        if (regex.test(file.name)) {
          results.push(file);
          if (results.length >= limit) {
            break;
          }
        }
      }
      return { files: results };
    }

    // Standard substring match
    const targetQuery = caseSensitive ? query : query.toLowerCase();
    const results: CachedFile[] = [];
    for (const file of this._fileCache) {
      const targetName = caseSensitive ? file.name : file.lowerName;
      if (targetName.includes(targetQuery)) {
        results.push(file);
        if (results.length >= limit) {
          break;
        }
      }
    }
    return { files: results };
  }

  private _getExcludeGlob(): string | undefined {
    const config = vscode.workspace.getConfiguration('explorerTreeFilter');
    const patterns = config.get<string[]>('exclude', DEFAULT_EXCLUDES);
    if (!patterns || patterns.length === 0) {
      return undefined;
    }
    return patterns.length === 1 ? patterns[0] : `{${patterns.join(',')}}`;
  }

  public async refreshInBackground(): Promise<void> {
    if (this._isScanning) {
      this._needsRescan = true;
      return;
    }

    this._isScanning = true;
    this._needsRescan = false;

    const msg = getMessages();
    const statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusItem.text = `$(sync~spin) ${msg.scanning}`;
    statusItem.tooltip = msg.scanningTooltip;
    statusItem.show();

    try {
      const excludeGlob = this._getExcludeGlob();
      const uris = await vscode.workspace.findFiles('**/*', excludeGlob);

      const total = uris.length;
      const newCache: CachedFile[] = [];
      const CHUNK_SIZE = 1000;

      for (let i = 0; i < total; i += CHUNK_SIZE) {
        const chunk = uris.slice(i, i + CHUNK_SIZE);

        for (const uri of chunk) {
          const name = path.basename(uri.fsPath);
          const relativePath = vscode.workspace.asRelativePath(uri, false);
          const dirName = path.dirname(relativePath);
          newCache.push({
            name,
            lowerName: name.toLowerCase(),
            dir: dirName === '.' ? '' : dirName,
            relativePath,
            uriString: uri.toString(),
          });
        }

        this._fileCache = newCache;
        statusItem.text = `$(sync~spin) Explorer Tree Filter: ${Math.min(i + CHUNK_SIZE, total).toLocaleString()} / ${total.toLocaleString()} files`;
        await new Promise<void>((resolve) => setImmediate(resolve));
      }

      statusItem.text = `$(sync~spin) ${msg.sorting}`;
      await new Promise<void>((resolve) => setImmediate(resolve));

      newCache.sort((a, b) => a.name.localeCompare(b.name));
      this._fileCache = newCache;
      this._onDidUpdateCache.fire(this._fileCache);
    } finally {
      statusItem.dispose();
      this._isScanning = false;

      if (this._needsRescan) {
        this.refreshInBackground();
      }
    }
  }
}
