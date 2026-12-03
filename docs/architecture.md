# Architecture

## Overview & Component Diagram

```mermaid
flowchart TB
    subgraph ExtensionHost["Extension Host (Node.js / TypeScript)"]
        EXT["extension.ts<br/>(activate)"]
        IDX["FileIndexer<br/>- File scanning & caching<br/>- Search logic (search)<br/>- Exclude config & FS watcher<br/>- Status bar progress"]
        PROV["FileFinderViewProvider<br/>- Webview lifecycle management<br/>- HTML generation<br/>- Message relay"]

        EXT -->|1. Instantiate & register| IDX
        EXT -->|2. Instantiate & register| PROV
        PROV -->|Search files| IDX
        IDX -.->|onDidUpdateCache<br/>Re-filter if query active| PROV
    end

    subgraph Webview["Webview (Browser / HTML + CSS + JS)"]
        HTML["index.html / style.css"]
        MAIN["main.js<br/>- UI & keyboard navigation<br/>- Compact folder tree rendering"]
        TREE["tree.js<br/>(buildTree: Hierarchy builder)"]
        ICON["icons.js<br/>(File icon resolver)"]

        HTML --- MAIN
        MAIN --> TREE
        MAIN --> ICON
    end

    PROV <==>|postMessage / onDidReceiveMessage<br/>JSON messaging| MAIN
```

## Module Responsibilities

| Module | Environment | Role | State Managed |
| :--- | :--- | :--- | :--- |
| **`FileIndexer`** | Extension Host (Node.js) | Fast file indexing, config watching, and search engine | Cached file list (`_fileCache`), scanning flags |
| **`FileFinderViewProvider`** | Extension Host (Node.js) | Bridge between `FileIndexer` and Webview | `WebviewView` instance (`_webviewView`) |
| **`Webview` (`main.js`, etc.)** | Webview (Browser) | Compact tree rendering and keyboard navigation | Search query, toggle states, active file index |

## Data Flow (Sequence Diagram)

```mermaid
sequenceDiagram
    actor User
    participant WV as Webview (main.js)
    participant Prov as ViewProvider
    participant Idx as FileIndexer

    Note over Prov,Idx: [1. Startup & Background Indexing]
    Idx->>Idx: Start refreshInBackground()
    User->>WV: Open Explorer sidebar (shows empty guide)

    Note over User,Idx: [2. Real-time Filtering]
    User->>WV: Type "btn" in search box
    WV->>Prov: postMessage('search', 'btn', options)
    Prov->>Idx: search('btn', options)
    Idx-->>Prov: Return matched files
    Prov->>WV: postMessage('filteredFiles', files)
    WV->>WV: buildTree() & render compact tree

    Note over User,Idx: [3. File or Exclude Config Changed]
    Idx->>Idx: FS / Config watcher triggers re-scan
    Idx-->>Prov: Fire onDidUpdateCache event
    Prov->>Idx: Re-run search() if query is non-empty
    Prov->>WV: postMessage('filteredFiles', files)
```
