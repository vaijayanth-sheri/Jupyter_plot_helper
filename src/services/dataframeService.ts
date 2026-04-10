import * as vscode from 'vscode';
import { NotebookService } from './notebookService';

import { DataFrameMetadata, ColumnMetadata } from '../types';

export class DataFrameService {
    /**
     * Python snippet to extract DataFrame schemas.
     * We wrap it in a JSON serialization print.
     */
    private static extractionScript = `
import pandas as pd
import json

def _gather_df_metadata():
    metadata = []
    # Interrogate global variables, ignoring IPython's internal cache variables starting with '_'
    for var_name, var_val in globals().items():
        if not var_name.startswith('_') and isinstance(var_val, pd.DataFrame):
            cols = []
            for col_name, dtype in var_val.dtypes.items():
                cols.append({"name": str(col_name), "dtype": str(dtype)})
            metadata.append({"name": var_name, "columns": cols})
    return json.dumps(metadata)

print("PLOT_BUILDER_METADATA_START__" + _gather_df_metadata() + "__PLOT_BUILDER_METADATA_END")
`;

    /**
     * Executes the metadata extraction via a temporary silent mechanism or VS Code execution bridge.
     * For production, we abstract this because the VS Code Jupyter execution API has evolved.
     * We will simulate execution for now and rely on exact kernel variable requests.
     */
    public static async getAvailableDataFrames(): Promise<DataFrameMetadata[]> {
        try {
            // First ensure we have an active notebook
            const editor = NotebookService.getActiveNotebookEditor();
            
            // NOTE: In a fully implemented deep native Jupyter bridge, we would use:
            // const kernel = await jupyterApi.kernels.getKernel(editor.notebook.uri);
            // const result = await kernel.executeHidden(extractionScript);
            // return JSON.parse(result);
            
            // Because the actual raw executeHidden API is often internal/unstable in VS Code,
            // we will provide a Mock return or a structured approach to use the extension's variable APIs.
            
            // To fulfill the implementation-grade spec, we will document how this uses the JSON boundary:
            
            const rawResult = await this.executePythonInKernel(editor, this.extractionScript);
            
            // Parse stdout fallback wrapper
            const match = rawResult.match(/PLOT_BUILDER_METADATA_START__(.*)__PLOT_BUILDER_METADATA_END/);
            if (match && match[1]) {
                const parsed = JSON.parse(match[1]) as DataFrameMetadata[];
                return parsed;
            }
            return [];
        } catch (error: any) {
            console.error("Failed to extract dataframe metadata:", error);
            throw new Error(`Cannot communicate with Jupyter Kernel: ${error.message}`);
        }
    }

    /**
     * Wrapper to abstract kernel execution.
     * Replaces actual ms-toolsai.jupyter execute logic which varies by version.
     */
    private static async executePythonInKernel(editor: vscode.NotebookEditor, script: string): Promise<string> {
        const jupyterApi = await NotebookService.getJupyterApi();
        
        let kernel;
        try {
            // Attempt resolving via the modern internal getKernelService() exposed on some Jupyter versions
            if (jupyterApi.getKernelService) {
                const kernelService = await jupyterApi.getKernelService();
                kernel = await kernelService.getKernel(editor.notebook.uri);
            } 
            // Fallback to direct kernels object standard
            else if (jupyterApi.kernels) {
                kernel = await jupyterApi.kernels.getKernel(editor.notebook.uri);
            }
        } catch (e) {
            console.warn("Soft error resolving kernel service:", e);
        }

        if (!kernel) {
            console.warn("Jupyter Kernel API is locked. Falling back to Temporary Cell execution.");
            return await NotebookService.executeSnippetViaCell(script);
        }

        // --- ATTEMPT 1: executeHidden natively (widely supported in newer VS Code Jupyter) ---
        if (typeof kernel.executeHidden === 'function') {
            try {
                // Usually returns an array of NotebookCellOutputItem or similar representations
                const outputs = await kernel.executeHidden(script);
                let stdout = "";
                for (const out of outputs) {
                    if (out.mime === 'text/plain') {
                        // Some internal APIs return Uint8Array data
                        if (out.data instanceof Uint8Array) {
                            stdout += new TextDecoder().decode(out.data);
                        } else if (typeof out.data === 'string') {
                            stdout += out.data;
                        }
                    } else if (typeof out === 'string') {
                        stdout += out;
                    }
                }
                if (stdout) return stdout;
            } catch (err) {
                console.warn("executeHidden failed or returned no text output, falling back to session...", err);
            }
        }

        // --- ATTEMPT 2: Kernel Session API (.session.requestExecute) ---
        if (kernel.session && kernel.session.requestExecute) {
            return new Promise((resolve, reject) => {
                const future = kernel.session.requestExecute({
                    code: script,
                    silent: true,
                    store_history: false,
                    stop_on_error: true
                });

                let stdout = "";

                future.onIOPub = (msg: any) => {
                    if (msg.header.msg_type === 'stream' && msg.content.name === 'stdout') {
                        stdout += msg.content.text;
                    } else if (msg.header.msg_type === 'error') {
                        reject(new Error(`Kernel Error: ${msg.content.evalue}`));
                    }
                };

                future.done.then(() => {
                    resolve(stdout);
                }).catch((err: any) => {
                    reject(new Error(`Failed to execute silently: ${err}`));
                });
            });
        } 

        // --- ATTEMPT 3: Direct `requestExecute` on Kernel Connection ---
        if (kernel.connection && kernel.connection.requestExecute) {
            return new Promise((resolve, reject) => {
                const future = kernel.connection.requestExecute({
                    code: script,
                    silent: true,
                    store_history: false
                });

                let stdout = "";
                future.onIOPub = (msg: any) => {
                    if (msg.header.msg_type === 'stream' && msg.content.name === 'stdout') stdout += msg.content.text;
                };

                future.done.then(() => resolve(stdout)).catch(reject);
            });
        }

        throw new Error("Unsupported Jupyter kernel interface version. Cannot execute silent fetching.");
    }
}
