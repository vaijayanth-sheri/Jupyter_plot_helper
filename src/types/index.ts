export interface ColumnMetadata {
    name: string;
    dtype: string;
}

export interface DataFrameMetadata {
    name: string;
    columns: ColumnMetadata[];
}

export interface PlotRequest {
    dataframe: string;
    xColumn: string;
    yColumns: string[];
    library: string;
    plotType: string;
}
