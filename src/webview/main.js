const vscode = acquireVsCodeApi();
const searchContainer = document.getElementById('searchContainer');
const input = document.getElementById('searchInput');
const btnCase = document.getElementById('btnCase');
const btnRegex = document.getElementById('btnRegex');
const list = document.getElementById('resultList');
const emptyMessage = document.getElementById('emptyMessage');

let timer;
let caseSensitive = false;
let useRegex = false;
let visibleFiles = [];
let selectedIndex = -1;

function showMessage(text) {
  list.style.display = 'none';
  emptyMessage.textContent = text;
  emptyMessage.style.display = 'block';
  visibleFiles = [];
  selectedIndex = -1;
}

function triggerSearch() {
  const val = input.value.trim();
  if (!val) {
    searchContainer.classList.remove('error');
    searchContainer.title = '';
    showMessage(emptyMessage.dataset.empty);
    return;
  }
  vscode.postMessage({
    type: 'search',
    value: val,
    caseSensitive,
    useRegex
  });
}

function toggleCaseSensitive() {
  caseSensitive = !caseSensitive;
  btnCase.classList.toggle('active', caseSensitive);
  if (input.value.trim()) { triggerSearch(); }
  input.focus();
}

function toggleRegex() {
  useRegex = !useRegex;
  btnRegex.classList.toggle('active', useRegex);
  if (input.value.trim()) { triggerSearch(); }
  input.focus();
}

btnCase.addEventListener('click', toggleCaseSensitive);
btnRegex.addEventListener('click', toggleRegex);

input.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(triggerSearch, 50);
});

input.addEventListener('keydown', (e) => {
  if (e.altKey && (e.key === 'c' || e.key === 'C')) {
    e.preventDefault();
    toggleCaseSensitive();
  } else if (e.altKey && (e.key === 'r' || e.key === 'R')) {
    e.preventDefault();
    toggleRegex();
  } else if (e.key === 'ArrowDown' && visibleFiles.length > 0 && selectedIndex < visibleFiles.length - 1) {
    e.preventDefault();
    selectedIndex++;
    updateSelection();
  } else if (e.key === 'ArrowUp' && visibleFiles.length > 0) {
    e.preventDefault();
    if (selectedIndex > 0) {
      selectedIndex--;
      updateSelection();
    } else if (list.scrollTop > 0) {
      const lineHeight = list.firstElementChild ? list.firstElementChild.offsetHeight : 22;
      list.scrollTop = Math.max(0, list.scrollTop - lineHeight);
    }
  } else if (e.key === 'Enter' && selectedIndex >= 0 && selectedIndex < visibleFiles.length) {
    e.preventDefault();
    openFile(visibleFiles[selectedIndex].uriString);
  } else if (e.key === 'Escape' && input.value) {
    input.value = '';
    triggerSearch();
  }
});

list.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' && selectedIndex < visibleFiles.length - 1) {
    e.preventDefault();
    selectedIndex++;
    updateSelection();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (selectedIndex > 0) {
      selectedIndex--;
      updateSelection();
    } else if (list.scrollTop > 0) {
      const lineHeight = list.firstElementChild ? list.firstElementChild.offsetHeight : 22;
      list.scrollTop = Math.max(0, list.scrollTop - lineHeight);
    } else {
      input.focus();
    }
  } else if ((e.key === 'Enter' || e.key === ' ') && selectedIndex >= 0 && selectedIndex < visibleFiles.length) {
    e.preventDefault();
    openFile(visibleFiles[selectedIndex].uriString);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    input.focus();
  }
});

function renderTree(treeRoot) {
  list.innerHTML = '';
  visibleFiles = [];

  function traverse(node, depth) {
    const folders = Array.from(node.folders.values()).sort((a, b) => a.name.localeCompare(b.name));
    for (const folder of folders) {
      // Compact consecutive single-child folders (e.g., "src/components/ui")
      let current = folder;
      const compactedNames = [current.name];
      while (current.files.length === 0 && current.folders.size === 1) {
        current = Array.from(current.folders.values())[0];
        compactedNames.push(current.name);
      }

      const li = document.createElement('li');
      li.className = 'folder-row';
      li.style.paddingLeft = `${depth * 14 + 6}px`;
      li.title = current.path;
      li.textContent = compactedNames.join('/');
      list.appendChild(li);

      traverse(current, depth + 1);
    }

    const files = [...node.files].sort((a, b) => a.name.localeCompare(b.name));
    for (const file of files) {

      const fileIndex = visibleFiles.length;
      visibleFiles.push(file);

      const li = document.createElement('li');
      li.className = 'file-row';
      li.dataset.fileIndex = String(fileIndex);
      li.style.paddingLeft = `${depth * 14 + 6}px`;
      li.title = file.relativePath;
      li.innerHTML = `
        <span class="item-icon codicon ${getFileIcon(file.name)}"></span>
        <span class="file-name"></span>
      `;
      li.querySelector('.file-name').textContent = file.name;

      li.addEventListener('click', () => {
        selectedIndex = fileIndex;
        list.focus();
        updateSelection();
        openFile(file.uriString);
      });
      list.appendChild(li);
    }
  }

  traverse(treeRoot, 0);

  if (visibleFiles.length === 0) {
    showMessage(emptyMessage.dataset.noResults);
  } else {
    emptyMessage.style.display = 'none';
    list.style.display = 'block';
    selectedIndex = 0;
    updateSelection(false);
  }
}

function updateSelection(shouldScroll = true) {
  const rows = list.querySelectorAll('li.file-row');
  rows.forEach((row, idx) => {
    const isSelected = idx === selectedIndex;
    row.classList.toggle('selected', isSelected);
    if (isSelected && shouldScroll) {
      row.scrollIntoView({ block: 'nearest' });
    }
  });
}

function openFile(uriString) {
  vscode.postMessage({ type: 'openFile', uriString });
}

window.addEventListener('message', (event) => {
  const { type, files, error } = event.data;
  if (type === 'clear') {
    searchContainer.classList.remove('error');
    searchContainer.title = '';
    showMessage(emptyMessage.dataset.empty);
  } else if (type === 'filteredFiles') {
    if (error) {
      searchContainer.classList.add('error');
      searchContainer.title = error;
    } else {
      searchContainer.classList.remove('error');
      searchContainer.title = '';
    }
    renderTree(buildTree(files));
  } else if (type === 'focus') {
    input.focus();
    input.select();
  }
});
