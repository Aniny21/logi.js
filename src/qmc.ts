// This is a wrapper of the following repository:
// https://github.com/int-main/Quine-McCluskey (MIT License)

import { Operation, VAR } from "./operations";
import { Tokenizer } from "./tokenizer";
import { Parser } from "./parser";
import { Converter } from "./converter";
import { TruthTable } from "./truthTable";

class Petrick {
    // Petrick's method
    // (1) substitution()
    // Assigns a new single-letter variable to each distinct group of variables (identical groups share the same letter).
    // For example, [[['A', 'B'], ['C', 'D']], [['A', 'B'], ['E', 'F']]] is treated as [['A', 'B'], ['A', 'C']]
    // (2) distribute() in petrick()
    // Converts product-of-sums into sum-of-products using the distributive law
    // (3) petrick()
    // Selects the minimal pattern(s) among all generated patterns
    // (4) backSubstitution()
    // Restores the variables that were substituted in substitution()
    private allocated: Record<string, string>;
    private p: string[][][];
    constructor(p: string[][][]) {
        this.allocated = {};
        this.p = p;
    }

    public get() {
        const substitutedPIs = this.substitution(this.p);
        const sop = this.petrick(substitutedPIs);
        const result = this.backSubstitution(sop);
        return result;
    }

    private petrick(p: string[][]) {
        while (p.length > 1) {
            p[0] = this.distribute(p[0], p[1]);
            p.splice(1, 1);
        }
        // Sort the characters within each string (e.g. 'ACB' -> 'ABC'), then sort the whole array by string length
        const all_patterns = p[0].map(s => [...s].sort().join('')).sort((a, b) => a.length - b.length);
        const min_length = all_patterns[0].length;
        return all_patterns.filter(s => s.length === min_length);
    }

    private distribute(a: string[], b: string[]) {
        const result: string[] = [];
        for (let i = 0; i < a.length; i++) {
            for (let j = 0; j < b.length; j++) {
                if (a[i].includes(b[j])) {
                    result.push(a[i]);
                } else {
                    result.push(`${a[i]}${b[j]}`);
                }
            }
        }
        return result;
    }

    private substitution(p: string[][][]) {
        const newP: string[][] = [];
        for (let i = 0; i < p.length; i++) {
            for (let j = 0; j < p[i].length; j++) {
                const t = p[i][j].join('');
                // allocated maps substitute letter -> original term string, so check existence by value
                if (!Object.values(this.allocated).includes(t)) {
                    this.allocated[String.fromCharCode(65 + Object.keys(this.allocated).length)] = t;
                }
                if (!newP[i]) {
                    newP[i] = [];
                }
                newP[i][j] = Object.keys(this.allocated).find(k => this.allocated[k] === t) as string;
            }
        }
        return newP;
    }

    private backSubstitution(p: string[]) {
        const newP = Array.from({ length: p.length }, () => Array.from({ length: p[0].length }, () => '0'));
        for (let i = 0; i < p.length; i++) {
            for (let j = 0; j < p[i].length; j++) {
                newP[i][j] = this.allocated[p[i][j]];
            }
        }
        return newP;
    }
}

class QMC {
    constructor() {
    }
    // Remove don't-cares
    private refine(mtList: number[], dcList: number[]) {
        return mtList.filter(i => !dcList.includes(i));
    }

    // Extract the essential prime implicants from the prime implicant chart
    private findEPI(x: Record<string, string[]>) {
        const res: string[] = [];
        for (const i in x) {
            if (x[i].length === 1) {
                if (!res.includes(x[i][0])) {
                    res.push(x[i][0]);
                }
            }
        }
        return res;
    }

    // Convert a binary pattern into a variable list (e.g. "1010" -> ["A", "B'", "C", "D'"])
    private findVariables(x: string) {
        const varList: string[] = [];
        for (let i = 0; i < x.length; i++) {
            if (x[i] === '0') {
                varList.push(String.fromCharCode(65 + i) + "'");
            } else if (x[i] === '1') {
                varList.push(String.fromCharCode(65 + i));
            }
        }
        return varList;
    }

    // Flatten the given list
    private flatten(x: any[]) {
        return [].concat(...x);
    }

    // Find which minterms were merged (e.g. 10-1 comes from merging 9 (1001) and 11 (1011))
    private findminterms(a: string) {
        const gaps = a.split('').filter(i => i === '-').length;
        if (gaps === 0) {
            return [parseInt(a, 2)];
        }
        const x = Array.from({ length: Math.pow(2, gaps) }, (_, i) => i.toString(2).padStart(gaps, '0'));
        const temp: number[] = [];
        for (let i = 0; i < Math.pow(2, gaps); i++) {
            let temp2 = a;
            let ind = -1;
            for (const j of x[0]) {
                if (ind !== -1) {
                    ind = ind + temp2.slice(ind + 1).indexOf('-') + 1;
                } else {
                    ind = temp2.slice(ind + 1).indexOf('-');
                }
                temp2 = temp2.slice(0, ind) + j + temp2.slice(ind + 1);
            }
            temp.push(parseInt(temp2, 2));
            x.shift();
        }
        return temp;
    }

    // Check whether two minterms differ by exactly one bit
    private compare(a: string, b: string): [boolean, number | null | undefined] {
        let c = 0;
        let mismatchIndex: number | null | undefined = undefined;
        for (let i = 0; i < a.length; i++) {
            if (a[i] !== b[i]) {
                mismatchIndex = i;
                c++;
                if (c > 1) {
                    return [false, null];
                }
            }
        }
        return [true, mismatchIndex];
    }

    // Remove minterms that are already covered
    private removeTerms(chart: Record<string, string[]>, terms: string[]) {
        for (const i of terms) {
            for (const j of this.findminterms(i)) {
                if (chart[j] !== undefined) {
                    delete chart[j];
                }
            }
        }
    }

    // Comparator for numeric sort
    private sortNumber(a: number, b: number) {
        return a - b;
    }

    // Comparator for string sort
    private sortString(a: string, b: string) {
        const newA = a.replace(/'/g, '');
        const newB = b.replace(/'/g, '');
        // Shorter strings come first
        if (newA.length > newB.length) {
            return 1;
        } else if (newA.length < newB.length) {
            return -1;
        } else {
            // Same length: lexicographic order
            if (newA > newB) {
                return 1;
            } else if (newA < newB) {
                return -1;
            } else {
                // Same length and letters: compare by converting string -> binary -> decimal
                const variableRegex = /[A-Z]'?/gi;
                const aDec = parseInt(a.match(variableRegex)!.map((v) => {
                    if (v.includes("'")) { return 0 }
                    return 1;
                }).join(''), 2);
                const bDec = parseInt(b.match(variableRegex)!.map((v) => {
                    if (v.includes("'")) { return 0 }
                    return 1;
                }).join(''), 2);
                return aDec - bDec;
            }
        }
    }

    public solveFromExp(expression: string, isReturnObject = true) {
        const tokenizer = new Tokenizer(expression);
        const variableNames = tokenizer.getVariables();
        const variables: Record<string, VAR> = {};
        for (const v of variableNames) {
            variables[v] = new VAR(v);
        }
        const parser = new Parser(expression, variables);
        const tree = parser.parse();
        const truthTable = new TruthTable(tree, variables);
        const table = truthTable.get();
        const converter = new Converter();
        const trueDecimals = converter.getTrueDecimals(table);
        const result = this.solve(trueDecimals, [], false, variableNames.length);

        const newResult: (string | Operation)[] = [];

        for (const r of result) {
            const newR = (r as string).replace(/[A-Z]/gi, (match) => {
                const num = match.charCodeAt(0) - 65;
                if (num < 0) {
                    throw new Error('Invalid variable: ' + match);
                }
                return variables[Object.keys(variables)[num]].toString();
            });
            if (isReturnObject) {
                const parser = new Parser(newR, variables);
                newResult.push(parser.parse());
            } else {
                newResult.push(newR);
            }
        }
        return newResult;
    }

    public solve(mt: number[], dc: number[] = [], isReturnObject = true, variableCount?: number) {
        mt.sort(this.sortNumber);
        // No true minterms means the function is a contradiction
        if (mt.length === 0) {
            return isReturnObject ? [new Parser('0').parse()] : ['0'];
        }
        const minterms = mt.concat(dc);
        minterms.sort(this.sortNumber);
        const inferredSize = minterms.length > 0 ? minterms[minterms.length - 1].toString(2).length : 1;
        const size = Math.max(variableCount ?? 0, inferredSize, 1);
        let groups: Record<string, string[]> = {};
        const all_pi: Set<string> = new Set();

        // primary grouping starts
        for (const minterm of minterms) {
            if (groups[minterm.toString(2).split('1').length - 1]) {
                groups[minterm.toString(2).split('1').length - 1].push(minterm.toString(2).padStart(size, '0'));
            } else {
                groups[minterm.toString(2).split('1').length - 1] = [minterm.toString(2).padStart(size, '0')];
            }
        }

        while (true) {
            const tmp: Record<string, string[]> = { ...groups };
            groups = {};
            let m = 0;
            const marked = new Set();
            let should_stop = true;
            const l: string[] = Object.keys(tmp).sort();


            for (let i = 0; i < l.length - 1; i++) {
                for (const j of tmp[l[i]]) {
                    for (const k of tmp[l[i + 1]]) {
                        const res: [boolean, number | null | undefined] = this.compare(j, k);
                        if (res[0]) {
                            try {
                                if (!groups[m].includes(j.slice(0, res[1]!) + '-' + j.slice(res[1]! + 1))) {
                                    groups[m].push(j.slice(0, res[1]!) + '-' + j.slice(res[1]! + 1));
                                }
                            } catch (e) {
                                groups[m] = [j.slice(0, res[1]!) + '-' + j.slice(res[1]! + 1)];
                            }
                            should_stop = false;
                            marked.add(j);
                            marked.add(k);
                        }
                    }
                }
                m++;
            }

            const local_unmarked = new Set(this.flatten(Object.values(tmp)).filter(e => !marked.has(e)));

            for (const i of local_unmarked) {
                all_pi.add(i);
            }

            if (should_stop) {
                break;
            }
        }


        const chart: Record<string, string[]> = {};
        for (const i of all_pi) {
            const merged_minterms = this.findminterms(i);
            let y = 0;
            for (const j of this.refine(merged_minterms, dc)) {
                const x = mt.indexOf(j) * 3;
                y = x + 2;
                if (chart[j]) {
                    chart[j].push(i);
                } else {
                    chart[j] = [i];
                }
            }
        }

        const EPI = this.findEPI(chart);
        this.removeTerms(chart, EPI);

        const result: string[] = [];

        if (Object.keys(chart).length === 0) {
            const tmp = EPI.map(i => this.findVariables(i));
            const final_result = tmp.map(i => i.join('')).sort(this.sortString).join(' + ');
            if (!final_result.length) {
                result.push('1');
            } else {
                result.push(final_result);
            }
        } else {
            const pi = EPI.map(i => this.findVariables(i)).map(i => i.join(''));
            const P: Record<string, string[][]> = {};
            for (const i of Object.keys(chart)) {
                P[i] = chart[i].map(j => this.findVariables(j));
            }
            const newP = new Petrick(Object.values(P)).get();
            for (let i = 0; i < newP.length; i++) {
                // Join pi and newP[i], removing empty elements (pi may be empty)
                result.push(pi.concat(newP[i]).filter(i => i.length > 0).sort(this.sortString).join(' + '));
            }
        }

        if (isReturnObject) {
            const newResult: Operation[] = [];
            for (const r of result) {
                const parser = new Parser(r);
                newResult.push(parser.parse());
            }
            return newResult;
        } else {
            return result;
        }
    }
}

export { QMC };
