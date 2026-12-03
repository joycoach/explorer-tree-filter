# Explorer Tree Filter

[English](README.md) | [日本語](README.ja.md)

A lightweight, fast file filter and tree view extension for the Visual Studio Code Explorer sidebar.

## Features

- **Pinned Search Box**: Always-visible search input fixed at the top of the Explorer view.
- **Real-Time Tree Filtering**: Filters files instantly while preserving the familiar folder tree structure.
- **Compact Folders**: Automatically joins consecutive single-child folders (e.g., `src/components/ui`) into a single row for a cleaner view.
- **Case-Sensitive & Regex Support**: Toggle Match Case (`Aa` / `Alt+C`) and Regular Expression (`.*` / `Alt+R`) directly inside the search box.
- **Keyboard Navigation**:
  - `Ctrl+E Ctrl+F` (`Cmd+E Cmd+F` on macOS): Focus the search box from anywhere.
  - `Up` / `Down`: Move smoothly across matched files (automatically skipping folder headers, or scrolling up to reveal parent folders).
  - `Enter` / `Space`: Open the selected file.
  - `Escape`: Clear the filter or return focus to the search box.
- **Background Indexing**: Indexes workspace files in the background with status bar progress so the UI never freezes.
- **Multi-language Support**: Supports English and Japanese automatically based on VS Code's display language.

## Usage

1. Open the **Explorer** sidebar (`Ctrl+Shift+E` / `Cmd+Shift+E`).
2. Locate the **File Filter** view (drag it to the top of the Explorer sidebar for quick access).
3. Press `Ctrl+E Ctrl+F` (`Cmd+E Cmd+F` on macOS) or click the search box and type any part of a file name.
4. Use `Up` / `Down` to select a file and press `Enter` or `Space` to open it.

## Extension Settings

This extension contributes the following setting:

- `explorerTreeFilter.exclude`: Glob patterns of files and folders to exclude from indexing (default excludes `node_modules`, `.git`, `dist`, `build`, `.next`, and `vendor`).

## Keybindings

You can customize or disable the default shortcut in VS Code's **Keyboard Shortcuts** settings (`Ctrl+K Ctrl+S`):

- `explorerTreeFilter.focusSearch` (`Ctrl+E Ctrl+F` / `Cmd+E Cmd+F` on macOS): Focus the search box.

## License

MIT
