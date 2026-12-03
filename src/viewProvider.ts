import * as vscode from 'vscode';
import * as fs from 'fs';
import { FileIndexer } from './fileIndexer';
import { getMessages } from './i18n';

export class FileFinderViewProvider implements vscode.WebviewViewProvider {
  private _webviewView?: vscode.WebviewView;

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly _indexer: FileIndexer
  ) {
    this._indexer.onDidUpdateCache((files) => {
      this._webviewView?.webview.postMessage({ type: 'allFiles', files });
    });
  }

  public async focusSearch() {
    await vscode.commands.executeCommand('explorerTreeFilter.view.focus');
    this._webviewView?.webview.postMessage({ type: 'focus' });
  }

  public resolveWebviewView(webviewView: vscode.WebviewView) {
    this._webviewView = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this._extensionUri, 'src', 'webview'),
        vscode.Uri.joinPath(this._extensionUri, 'node_modules', '@vscode', 'codicons', 'dist'),
      ],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(async (data) => {
      if (data.type === 'search') {
        const keyword = data.value.trim();
        if (!keyword) {
          webviewView.webview.postMessage({ type: 'clear' });
          return;
        }
        const { files, error } = this._indexer.search(
          keyword,
          {
            caseSensitive: Boolean(data.caseSensitive),
            useRegex: Boolean(data.useRegex),
          },
          1000
        );
        webviewView.webview.postMessage({ type: 'filteredFiles', files, error });
      } else if (data.type === 'openFile') {
        const uri = vscode.Uri.parse(data.uriString);
        await vscode.window.showTextDocument(uri);
      }
    });
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    const htmlUri = vscode.Uri.joinPath(this._extensionUri, 'src', 'webview', 'index.html');
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'src', 'webview', 'style.css')
    );
    const iconsUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'src', 'webview', 'icons.js')
    );
    const treeUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'src', 'webview', 'tree.js')
    );
    const mainUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'src', 'webview', 'main.js')
    );
    const codiconUri = webview.asWebviewUri(
      vscode.Uri.joinPath(
        this._extensionUri,
        'node_modules',
        '@vscode',
        'codicons',
        'dist',
        'codicon.css'
      )
    );

    const msg = getMessages();
    let html = fs.readFileSync(htmlUri.fsPath, 'utf8');
    html = html.replace('{{codiconUri}}', codiconUri.toString());
    html = html.replace('{{styleUri}}', styleUri.toString());
    html = html.replace('{{iconsUri}}', iconsUri.toString());
    html = html.replace('{{treeUri}}', treeUri.toString());
    html = html.replace('{{mainUri}}', mainUri.toString());
    html = html.replace('{{searchPlaceholder}}', msg.searchPlaceholder);
    html = html.replace('{{matchCaseTitle}}', msg.matchCaseTitle);
    html = html.replace('{{useRegexTitle}}', msg.useRegexTitle);
    html = html.replace('{{noResults}}', msg.noResults);
    html = html.replaceAll('{{emptySearch}}', msg.emptySearch);
    return html;
  }
}
