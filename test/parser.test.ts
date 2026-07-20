import { VAR } from "../src/operations";
import { Parser } from '../src/parser';

test('Parser', () => {
    const A = new VAR("A");
    const B = new VAR("B");
    const C = new VAR("C");
    const D = new VAR("D");


    let exp = "(A + B) * (C + D)";
    let parser = new Parser(exp, { A, B, C, D });
    let result = parser.parse();
    expect(result.toString()).toBe("( A + B ) * ( C + D )");
    
    exp = "AB + BC + CD";
    parser = new Parser(exp, { A, B, C, D });
    result = parser.parse();
    expect(result.toString()).toBe("A * B + B * C + C * D");

    exp = "(A OR B') & (~C | 1) ⋃ false";
    parser = new Parser(exp, { A, B, C, D });
    result = parser.parse();
    expect(result.toString()).toBe("( A + ~B ) * ( ~C + 1 ) + 0");

    exp = "(A+~B)(A~C+~D)+~ABCD";
    parser = new Parser(exp, { A, B, C, D });
    result = parser.parse();
    expect(result.toString()).toBe("( A + ~B ) * ( A * ~C + ~D ) + ~A * B * C * D");
    expect(result.toObjectString()).toBe("new OR(new AND(new OR(A, new NOT(B)), new OR(new AND(A, new NOT(C)), new NOT(D))), new AND(new NOT(A), B, C, D))");
    expect(result.toTex()).toBe("( A + \\overline{B} ) \\cdot ( A \\cdot \\overline{C} + \\overline{D} ) + \\overline{A} \\cdot B \\cdot C \\cdot D");

    // 変数指定がない場合
    exp = "A ^ B";
    parser = new Parser(exp);
    result = parser.parse();
    expect(result.toString()).toBe("A ^ B");

    exp = "A*B + A*!B + !A*B + !A*!B";
    parser = new Parser(exp);
    result = parser.parse();
    expect(result.toString()).toBe("A * B + A * ~B + ~A * B + ~A * ~B");

    // 変数が途中から始まる場合
    exp = "BC + EF";
    parser = new Parser(exp);
    result = parser.parse();
    expect(result.toString()).toBe("B * C + E * F");
});

// NOT(複合式)が左オペランドの場合に右オペランドが消えないことの検証 (regression)
test('Parser: NOT of compound expression as left operand', () => {
    const A = new VAR("A");
    const B = new VAR("B");
    const C = new VAR("C");

    let parser = new Parser("~(A*B)*C", { A, B, C });
    let result = parser.parse();
    expect(result.toString()).toBe("~( A * B ) * C");
    // C=0なら必ず0
    A.setValue(0); B.setValue(0); C.setValue(0);
    expect(result.calculate()).toBe(0);
    A.setValue(0); B.setValue(0); C.setValue(1);
    expect(result.calculate()).toBe(1);
    A.setValue(1); B.setValue(1); C.setValue(1);
    expect(result.calculate()).toBe(0);

    parser = new Parser("~(A+B)+C", { A, B, C });
    result = parser.parse();
    expect(result.toString()).toBe("~( A + B ) + C");
    A.setValue(0); B.setValue(0); C.setValue(1);
    expect(result.calculate()).toBe(1);
    A.setValue(1); B.setValue(0); C.setValue(1);
    expect(result.calculate()).toBe(1);

    parser = new Parser("~(A^B)^C", { A, B, C });
    result = parser.parse();
    expect(result.toString()).toBe("~(A ^ B) ^ C");
    A.setValue(1); B.setValue(0); C.setValue(1);
    expect(result.calculate()).toBe(1);

    // ド・モルガンの同値性: ~(A+B)+C と ~A*~B+C が全パターンで一致
    const left = new Parser("~(A+B)+C", { A, B, C }).parse();
    const right = new Parser("~A*~B+C", { A, B, C }).parse();
    for (let i = 0; i < 8; i++) {
        A.setValue(((i >> 2) & 1) as 0 | 1);
        B.setValue(((i >> 1) & 1) as 0 | 1);
        C.setValue((i & 1) as 0 | 1);
        expect(left.calculate()).toBe(right.calculate());
    }
});
