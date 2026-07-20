import { Tokenizer } from "../src/tokenizer";

test('Tokenizer', () => {
    let expression = "AB + EF";
    let tokenizer = new Tokenizer(expression);
    let variables = tokenizer.getVariables();
    let expected = ["A", "B", "E", "F"];
    expect(variables).toEqual(expected);
    let tokens = tokenizer.getTokens();
    expected = ["A", "*", "B", "+", "E", "*", "F"];
    expect(tokens).toEqual(expected);

    expression = "~A ^ B'";
    tokenizer = new Tokenizer(expression);
    tokens = tokenizer.getTokens();
    expected = ["~", "A", "^", "~", "B"];
    expect(tokens).toEqual(expected);

    expression = "A ^ (~B + C)D";
    tokenizer = new Tokenizer(
        expression,
        { andToken: "&", orToken: "|", notToken: "!", xorToken: "⊕", leftParenthesisToken: "{", rightParenthesisToken: "}" }
    );
    tokens = tokenizer.getTokens();
    expected = ["A", "⊕", "{", "!", "B", "|", "C", "}", "&", "D"];
    expect(tokens).toEqual(expected);
});

// Regression: two-character aliases '&&' and '||' must be parsed as single operators
test('Tokenizer: two-character aliases && and ||', () => {
    let tokenizer = new Tokenizer("A && B");
    expect(tokenizer.getTokens()).toEqual(["A", "*", "B"]);

    tokenizer = new Tokenizer("A || B");
    expect(tokenizer.getTokens()).toEqual(["A", "+", "B"]);

    tokenizer = new Tokenizer("A && B || ~C");
    expect(tokenizer.getTokens()).toEqual(["A", "*", "B", "+", "~", "C"]);

    // With custom tokens
    tokenizer = new Tokenizer(
        "A && B || ~C",
        { andToken: "&", orToken: "|", notToken: "!", xorToken: "⊕", leftParenthesisToken: "{", rightParenthesisToken: "}" }
    );
    expect(tokenizer.getTokens()).toEqual(["A", "&", "B", "|", "!", "C"]);
});
