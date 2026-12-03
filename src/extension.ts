import * as vscode from 'vscode';
import { FileIndexer } from './fileIndexer';
import { FileFinderViewProvider } from './viewProvider';

export function activate(context: vscode.ExtensionContext) {
  const indexer = new FileIndexer(context);
  const provider = new FileFinderViewProvider(context.extensionUri, indexer);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('explorerTreeFilter.view', provider),
    vscode.commands.registerCommand('explorerTreeFilter.focusSearch', () => {
      provider.focusSearch();
    })
  );
}

export function deactivate() {}
