import * as vscode from 'vscode';

export class NotebookService {
    /**
     * Gets the currently active notebook editor.
     * @returns The active NotebookEditor, or throws an error if none is open.
     */
    public static getActiveNotebookEditor(): vscode.NotebookEditor {
        const editor = vscode.window.activeNotebookEditor;
        if (!editor) {
            throw new Error("No active Jupyter notebook currently open.");
        }
        return editor;
    }

    /**
     * Ensures the Jupyter extension is active and returns its API.
     */
    public static async getJupyterApi(): Promise<any> {
        const jupyterExtension = vscode.extensions.getExtension('ms-toolsai.jupyter');
        if (!jupyterExtension) {
            throw new Error("Jupyter extension is not installed. Please install 'ms-toolsai.jupyter'.");
        }
        
        if (!jupyterExtension.isActive) {
            await jupyterExtension.activate();
        }

        return jupyterExtension.exports;
    }

    /**
     * Appends a new cell to the active notebook with the generated code.
     * @param code The Python code to insert.
     * @param overwriteActive If true, attempts to replace the active cell. Otherwise creates a new one below.
     */
    public static async insertCodeCell(code: string, overwriteActive: boolean = false): Promise<void> {
        const editor = this.getActiveNotebookEditor();
        const document = editor.notebook;

        const edit = new vscode.WorkspaceEdit();
        const selections = editor.selections;
        let insertionIndex = document.cellCount;
        
        if (selections && selections.length > 0) {
            const currentSelection = selections[0];
            if (overwriteActive) {
                const cellEdit = vscode.NotebookEdit.replaceCells(new vscode.NotebookRange(currentSelection.start, currentSelection.end), [{
                    kind: vscode.NotebookCellKind.Code,
                    languageId: 'python',
                    value: code,
                    outputs: [],
                    metadata: {}
                }]);
                edit.set(document.uri, [cellEdit]);
                await vscode.workspace.applyEdit(edit);
                return;
            } else {
                insertionIndex = currentSelection.end;
            }
        }

        const newCell = new vscode.NotebookCellData(vscode.NotebookCellKind.Code, code, 'python');
        const cellEdit = vscode.NotebookEdit.replaceCells(new vscode.NotebookRange(insertionIndex, insertionIndex), [newCell]);
        edit.set(document.uri, [cellEdit]);
        
        await vscode.workspace.applyEdit(edit);
    }

    /**
     * Delete a cell by index. Used for cleaning up hidden executions.
     */
    private static async deleteCell(uri: vscode.Uri, index: number) {
        const edit = new vscode.WorkspaceEdit();
        const cellEdit = vscode.NotebookEdit.replaceCells(new vscode.NotebookRange(index, index + 1), []);
        edit.set(uri, [cellEdit]);
        await vscode.workspace.applyEdit(edit);
    }

    /**
     * Fallback execution: creates a temporary cell, executes it, captures output by polling, and deletes it.
     */
    public static async executeSnippetViaCell(script: string): Promise<string> {
        const editor = this.getActiveNotebookEditor();
        const document = editor.notebook;
        const uri = document.uri;
        const insertionIndex = document.cellCount;

        const newCell = new vscode.NotebookCellData(vscode.NotebookCellKind.Code, script, 'python');
        const edit = new vscode.WorkspaceEdit();
        newCell.metadata = {
            "jupyter": { "source_hidden": true, "outputs_hidden": true },
            "inputCollapsed": true,
            "outputCollapsed": true
        };
        const cellEdit = vscode.NotebookEdit.replaceCells(new vscode.NotebookRange(insertionIndex, insertionIndex), [newCell]);
        edit.set(uri, [cellEdit]);
        await vscode.workspace.applyEdit(edit);

        const cell = document.cellAt(insertionIndex);

        try {
            await vscode.commands.executeCommand('notebook.cell.execute', {
                start: insertionIndex,
                end: insertionIndex + 1,
                document: uri
            });
            
            // Poll for outputs (max 5 seconds)
            let retries = 50;
            while (retries > 0) {
                if (cell.outputs && cell.outputs.length > 0) {
                    for (const out of cell.outputs) {
                        for (const item of out.items) {
                            if (item.mime === 'text/plain' || item.mime === 'application/vnd.code.notebook.stdout') {
                                const text = new TextDecoder().decode(item.data);
                                await this.deleteCell(uri, insertionIndex);
                                return text;
                            }
                        }
                    }
                }
                await new Promise(r => setTimeout(r, 100));
                retries--;
            }
            throw new Error("Cell execution yielded no outputs before timeout.");
        } catch (err) {
            await this.deleteCell(uri, insertionIndex);
            throw err;
        }
    }
}
