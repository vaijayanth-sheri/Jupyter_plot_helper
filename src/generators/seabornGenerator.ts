import { BaseGenerator } from './baseGenerator';
import { PlotRequest } from '../types';

export class SeabornGenerator extends BaseGenerator {
    generate(request: PlotRequest): string {
        const dfName = request.dataframe;
        const xCol = this.sanitizeColumn(request.xColumn);
        const yCols = request.yColumns.map((c: string) => this.sanitizeColumn(c));
        const title = this.buildTitle(request);
        
        let code = `import matplotlib.pyplot as plt\n`;
        code += `import seaborn as sns\n\n`;
        code += `# Apply Seaborn styling\n`;
        code += `sns.set_theme(style="whitegrid")\n\n`;
        code += `fig, ax = plt.subplots(figsize=(10, 6))\n\n`;

        if (yCols.length === 1) {
            code += `sns.${request.plotType}plot(data=${dfName}, x='${xCol}', y='${yCols[0]}', ax=ax)\n`;
        } else {
            // For multiple y-columns in seaborn, we usually need to melt the dataframe 
            // or plot them successively. Let's melt it cleanly.
            code += `# Melting dataframe for seaborn multi-series plotting\n`;
            code += `melted_df = ${dfName}.melt(id_vars=['${xCol}'], value_vars=[${yCols.map(y => `'${y}'`).join(', ')}], var_name='Metric', value_name='Value')\n\n`;
            
            const hueArg = `hue='Metric'`;
            
            if (request.plotType === 'bar') {
                code += `sns.barplot(data=melted_df, x='${xCol}', y='Value', ${hueArg}, ax=ax)\n`;
            } else if (request.plotType === 'scatter') {
                code += `sns.scatterplot(data=melted_df, x='${xCol}', y='Value', ${hueArg}, ax=ax)\n`;
            } else {
                code += `sns.lineplot(data=melted_df, x='${xCol}', y='Value', ${hueArg}, marker='o', ax=ax)\n`;
            }
        }

        code += `\n# Labels and Title\n`;
        code += `ax.set_title('${title}', fontsize=14, pad=15)\n`;
        code += `ax.set_xlabel('${xCol}', fontsize=12)\n`;
        
        const ylabel = yCols.length === 1 ? yCols[0] : 'Values';
        code += `ax.set_ylabel('${ylabel}', fontsize=12)\n`;

        code += `\n# Layout optimization\n`;
        code += `sns.despine()\n`;
        code += `plt.tight_layout()\n`;
        code += `plt.show()\n`;

        return code;
    }
}
