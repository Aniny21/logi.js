type Table = {
    [key: string]: number;
    result: number;
}

class Converter {
    constructor() {
    }
    // Get the true rows of the truth table as binary strings
    getTrueBinaries(truthTable: Table[]) {
        let binaryValues: string[] = [];
        truthTable.filter((row) => row.result === 1).map((row) => {
            let binaryValue = '';
            for (let [key, value] of Object.entries(row)) {
                if (key !== 'result') {
                    binaryValue += value;
                }
            }
            binaryValues.push(binaryValue);
        });
        return binaryValues;
    }
    // Get the false rows of the truth table as binary strings
    getFalseBinaries(truthTable: Table[]) {
        let binaryValues: string[] = [];
        truthTable.filter((row) => row.result === 0).map((row) => {
            let binaryValue = '';
            for (let [key, value] of Object.entries(row)) {
                if (key !== 'result') {
                    binaryValue += value;
                }
            }
            binaryValues.push(binaryValue);
        });
        return binaryValues;
    }
    // Get the true rows of the truth table as decimal numbers
    getTrueDecimals(truthTable: Table[]) {
        return this.getTrueBinaries(truthTable).map((binary) => this.binToDec(binary));
    }
    // Get the false rows of the truth table as decimal numbers
    getFalseDecimals(truthTable: Table[]) {
        return this.getFalseBinaries(truthTable).map((binary) => this.binToDec(binary));
    }
    // Convert a binary string to a decimal number
    binToDec(binaryString: string) {
        return parseInt(binaryString, 2);
    }
    // Convert a decimal string to a binary string
    decToBin(decimalString: string) {
        return parseInt(decimalString, 10).toString(2);
    }
}

export { Converter };