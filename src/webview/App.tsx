import * as React from 'react';
import { useState, useEffect } from 'react';
import './style.css';

// Make sure IDE knows about the VS Code API
declare const acquireVsCodeApi: any;
const vscode = acquireVsCodeApi();

export const App = () => {
    const [dataframes, setDataframes] = useState<{name: string, columns: {name: string, dtype: string}[]}[]>([]);
    const [selectedDf, setSelectedDf] = useState<string>('');
    const [selectedX, setSelectedX] = useState<string>('');
    const [selectedY, setSelectedY] = useState<string[]>([]);
    const [library, setLibrary] = useState<string>('matplotlib');
    const [plotType, setPlotType] = useState<string>('line');
    const [error, setError] = useState<string | null>(null);
    const [notebookName, setNotebookName] = useState<string>('');

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            const message = event.data;
            switch (message.command) {
                case 'set_dataframes':
                    setDataframes(message.data);
                    if (message.notebookName) {
                        setNotebookName(message.notebookName);
                    }
                    if (message.data.length > 0) {
                        const firstDf = message.data[0];
                        setSelectedDf(firstDf.name);
                        if (firstDf.columns.length > 0) {
                            setSelectedX(firstDf.columns[0].name);
                            setSelectedY([firstDf.columns.length > 1 ? firstDf.columns[1].name : firstDf.columns[0].name]);
                        }
                    }
                    setError(null);
                    break;
                case 'error':
                    setError(message.data);
                    break;
            }
        };
        window.addEventListener('message', handleMessage);
        
        // Request init data from extension
        vscode.postMessage({ command: 'requestDataFrames' });
        
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    const activeDf = dataframes.find(df => df.name === selectedDf);
    const columns = activeDf ? activeDf.columns : [];

    const handleGenerate = () => {
        if (!selectedDf) {
            setError('Please select a dataframe.');
            return;
        }
        if (!selectedX) {
            setError('Please select an X-axis column.');
            return;
        }
        if (selectedY.length === 0 || selectedY.some(y => !y)) {
            setError('Please ensure all Y-axis columns are selected.');
            return;
        }
        
        vscode.postMessage({
            command: 'generatePlot',
            data: {
                dataframe: selectedDf,
                xColumn: selectedX,
                yColumns: selectedY,
                library,
                plotType
            }
        });
    };

    const handleReload = () => {
        setDataframes([]);
        setSelectedDf('');
        setSelectedX('');
        setSelectedY([]);
        setError(null);
        vscode.postMessage({ command: 'requestDataFrames' });
    };

    return (
        <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Plot Builder</h2>
                <button 
                    onClick={handleReload} 
                    style={{ backgroundColor: 'transparent', color: 'inherit', padding: '2px 8px', cursor: 'pointer', border: '1px solid var(--vscode-dropdown-border)' }}
                    title="Reload DataFrames"
                >
                    ↻
                </button>
            </div>
            
            {notebookName && (
                <div style={{ fontSize: '11px', color: 'var(--vscode-descriptionForeground)', marginBottom: '15px', fontStyle: 'italic' }}>
                    Currently connected to: <span style={{ fontWeight: 'bold' }}>{notebookName}</span>
                </div>
            )}
            
            {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
            
            <div className="field-group">
                <label>DataFrame</label>
                <select value={selectedDf} onChange={e => {
                    const val = e.target.value;
                    setSelectedDf(val);
                    const newActiveDf = dataframes.find(df => df.name === val);
                    if (newActiveDf && newActiveDf.columns.length > 0) {
                        setSelectedX(newActiveDf.columns[0].name);
                        setSelectedY([newActiveDf.columns.length > 1 ? newActiveDf.columns[1].name : newActiveDf.columns[0].name]);
                    } else {
                        setSelectedX('');
                        setSelectedY([]);
                    }
                }}>
                    {dataframes.map(df => (
                        <option key={df.name} value={df.name}>{df.name}</option>
                    ))}
                </select>
            </div>

            <div className="field-group">
                <label>X-Axis</label>
                <select value={selectedX} onChange={e => setSelectedX(e.target.value)}>
                    {columns.map(col => (
                        <option key={col.name} value={col.name}>{col.name} ({col.dtype})</option>
                    ))}
                </select>
            </div>

            <div className="field-group">
                <label>Y-Axis</label>
                {selectedY.map((yVal, index) => (
                    <div key={index} style={{ display: 'flex', marginBottom: '5px' }}>
                        <select 
                            value={yVal} 
                            onChange={e => {
                                const newY = [...selectedY];
                                newY[index] = e.target.value;
                                setSelectedY(newY);
                            }}
                            style={{ flex: 1 }}
                        >
                            {columns.map(col => (
                                <option key={col.name} value={col.name}>{col.name} ({col.dtype})</option>
                            ))}
                        </select>
                        {selectedY.length > 1 && (
                            <button 
                                onClick={() => {
                                    const newY = selectedY.filter((_, i) => i !== index);
                                    setSelectedY(newY);
                                }}
                                style={{ marginLeft: '5px', padding: '0 8px', backgroundColor: 'var(--vscode-errorForeground)' }}
                            >×</button>
                        )}
                    </div>
                ))}
                
                {selectedY.length < 5 && columns.length > 0 && (
                    <button 
                        onClick={() => setSelectedY([...selectedY, columns[0].name])}
                        style={{ alignSelf: 'flex-start', fontSize: '12px', padding: '4px 8px' }}
                    >
                        + Add Y-Axis
                    </button>
                )}
            </div>

            <div className="field-group">
                <label>Library</label>
                <select value={library} onChange={e => setLibrary(e.target.value)}>
                    <option value="matplotlib">Matplotlib</option>
                    <option value="seaborn">Seaborn</option>
                </select>
            </div>

            <div className="field-group">
                <label>Plot Type</label>
                <select value={plotType} onChange={e => setPlotType(e.target.value)}>
                    <option value="line">Line</option>
                    <option value="bar">Bar</option>
                    <option value="scatter">Scatter</option>
                </select>
            </div>

            <button onClick={handleGenerate} className="vscode-button" style={{ marginTop: '10px' }}>
                Generate code for this Plot
            </button>
        </div>
    );
};

export class ErrorBoundary extends React.Component<{children: any}, {hasError: boolean, errorText: string}> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false, errorText: "" };
    }

    static getDerivedStateFromError(error: any) {
        return { hasError: true, errorText: error.toString() };
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{ padding: '20px', color: 'red', fontFamily: 'sans-serif' }}>
                    <h2>Plot Builder Render Error</h2>
                    <p>React encountered an unhandled exception.</p>
                    <pre style={{ fontSize: '10px' }}>{this.state.errorText}</pre>
                </div>
            );
        }
        return this.props.children;
    }
}

export default function AppWrapper() {
    return (
        <ErrorBoundary>
            <App />
        </ErrorBoundary>
    );
}
