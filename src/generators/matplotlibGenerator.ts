import { BaseGenerator } from './baseGenerator';
import { PlotRequest } from '../types';

export class MatplotlibGenerator extends BaseGenerator {
    generate(request: PlotRequest): string {
        const dfName = request.dataframe;
        const xCol = this.sanitizeColumn(request.xColumn);
        const yCols = request.yColumns.map(c => this.sanitizeColumn(c));
        const title = this.buildTitle(request);
        
        let code = `import matplotlib.pyplot as plt\n\n`;
        code += `# Setup figure and axis\n`;
        code += `fig, ax = plt.subplots(figsize=(10, 6))\n\n`;

        if (request.plotType === 'bar') {
            // Matplotlib bar plots are slightly more complex for multiple series
            if (yCols.length === 1) {
                code += `ax.bar(${dfName}['${xCol}'], ${dfName}['${yCols[0]}'], label='${yCols[0]}')\n`;
            } else {
                code += `# Matplotlib grouped bar plot requires width adjustments;\n`;
                code += `# Using pandas built-in plotting for simplicity with multiple bars\n`;
                code += `${dfName}.plot(x='${xCol}', y=[${yCols.map(y => `'${y}'`).join(', ')}], kind='bar', ax=ax)\n`;
            }
        } else if (request.plotType === 'scatter') {
            yCols.forEach(yCol => {
                code += `ax.scatter(${dfName}['${xCol}'], ${dfName}['${yCol}'], label='${yCol}', alpha=0.7)\n`;
            });
        } else {
            // Default to line
            yCols.forEach(yCol => {
                code += `ax.plot(${dfName}['${xCol}'], ${dfName}['${yCol}'], label='${yCol}', marker='o')\n`;
            });
        }

        code += `\n# Labels and Title\n`;
        code += `ax.set_title('${title}', fontsize=14, pad=15)\n`;
        code += `ax.set_xlabel('${xCol}', fontsize=12)\n`;
        code += `ax.set_ylabel('Values', fontsize=12)\n`;

        if (yCols.length > 1 || request.plotType === 'scatter') {
            code += `\n# Legend configuration\n`;
            code += `ax.legend(title='Metrics')\n`;
        }

        code += `\n# Layout optimization\n`;
        code += `plt.tight_layout()\n`;
        code += `plt.show()\n`;

        return code;
    }
}
