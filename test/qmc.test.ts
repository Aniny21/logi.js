import { QMC } from '../src/qmc';

test('QMC', () => {
    const qmc = new QMC();

    // Normal case (with essential prime implicants and other prime implicants)
    let mt = [4, 8, 10, 11, 12, 15];
    let dc = [9, 14];
    let result = qmc.solve(mt, dc).map((r) => r.toString());
    let expected = ["A * ~B + A * C + B * ~C * ~D", "A * C + A * ~D + B * ~C * ~D"];
    expect(result).toEqual(expected);

    // Without essential prime implicants
    mt = [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14];
    dc = [];
    result = qmc.solve(mt, dc).map((r) => r.toString());
    expected = ["A * ~B + ~A * D + B * ~D", "~A * B + A * ~D + ~B * D"];
    expect(result).toEqual(expected);

    // Miscellaneous cases
    mt = [0, 1, 2, 5, 6, 7];
    dc = [];
    result = qmc.solve(mt, dc).map((r) => r.toString());
    expected = ["~A * ~B + A * C + B * ~C", "A * B + ~A * ~C + ~B * C"];
    expect(result).toEqual(expected);

    // Solve directly from an expression
    let exp = "A ^ B";
    result = qmc.solveFromExp(exp).map((r) => r.toString());
    expected = ["~A * B + A * ~B"];
    expect(result).toEqual(expected);

    exp = "~A * B";
    result = qmc.solveFromExp(exp).map((r) => r.toString());
    expected = ["~A * B"];
    expect(result).toEqual(expected);

    exp = "~A";
    result = qmc.solveFromExp(exp).map((r) => r.toString());
    expected = ["~A"];
    expect(result).toEqual(expected);

    exp = "A";
    result = qmc.solveFromExp(exp).map((r) => r.toString());
    expected = ["A"];
    expect(result).toEqual(expected);

    exp = "~A * ~B * C";
    result = qmc.solveFromExp(exp).map((r) => r.toString());
    expected = ["~A * ~B * C"];
    expect(result).toEqual(expected);

    // Result is a tautology
    exp = "A*B + A*!B + !A*B + !A*!B";
    result = qmc.solveFromExp(exp).map((r) => r.toString());
    expected = ["1"];
    expect(result).toEqual(expected);

    // Variables not starting from A
    exp = "BC + EF";
    result = qmc.solveFromExp(exp).map((r) => r.toString());
    expected = ["B * C + E * F"];
    expect(result).toEqual(expected);

    // String output mode
    exp = "B ^ D";
    let stringResult = qmc.solveFromExp(exp, false);
    expected = ["B'D + BD'"];
    expect(stringResult).toEqual(expected);
});

// Regression: contradictions must simplify to '0'
test('QMC: contradiction simplifies to 0', () => {
    const qmc = new QMC();

    let result = qmc.solveFromExp("A * ~A").map((r) => r.toString());
    expect(result).toEqual(["0"]);

    result = qmc.solveFromExp("A * ~A * B").map((r) => r.toString());
    expect(result).toEqual(["0"]);

    // solve() with an empty minterm list
    expect(qmc.solve([], [], false, 2)).toEqual(["0"]);
    expect(qmc.solve([], [], true, 2).map((r) => r.toString())).toEqual(["0"]);

    // A don't-care-only case is also treated as a contradiction
    expect(qmc.solve([], [0, 1, 2, 3], false, 2)).toEqual(["0"]);

    // Tautologies still simplify to '1'
    result = qmc.solveFromExp("A + ~A").map((r) => r.toString());
    expect(result).toEqual(["1"]);
});

// Regression: Petrick's method with don't-cares
// The old implementation crashed due to a key/value mix-up in the allocation map
test('QMC: Petrick with dont-cares', () => {
    const qmc = new QMC();

    expect(qmc.solve([2], [0, 3], false, 2)).toEqual(["B'", "A"]);
    expect(qmc.solve([2], [0, 3], true, 2).map((r) => r.toString())).toEqual(["~B", "A"]);
});
