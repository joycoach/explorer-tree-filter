import * as assert from 'assert';
import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { FileIndexer } from '../fileIndexer';

suite('Explorer Tree Filter Test Suite', () => {
  test('Extension should be present and command registered', async () => {
    const ext = vscode.extensions.getExtension('joycoach.explorer-tree-filter');
    assert.ok(ext, 'Extension should be found');

    if (!ext.isActive) {
      await ext.activate();
    }

    const commands = await vscode.commands.getCommands(true);
    assert.ok(
      commands.includes('explorerTreeFilter.focusSearch'),
      'explorerTreeFilter.focusSearch command should be registered'
    );
  });

  test('FileIndexer search logic (case-insensitive, case-sensitive, and regex)', async () => {
    const mockContext = {
      subscriptions: [],
    } as unknown as vscode.ExtensionContext;

    const indexer = new FileIndexer(mockContext);
    // Wait for initial background scan to finish before injecting mock cache
    await indexer.refreshInBackground();

    (indexer as any)._fileCache = [
      { name: 'Button.tsx', lowerName: 'button.tsx', dir: 'src/components', relativePath: 'src/components/Button.tsx', uriString: 'file:///Button.tsx' },
      { name: 'button.test.ts', lowerName: 'button.test.ts', dir: 'src/components', relativePath: 'src/components/button.test.ts', uriString: 'file:///button.test.ts' },
      { name: 'index.html', lowerName: 'index.html', dir: 'public', relativePath: 'public/index.html', uriString: 'file:///index.html' },
      { name: 'README.md', lowerName: 'readme.md', dir: '', relativePath: 'README.md', uriString: 'file:///README.md' },
    ];

    // 1. Case-insensitive partial match (default)
    const res1 = indexer.search('button', { caseSensitive: false, useRegex: false });
    assert.strictEqual(res1.files.length, 2);
    assert.strictEqual(res1.error, undefined);

    // 2. Case-sensitive partial match
    const res2 = indexer.search('Button', { caseSensitive: true, useRegex: false });
    assert.strictEqual(res2.files.length, 1);
    assert.strictEqual(res2.files[0].name, 'Button.tsx');

    // 3. Regular expression match
    const res3 = indexer.search('\\.tsx?$', { caseSensitive: false, useRegex: true });
    assert.strictEqual(res3.files.length, 2);

    // 4. Invalid regular expression handling
    const res4 = indexer.search('[invalid(', { caseSensitive: false, useRegex: true });
    assert.strictEqual(res4.files.length, 0);
    assert.ok(res4.error, 'Should return an error message for invalid regex');
  });

  test('explorerTreeFilter.exclude setting actually excludes files from search()', async function () {
    this.timeout(10000);

    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      return;
    }

    const rootPath = workspaceFolders[0].uri.fsPath;
    const tempDir = path.join(rootPath, 'excluded-dir');
    const tempFileName = 'unique-exclude-target-999.txt';
    const tempFilePath = path.join(tempDir, tempFileName);

    const mockContext = {
      subscriptions: [],
    } as unknown as vscode.ExtensionContext;

    const indexer = new FileIndexer(mockContext);
    const config = vscode.workspace.getConfiguration('explorerTreeFilter');
    const inspect = config.inspect<string[]>('exclude');
    const originalGlobalValue = inspect?.globalValue;

    // Poll until search() returns the expected count (up to 3 seconds)
    const waitUntilCount = async (expectedCount: number) => {
      for (let i = 0; i < 60; i++) {
        if (indexer.search(tempFileName).files.length === expectedCount) {
          return;
        }
        await new Promise((r) => setTimeout(r, 50));
      }
    };

    try {
      // 1. Create a file in the test workspace -> should appear in search()
      fs.mkdirSync(tempDir, { recursive: true });
      fs.writeFileSync(tempFilePath, 'test content', 'utf8');
      await config.update('exclude', ['**/node_modules/**', '**/.git/**'], vscode.ConfigurationTarget.Global);

      await waitUntilCount(1);
      assert.strictEqual(indexer.search(tempFileName).files.length, 1, 'File should be found when not excluded');

      // 2. Add folder to explorerTreeFilter.exclude -> should disappear automatically
      await config.update(
        'exclude',
        ['**/node_modules/**', '**/.git/**', '**/excluded-dir/**'],
        vscode.ConfigurationTarget.Global
      );

      await waitUntilCount(0);
      assert.strictEqual(indexer.search(tempFileName).files.length, 0, 'File should be excluded from search results');
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
      await config.update('exclude', originalGlobalValue, vscode.ConfigurationTarget.Global);
    }
  });
});
