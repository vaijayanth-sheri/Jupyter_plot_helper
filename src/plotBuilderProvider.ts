import * as vscode from 'vscode';
import { DataFrameService } from './services/dataframeService';
import { CodeGeneratorFactory } from './generators/index';
import { NotebookService } from './services/notebookService';

export class PlotBuilderProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'plot-builder.sidebar';

    private _view?: vscode.WebviewView;

    constructor(
        private readonly _extensionUri: vscode.Uri,
    ) { }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                vscode.Uri.joinPath(this._extensionUri, 'dist')
            ]
        };

        const scriptUri = webviewView.webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview.js'));
        webviewView.webview.html = this._getHtmlForWebview(scriptUri);

        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'requestDataFrames':
                    try {
                        const dataframes = await DataFrameService.getAvailableDataFrames();
                        let notebookName = 'Unknown';
                        try {
                            const editor = NotebookService.getActiveNotebookEditor();
                            const parts = editor.notebook.uri.path.split('/');
                            notebookName = parts[parts.length - 1];
                        } catch (e) {
                            // If no active editor is found, ignore
                        }
                        this._view?.webview.postMessage({ command: 'set_dataframes', data: dataframes, notebookName });
                    } catch (err: any) {
                        this._view?.webview.postMessage({ command: 'error', data: err.message });
                    }
                    return;
                case 'generatePlot':
                    try {
                        const config = vscode.workspace.getConfiguration('plotBuilder');
                        const insertionBehavior = config.get<string>('insertionBehavior') || 'new_cell';
                        
                        const code = CodeGeneratorFactory.generateCode(message.data);
                        await NotebookService.insertCodeCell(code, insertionBehavior === 'overwrite_active');
                        vscode.window.showInformationMessage(`Plot code generated via ${message.data.library}!`);
                    } catch (err: any) {
                        vscode.window.showErrorMessage(`Failed to generate/insert plot code: ${err.message}`);
                    }
                    return;
            }
        });
    }

    private _getHtmlForWebview(scriptUri: vscode.Uri) {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Plot Builder</title>
</head>
<body>
    <div id="root"></div>
    <script src="${scriptUri}"></script>
</body>
</html>`;
    }
}
