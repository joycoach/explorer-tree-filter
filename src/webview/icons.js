function getFileIcon(fileName) {
  const lower = fileName.toLowerCase();
  if (lower === 'package.json' || lower === 'tsconfig.json' || lower.endsWith('.json')) {
    return 'codicon-json icon-json';
  }
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) {
    return 'codicon-file-code icon-ts';
  }
  if (lower.endsWith('.js') || lower.endsWith('.jsx') || lower.endsWith('.mjs')) {
    return 'codicon-file-code icon-js';
  }
  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    return 'codicon-code icon-html';
  }
  if (lower.endsWith('.css') || lower.endsWith('.scss') || lower.endsWith('.less')) {
    return 'codicon-symbol-color icon-css';
  }
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) {
    return 'codicon-markdown icon-md';
  }
  if (/\.(png|jpg|jpeg|gif|svg|webp|ico)$/.test(lower)) {
    return 'codicon-file-media icon-img';
  }
  if (/\.(zip|tar|gz|7z|rar)$/.test(lower)) {
    return 'codicon-file-zip icon-config';
  }
  if (lower.endsWith('.pdf')) {
    return 'codicon-file-pdf icon-html';
  }
  if (lower.startsWith('.') || lower.endsWith('.yml') || lower.endsWith('.yaml') || lower.endsWith('.toml')) {
    return 'codicon-settings-gear icon-config';
  }
  return 'codicon-file icon-default';
}
