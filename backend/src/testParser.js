import Lexer from "./lexer/Lexer.js";
import Parser from "./parser/Parser.js";

const code = `
let i = 1;

i = i + 1;
`;

const lexer = new Lexer(code);

const result = lexer.tokenize();

console.log("TOKENS:");
console.log(result.tokens);

const parser =
    new Parser(result.tokens);

const ast =
    parser.parse();

console.log(
    JSON.stringify(
        ast,
        null,
        2
    )
);