import * as vscode from 'vscode';
import { PlotBuilderProvider } from './plotBuilderProvider';

export function activate(context: vscode.ExtensionContext) {
    console.log('Plot Builder extension is now active!');

    const provider = new PlotBuilderProvider(context.extensionUri);

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(PlotBuilderProvider.viewType, provider)
    );

    // Keep the command to manually focus the sidebar if needed
    const disposable = vscode.commands.registerCommand('plot-builder.start', () => {
        vscode.commands.executeCommand('plot-builder.sidebar.focus');
    });

    context.subscriptions.push(disposable);
}

export function deactivate() {}
