import Lexer from "./lexer/Lexer.js";

const code = `
-- comentario

let x = 5;
let y = 3.14;

if x >= y {
   print("Hola Mundo");
}
`;

const lexer = new Lexer(code);

const result = lexer.tokenize();

console.log("TOKENS:");
console.log(result.tokens);

console.log("\nERRORES:");
console.log(result.errors);