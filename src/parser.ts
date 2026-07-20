import { Tokenizer } from './tokenizer';
import { NumBoolean, Token, Value, VAR, AND, OR, NOT, XOR, TRUE, FALSE, Operation } from './operations';
import { andToken, orToken, notToken, xorToken, leftParenthesisToken, rightParenthesisToken } from './defaultTokens';

class Parser {
    private variables: Record<string, Value>;
    private variableNames: string[];
    private tokens: string[];
    private OperateTable: Record<string, any>;
    constructor(expression: string, variables: Record<string, Value> = {}) {
        // If no variables are given, extract them from the expression
        if (Object.keys(variables).length === 0) {
            const tokenizer = new Tokenizer(expression);
            this.variableNames = tokenizer.getVariables();
            const newVariables: Record<string, Value> = {};
            for (const variable of this.variableNames) {
                newVariables[variable] = new VAR(variable);
            }
            this.variables = newVariables;
        } else {
            this.variables = variables;
            this.variableNames = Object.keys(variables).map(key => variables[key].toString());
        }

        // Split the expression into tokens
        this.tokens = new Tokenizer(expression).getTokens();
        // Define operator precedence and associativity
        this.OperateTable = {
            [leftParenthesisToken]: {
                Order: 20, Type: "state", Arity: 0, AssocLow: "",
                fn: function () { }
            },
            [rightParenthesisToken]: {
                Order: 20, Type: "state", Arity: 0, AssocLow: "",
                fn: function () { }
            },
            [notToken]: {
                Order: 15, Type: "op", Arity: 1, AssocLow: "R",
                fn: function (_L: NumBoolean) { return ~_L; }
            },
            [andToken]: {
                Order: 8, Type: "op", Arity: 2, AssocLow: "L",
                fn: function (_L: NumBoolean, _R: NumBoolean) { return _L & _R; }
            },
            [xorToken]: {
                Order: 7, Type: "op", Arity: 2, AssocLow: "L",
                fn: function (_L: NumBoolean, _R: NumBoolean) { return _L ^ _R; }
            },
            [orToken]: {
                Order: 6, Type: "op", Arity: 2, AssocLow: "L",
                fn: function (_L: NumBoolean, _R: NumBoolean) { return _L | _R; }
            }
        };
    }

    public parse() {
        const rpn = this.generateRPN(this.tokens.join(' '))!;
        const stack: Token[] = [];
        for (const token of rpn.split(' ')) {
            if (this.variableNames.includes(token)) {
                stack.push(this.getVariableByName(token)!);
            } else {
                switch (token) {
                    case notToken:
                        stack.push(new NOT(stack.pop()!));
                        break;
                    case andToken:
                        {
                            const right = stack.pop();
                            const left = stack.pop();
                            if (left instanceof AND) {
                                left.push(right!);
                                stack.push(left);
                            } else {
                                stack.push(new AND(left!, right!));
                            }
                        }
                        break;
                    case orToken:
                        {
                            const right = stack.pop();
                            const left = stack.pop();
                            if (left instanceof OR) {
                                left.push(right!);
                                stack.push(left);
                            } else {
                                stack.push(new OR(left!, right!));
                            }
                        }
                        break;
                    case xorToken:
                        {
                            const right = stack.pop();
                            const left = stack.pop();
                            if (left instanceof XOR) {
                                left.push(right!);
                                stack.push(left);
                            } else {
                                stack.push(new XOR(left!, right!));
                            }
                        }
                        break;
                    case '1':
                        stack.push(new TRUE());
                        break;
                    case '0':
                        stack.push(new FALSE());
                        break;
                    default:
                        throw new Error(`Unknown token: ${token}`);
                }
            }
        }
        return stack.pop() as Operation;
    }

    private getVariableByName(name: string) {
        let variable: Value | undefined;
        Object.keys(this.variables).forEach(key => {
            if (this.variables[key].toString() === name) {
                variable = this.variables[key];
            }
        });
        return variable;
    }

    // Original: https://github.com/spica-git/ReversePolishNotation (MIT License)
    // Reference: https://qiita.com/spica/items/6babc851c8d02a5cec7d
    private generateRPN(exp: string) {
        const Polish: string[] = []; /// Output queue for the parse result
        const ope_stack: string[][] = [[]]; /// Operator stack
        let depth = 0; /// Parenthesis nesting depth
        let unary = true; // Unary operator check (e.g. signs)

        do {
            // Strip leading whitespace and commas
            exp = exp.replace(/^(\s|,)+/, "");
            if (exp.length === 0) { break; }

            // Operator stack for the current depth
            ope_stack[depth] = ope_stack[depth] || [];

            // Extract a variable or Boolean literal
            const g = exp.match(/^[A-Z0-1]/i);
            if (g != null) {
                Polish.push(g[0]);
                exp = exp.substring(g[0].length);
                unary = false;
                continue;
            }

            // Extract an operator
            let op: string | null = null;
            for (const key in this.OperateTable) {
                if (exp.indexOf(key) === 0) {
                    op = key;
                    exp = exp.substring(key.length);
                    break;
                }
            }

            if (op == null) {
                throw new Error("illegal expression:" + exp.substring(0, 10) + " ...");
            }

            /// Build the stack, considering:
            /// - each operator's precedence
            /// - treating signs as unary operators
            switch (op) {
                default:
                    // Push onto the top of the operator stack when:
                    // - the stack is empty
                    // - the operator has higher precedence than the one on top of the stack
                    // - the precedence is equal and the operator is right-associative
                    if (ope_stack[depth].length === 0 ||
                        this.OperateTable[op].Order > this.OperateTable[ope_stack[depth][0]].Order ||
                        (this.OperateTable[op].Order === this.OperateTable[ope_stack[depth][0]].Order
                            && this.OperateTable[op].AssocLow === "R")
                    ) {
                        ope_stack[depth].unshift(op);
                    }
                    // Move operators to the output queue
                    else {
                        // Pop all operators with equal or higher precedence from the stack onto the output
                        // (equal-precedence operators are popped unless the incoming operator is right-associative)
                        while (ope_stack[depth].length > 0) {
                            const ope = ope_stack[depth].shift()!;
                            // While the popped operator's precedence is equal to or higher than the incoming operator's, keep sending it to the output
                            if (this.OperateTable[ope].Order >= this.OperateTable[op].Order) {
                                Polish.push(ope);
                                continue;
                            }
                            else {
                                // Lower precedence: put it back on the stack
                                ope_stack[depth].unshift(ope);
                                break;
                            }
                        }
                        ope_stack[depth].unshift(op);
                    }
                    unary = true;
                    break;

                // Parentheses are special: handled via nesting
                case "(":
                    depth++;
                    unary = true;
                    break;

                case ")":
                    while (ope_stack[depth].length > 0) { /// Flush the operator stack
                        Polish.push(ope_stack[depth].shift()!);
                    }
                    if (--depth < 0) {
                        // Too many closing parentheses
                        throw new Error("too much ')'");
                    }
                    unary = false; /// Right after a closing parenthesis, the next token is not a unary sign
                    break;
            }
        } while (exp.length > 0)

        if (depth > 0) {
            console.warn({ message: "too much '('", rest_exp: exp });
        }
        else if (exp.length > 0) {
            console.warn({ message: "generate unifinished", rest_exp: exp });
        }
        else {
            while (ope_stack[depth].length > 0) {
                Polish.push(ope_stack[depth].shift()!);
            }
            return Polish.join(" ");
        }
        return null;
    }
}

export { Parser };