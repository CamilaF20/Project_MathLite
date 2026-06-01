import Lexer from "./lexer/Lexer.js";
import Parser from "./parser/Parser.js";
import SemanticAnalyzer from "./semantic/SemanticAnalyzer.js";
import Interpreter from "./interpreter/Interpreter.js";

const code = `

return 10;

`;

console.log("\n===== CÓDIGO FUENTE =====\n");
console.log(code);


// ======================
// LEXER
// ======================

const lexer = new Lexer(code);

const lexicalResult =
    lexer.tokenize();

console.log("\n===== TOKENS =====\n");

console.log(
    lexicalResult.tokens
);

if (
    lexicalResult.errors.length > 0
) {

    console.log(
        "\n===== ERRORES LÉXICOS =====\n"
    );

    console.log(
        lexicalResult.errors
    );

    process.exit();
}


// ======================
// PARSER
// ======================

const parser =
    new Parser(
        lexicalResult.tokens
    );

const ast =
    parser.parse();

console.log(
    "\n===== AST =====\n"
);

console.log(
    JSON.stringify(
        ast,
        null,
        2
    )
);


// ======================
// SEMÁNTICO
// ======================

const semantic =
    new SemanticAnalyzer();

semantic.analyze(ast);

console.log(
    "\n===== ERRORES SEMÁNTICOS =====\n"
);

if (
    semantic.errors.length === 0
) {

    console.log(
        "Sin errores semánticos"
    );

} else {

    semantic.errors.forEach(
        error =>
            console.log("•", error)
    );

    process.exit();

}


// ======================
// INTERPRETER
// ======================

console.log(
    "\n===== EJECUCIÓN =====\n"
);

const interpreter =
    new Interpreter();

interpreter.execute(
    ast
);

console.log(
    "\n===== FIN =====\n"
);