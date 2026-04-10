# Architecture: Plot Builder

The backend architecture consists of a dual-layered execution bridge spanning from a React-driven Webview down to the internal Jupyter Execution Kernel memory socket. 

## Component Modules
1. **WebviewViewProvider (`App.tsx` & `plotBuilderProvider.ts`)**
   - Renders the `.tsx` GUI statically inside the Sidebar via Webpack multi-target compilation context.
2. **NotebookService (`notebookService.ts`)**
   - The primary execution bridge utilizing a "Silent Cell Payload Snippet" via `vscode.notebooks.onDidChangeNotebookCellExecutionState` observing loops effectively passing the Authorization blocks enforced by MS extensions.
3. **Generators (`matplotlibGenerator.ts` & `seabornGenerator.ts`)**
   - Employs a pure Abstract Factory strategy pattern passing `PlotRequest` object tokens to spit out fully un-wrapped `melt()` execution flows.
