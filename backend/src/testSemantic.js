import Lexer from "./lexer/Lexer.js";
import Parser from "./parser/Parser.js";
import SemanticAnalyzer from "./semantic/SemanticAnalyzer.js";

const code = `
let x = 10;
let y = 20;

def sumar(a,b){
    return a+b;
}

let r = sumar(x,y);

print(r);
`;

const lexer = new Lexer(code);

const lexicalResult =
    lexer.tokenize();

const parser =
    new Parser(
        lexicalResult.tokens
    );

const ast =
    parser.parse();

const semantic =
    new SemanticAnalyzer();

semantic.analyze(ast);

console.log("\n===== ERRORES SEMÁNTICOS =====\n");

if (
    semantic.errors.length === 0
) {

    console.log(
        "No se encontraron errores."
    );

} else {

    semantic.errors.forEach(
        error =>
            console.log("•", error)
    );

}