import Lexer from './src/lexer/Lexer.js';
import Parser from './src/parser/Parser.js';
import SemanticAnalyzer from './src/semantic/SemanticAnalyzer.js';
import Interpreter from './src/interpreter/Interpreter.js';

const code = 'def foo(){ print(1); } foo();';

try {
  const lexer = new Lexer(code);
  const lex = lexer.tokenize();
  console.log('Tokens:', lex.tokens.map(t => `${t.type}:${t.value}`));
  const parser = new Parser(lex.tokens);
  const ast = parser.parse();
  console.log('Parsed AST:', JSON.stringify(ast, null, 2));
  // Semantic analysis
  const semantic = new SemanticAnalyzer();
  semantic.analyze(ast);
  console.log('Semantic errors:', semantic.errors);

  // Interpretation
  const interpreter = new Interpreter();
  const traceBefore = interpreter.getTrace();
  const result = interpreter.execute(ast);
  console.log('Interpreter trace:', interpreter.getTrace());
} catch (err) {
  console.error('ERROR:', err);
  console.error(err.stack);
}
