import * as vscode from 'vscode';

export interface Messages {
  scanning: string;
  scanningTooltip: string;
  sorting: string;
  searchPlaceholder: string;
  matchCaseTitle: string;
  useRegexTitle: string;
  noResults: string;
  emptySearch: string;
}

const en: Messages = {
  scanning: 'Explorer Tree Filter: Scanning...',
  scanningTooltip: 'Building file index for Explorer Tree Filter',
  sorting: 'Explorer Tree Filter: Sorting...',
  searchPlaceholder: 'Filter by file name...',
  matchCaseTitle: 'Match Case (Alt+C)',
  useRegexTitle: 'Use Regular Expression (Alt+R)',
  noResults: 'No files found',
  emptySearch: 'Type to filter files in the Explorer',
};

const ja: Messages = {
  scanning: 'Explorer Tree Filter: スキャン中...',
  scanningTooltip: 'Explorer Tree Filter のファイルインデックスを作成しています',
  sorting: 'Explorer Tree Filter: ソート中...',
  searchPlaceholder: 'ファイル名で絞り込み...',
  matchCaseTitle: '大文字と小文字を区別する (Alt+C)',
  useRegexTitle: '正規表現を使用する (Alt+R)',
  noResults: '一致するファイルが見つかりません',
  emptySearch: 'ファイル名を入力して絞り込み',
};

export function getMessages(): Messages {
  return vscode.env.language.startsWith('ja') ? ja : en;
}
