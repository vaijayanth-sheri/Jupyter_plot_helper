import { PlotRequest } from '../types';
export { PlotRequest };
import { MatplotlibGenerator } from './matplotlibGenerator';
import { SeabornGenerator } from './seabornGenerator';

export class CodeGeneratorFactory {
    static generateCode(request: PlotRequest): string {
        switch (request.library.toLowerCase()) {
            case 'seaborn':
                return new SeabornGenerator().generate(request);
            case 'matplotlib':
            default:
                return new MatplotlibGenerator().generate(request);
        }
    }
}

export { BaseGenerator } from './baseGenerator';
