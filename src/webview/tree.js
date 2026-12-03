function buildTree(files) {
  const root = { path: '', folders: new Map(), files: [] };
  for (const file of files) {
    const parts = file.relativePath.split('/');
    let current = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const folderName = parts[i];
      const folderPath = parts.slice(0, i + 1).join('/');
      if (!current.folders.has(folderName)) {
        current.folders.set(folderName, {
          name: folderName,
          path: folderPath,
          parentPath: current.path,
          folders: new Map(),
          files: []
        });
      }
      current = current.folders.get(folderName);
    }
    current.files.push({ ...file, parentPath: current.path });
  }
  return root;
}
