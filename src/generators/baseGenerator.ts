import { PlotRequest } from '../types';

export abstract class BaseGenerator {
    abstract generate(request: PlotRequest): string;
    
    protected sanitizeColumn(col: string): string {
        // Ensures no malicious code injection from column names
        return col.replace(/['"\\]/g, '');
    }

    protected buildTitle(request: PlotRequest): string {
        if (request.yColumns.length === 1) {
            return `${request.yColumns[0]} vs ${request.xColumn}`;
        }
        return `Comparison of ${request.yColumns.length} metrics vs ${request.xColumn}`;
    }
}
