import { useState, useRef, useCallback, useEffect } from "react";
import ASTViewer from "./components/ASTViewer";

// ─── LEXER ────────────────────────────────────────────────────────────────────
const TT = {
  LET:"LET",DEF:"DEF",IF:"IF",ELSE:"ELSE",WHILE:"WHILE",RETURN:"RETURN",
  PRINT:"PRINT",AND:"AND",OR:"OR",NOT:"NOT",TRUE:"TRUE",FALSE:"FALSE",
  INT:"INT",REAL:"REAL",STRING:"STRING",BOOL:"BOOL",
  IDENT:"IDENT",
  PLUS:"+",MINUS:"-",STAR:"*",SLASH:"/",PERCENT:"%",CARET:"^",
  EQ:"==",NEQ:"!=",LT:"<",GT:">",LTE:"<=",GTE:">=",ASSIGN:"=",
  LPAREN:"(",RPAREN:")",LBRACE:"{",RBRACE:"}",COMMA:",",SEMI:";",
  EOF:"EOF",ERROR:"ERROR"
};
const KEYWORDS={let:TT.LET,def:TT.DEF,if:TT.IF,else:TT.ELSE,while:TT.WHILE,
  return:TT.RETURN,print:TT.PRINT,and:TT.AND,or:TT.OR,not:TT.NOT,
  true:TT.TRUE,false:TT.FALSE};

function tokenize(src){
  const tokens=[],errors=[];
  let i=0,line=1,col=1;
  function advance(){const c=src[i++];if(c==="\n"){line++;col=1;}else col++;return c;}
  function peek(n=0){return src[i+n];}
  while(i<src.length){
    const sl=line,sc=col;
    const c=src[i];
    if(/\s/.test(c)){advance();continue;}
    if(c==="-"&&peek(1)==="-"){while(i<src.length&&src[i]!=="\n")advance();continue;}
    if(c==='"'){
      advance();let s="";
      while(i<src.length&&src[i]!=='"'){if(src[i]==="\n"){errors.push({line:sl,col:sc,message:"Cadena sin cerrar"});break;}s+=advance();}
      if(i<src.length&&src[i]==='"')advance();
      tokens.push({type:TT.STRING,value:s,line:sl,col:sc});continue;
    }
    if(/[0-9]/.test(c)){
      let n="";
      while(i<src.length&&/[0-9]/.test(src[i]))n+=advance();
      if(i<src.length&&src[i]==="."){n+=advance();while(i<src.length&&/[0-9]/.test(src[i]))n+=advance();
        tokens.push({type:TT.REAL,value:parseFloat(n),line:sl,col:sc});
      }else tokens.push({type:TT.INT,value:parseInt(n),line:sl,col:sc});
      continue;
    }
    if(/[a-zA-ZáéíóúÁÉÍÓÚñÑ_]/.test(c)){
      let id="";
      while(i<src.length&&/[\w\u00C0-\u024F]/.test(src[i]))id+=advance();
      const kw=KEYWORDS[id.toLowerCase()];
      tokens.push({type:kw||TT.IDENT,value:id,line:sl,col:sc});continue;
    }
    const two=c+(src[i+1]||"");
    if(two==="=="){tokens.push({type:TT.EQ,value:"==",line:sl,col:sc});advance();advance();continue;}
    if(two==="!="){tokens.push({type:TT.NEQ,value:"!=",line:sl,col:sc});advance();advance();continue;}
    if(two==="<="){tokens.push({type:TT.LTE,value:"<=",line:sl,col:sc});advance();advance();continue;}
    if(two===">="){tokens.push({type:TT.GTE,value:">=",line:sl,col:sc});advance();advance();continue;}
    const single={"+":TT.PLUS,"-":TT.MINUS,"*":TT.STAR,"/":TT.SLASH,"%":TT.PERCENT,"^":TT.CARET,
      "=":TT.ASSIGN,"<":TT.LT,">":TT.GT,"(":TT.LPAREN,")":TT.RPAREN,"{":TT.LBRACE,"}":TT.RBRACE,
      ",":TT.COMMA,";":TT.SEMI};
    if(single[c]){tokens.push({type:single[c],value:c,line:sl,col:sc});advance();continue;}
    errors.push({line:sl,col:sc,message:`Caracter invalido: '${c}'`});
    advance();
  }
  tokens.push({type:TT.EOF,value:"",line,col});
  return{tokens,errors};
}

// ─── PARSER ───────────────────────────────────────────────────────────────────
class ParseError extends Error{constructor(msg,token){super(msg);this.token=token;}}

class Parser{
  constructor(tokens){this.tokens=tokens;this.pos=0;}
  peek(){return this.tokens[this.pos];}
  advance(){return this.tokens[this.pos++];}
  expect(type){const t=this.peek();if(t.type!==type)throw new ParseError(`Se esperaba '${type}' pero se encontro '${t.value||t.type}' en linea ${t.line}`,t);return this.advance();}
  match(...types){if(types.includes(this.peek().type)){return this.advance();}return null;}
  parse(){const stmts=[];while(this.peek().type!==TT.EOF)stmts.push(this.statement());return{type:"Program",body:stmts};}
  statement(){
    const t=this.peek();

    if(t.type===TT.LET)return this.varDecl();
    if(t.type===TT.DEF)return this.funcDecl();
    if(t.type===TT.IF)return this.ifStmt();
    if(t.type===TT.WHILE)return this.whileStmt();
    if(t.type===TT.RETURN)return this.returnStmt();
    if(t.type===TT.PRINT)return this.printStmt();

    if(
      t.type===TT.IDENT &&
      this.tokens[this.pos+1]?.type===TT.ASSIGN
    ){
      return this.assignmentStmt();
    }

    return this.exprStmt();
  }

  assignmentStmt(){

    const id=this.expect(TT.IDENT);

    this.expect(TT.ASSIGN);

    const value=this.expr();

    this.match(TT.SEMI);

    return{
      type:"Assignment",
      name:id.value,
      value,
      line:id.line
    };
  }
  varDecl(){
    const tok=this.expect(TT.LET);
    const name=this.expect(TT.IDENT).value;
    this.expect(TT.ASSIGN);
    const val=this.expr();
    this.match(TT.SEMI);
    return{type:"VarDecl",name,value:val,line:tok.line};
  }
  funcDecl(){
    const tok=this.expect(TT.DEF);
    const name=this.expect(TT.IDENT).value;
    this.expect(TT.LPAREN);
    const params=[];
    if(this.peek().type!==TT.RPAREN){
      params.push(this.expect(TT.IDENT).value);
      while(this.match(TT.COMMA))params.push(this.expect(TT.IDENT).value);
    }
    this.expect(TT.RPAREN);
    const body=this.block();
    return{type:"FuncDecl",name,params,body,line:tok.line};
  }
  block(){
    this.expect(TT.LBRACE);
    const stmts=[];
    while(this.peek().type!==TT.RBRACE&&this.peek().type!==TT.EOF)stmts.push(this.statement());
    this.expect(TT.RBRACE);
    return{type:"Block",body:stmts};
  }
  ifStmt(){
    const tok=this.expect(TT.IF);
    const cond=this.expr();
    const then=this.block();
    let alt=null;
    if(this.match(TT.ELSE)){if(this.peek().type===TT.IF)alt=this.ifStmt();else alt=this.block();}
    return{type:"If",condition:cond,then,else:alt,line:tok.line};
  }
  whileStmt(){
    const tok=this.expect(TT.WHILE);
    const cond=this.expr();
    const body=this.block();
    return{type:"While",condition:cond,body,line:tok.line};
  }
  returnStmt(){
    const tok=this.expect(TT.RETURN);
    const val=this.expr();
    this.match(TT.SEMI);
    return{type:"Return",value:val,line:tok.line};
  }
  printStmt(){
    const tok=this.expect(TT.PRINT);
    this.expect(TT.LPAREN);
    const val=this.expr();
    this.expect(TT.RPAREN);
    this.match(TT.SEMI);
    return{type:"Print",value:val,line:tok.line};
  }
  exprStmt(){const e=this.expr();this.match(TT.SEMI);return e;}
  expr(){return this.logicalOr();}
  logicalOr(){let l=this.logicalAnd();while(this.peek().type===TT.OR){const op=this.advance().value;const r=this.logicalAnd();l={type:"BinOp",op,left:l,right:r};}return l;}
  logicalAnd(){let l=this.equality();while(this.peek().type===TT.AND){const op=this.advance().value;const r=this.equality();l={type:"BinOp",op,left:l,right:r};}return l;}
  equality(){let l=this.comparison();while([TT.EQ,TT.NEQ].includes(this.peek().type)){const op=this.advance().value;const r=this.comparison();l={type:"BinOp",op,left:l,right:r};}return l;}
  comparison(){let l=this.addSub();while([TT.LT,TT.GT,TT.LTE,TT.GTE].includes(this.peek().type)){const op=this.advance().value;const r=this.addSub();l={type:"BinOp",op,left:l,right:r};}return l;}
  addSub(){let l=this.mulDiv();while([TT.PLUS,TT.MINUS].includes(this.peek().type)){const op=this.advance().value;const r=this.mulDiv();l={type:"BinOp",op,left:l,right:r};}return l;}
  mulDiv(){let l=this.power();while([TT.STAR,TT.SLASH,TT.PERCENT].includes(this.peek().type)){const op=this.advance().value;const r=this.power();l={type:"BinOp",op,left:l,right:r};}return l;}
  power(){let l=this.unary();if(this.peek().type===TT.CARET){const op=this.advance().value;const r=this.power();return{type:"BinOp",op,left:l,right:r};}return l;}
  unary(){
    if(this.peek().type===TT.NOT){const op=this.advance().value;return{type:"UnaryOp",op,operand:this.unary()};}
    if(this.peek().type===TT.MINUS){const op=this.advance().value;return{type:"UnaryOp",op,operand:this.unary()};}
    return this.call();
  }
  call(){
    let expr=this.primary();
    while(this.peek().type===TT.LPAREN){
      this.advance();
      const args=[];
      if(this.peek().type!==TT.RPAREN){args.push(this.expr());while(this.match(TT.COMMA))args.push(this.expr());}
      this.expect(TT.RPAREN);
      expr={type:"Call",callee:expr,args};
    }
    return expr;
  }
  primary(){
    const t=this.peek();
    if(t.type===TT.INT||t.type===TT.REAL){this.advance();return{type:"Number",value:t.value};}
    if(t.type===TT.STRING){this.advance();return{type:"String",value:t.value};}
    if(t.type===TT.TRUE){this.advance();return{type:"Bool",value:true};}
    if(t.type===TT.FALSE){this.advance();return{type:"Bool",value:false};}
    if(t.type===TT.IDENT){this.advance();return{type:"Ident",name:t.value,line:t.line};}
    if(t.type===TT.LPAREN){this.advance();const e=this.expr();this.expect(TT.RPAREN);return e;}
    throw new ParseError(`Token inesperado '${t.value||t.type}' en linea ${t.line}`,t);
  }
}

// ─── SEMANTIC ─────────────────────────────────────────────────────────────────
function semanticAnalyze(ast){
  const errors=[];
  const globalScope={};
  const functions={};
  let inFunction=false;

  // Pre-pass: register ALL function names before analyzing any body
  // This allows mutual recursion and forward references
  function preRegister(node){
    if(!node)return;
    if(node.type==="Program"){node.body.forEach(preRegister);}
    else if(node.type==="FuncDecl"){functions[node.name]={params:node.params};}
  }
  preRegister(ast);

  function analyze(node,scope=globalScope){
    if(!node)return;
    if(node.type==="Program"){node.body.forEach(n=>analyze(n,scope));}
    else if(node.type==="VarDecl"){

      analyze(node.value,scope);

      scope[node.name]="declared";

    }
    else if(node.type==="Assignment"){

      if(scope[node.name]===undefined){

        errors.push({
          line:node.line,
          message:`Variable '${node.name}' no declarada`
        });

      }

      analyze(node.value,scope);

    }
    else if(node.type==="FuncDecl"){
      const funcScope={...scope};
      node.params.forEach(p=>funcScope[p]="param");
      // Also allow the function to call itself by name (recursive)
      funcScope[node.name]="func";
      const prev=inFunction;inFunction=true;
      analyze(node.body,funcScope);
      inFunction=prev;
    }
    else if(node.type==="Block"){node.body.forEach(n=>analyze(n,scope));}
    else if(node.type==="If"){analyze(node.condition,scope);analyze(node.then,scope);if(node.else)analyze(node.else,scope);}
    else if(node.type==="While"){analyze(node.condition,scope);analyze(node.body,scope);}
    else if(node.type==="Return"){
      if(!inFunction)errors.push({line:node.line,message:"'return' fuera de una funcion"});
      analyze(node.value,scope);
    }
    else if(node.type==="Print"){analyze(node.value,scope);}
    else if(node.type==="Ident"){
      const BUILTINS=["sin","cos","tan","sqrt","log","abs","floor","ceil"];
      if(!BUILTINS.includes(node.name)&&scope[node.name]===undefined)
        errors.push({line:node.line,message:`Variable '${node.name}' no declarada`});
    }
    else if(node.type==="Call"){
      if(node.callee.type==="Ident"){
        const BUILTINS=["sin","cos","tan","sqrt","log","abs","floor","ceil"];
        const n=node.callee.name;
        if(!BUILTINS.includes(n)&&!functions[n]&&scope[n]===undefined)
          errors.push({line:node.callee.line||0,message:`Funcion '${n}' no definida`});
        if(functions[n]&&functions[n].params.length!==node.args.length)
          errors.push({line:node.callee.line||0,message:`'${n}' espera ${functions[n].params.length} argumento(s), se pasaron ${node.args.length}`});
      }
      node.args.forEach(a=>analyze(a,scope));
    }
    else if(node.type==="BinOp"){analyze(node.left,scope);analyze(node.right,scope);}
    else if(node.type==="UnaryOp"){analyze(node.operand,scope);}
  }
  analyze(ast);
  return errors;
}

// ─── INTERPRETER ──────────────────────────────────────────────────────────────
class ReturnSignal{constructor(v){this.value=v;}}

function interpret(ast){
  const output=[],errors=[];
  const globals={},funcs={};
  const BUILTINS={sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,
    log:Math.log,abs:Math.abs,floor:Math.floor,ceil:Math.ceil};

  // Pre-register ALL functions before any execution so recursion and
  // forward references always resolve correctly
  function preRegister(node){
    if(!node)return;
    if(node.type==="Program"){node.body.forEach(preRegister);}
    else if(node.type==="FuncDecl"){funcs[node.name]=node;}
  }
  preRegister(ast);

  function exec(node,env=globals){
    if(!node)return null;
    if(node.type==="Program"){for(const s of node.body)exec(s,env);}
    else if(node.type==="VarDecl"){

        const value =
            eval_(node.value, env);

        env[node.name] = value;
    }    
    else if(node.type==="FuncDecl"){funcs[node.name]=node;}
    else if(node.type==="Block"){
      const local={...env};
      for(const s of node.body){const r=exec(s,local);if(r instanceof ReturnSignal){Object.assign(env,local);return r;}}
      // Propagate mutations back to parent scope (needed for while-loop variable updates)
      Object.assign(env,local);
    }
    else if(node.type==="Print"){const v=eval_(node.value,env);output.push(String(v));}
    else if(node.type==="If"){if(eval_(node.condition,env)){return exec(node.then,env);}else if(node.else)return exec(node.else,env);}
    else if(node.type==="While"){
      let guard=0;
      while(eval_(node.condition,env)){
        if(++guard>10000){errors.push({message:"Bucle infinito detectado (>10000 iteraciones)"});break;}
        const r=exec(node.body,env);if(r instanceof ReturnSignal)return r;
      }
    }
    else if(node.type==="Return"){return new ReturnSignal(eval_(node.value,env));}
    else return eval_(node,env);
    return null;
  }

  function eval_(node,env){
    if(!node)return null;
    if(node.type==="Number"||node.type==="String"||node.type==="Bool")return node.value;
    if(node.type==="Ident"){
      if(BUILTINS[node.name])return BUILTINS[node.name];
      // Functions are always resolvable by name (enables recursion from any scope)
      if(funcs[node.name])return funcs[node.name];
      if(env[node.name]===undefined)throw new Error(`Variable '${node.name}' no encontrada`);
      return env[node.name];
    }
    if(node.type==="UnaryOp"){
      const v=eval_(node.operand,env);
      if(node.op==="-")return -v;
      if(node.op==="not")return !v;
    }
    if(node.type==="BinOp"){
      if(node.op==="and")return eval_(node.left,env)&&eval_(node.right,env);
      if(node.op==="or")return eval_(node.left,env)||eval_(node.right,env);
      const l=eval_(node.left,env),r=eval_(node.right,env);
      if(node.op==="+"&&(typeof l==="string"||typeof r==="string")){
        if(typeof l!=="string"||typeof r!=="string")throw new Error(`Operacion '+' entre tipos incompatibles: ${typeof l} y ${typeof r}`);
        return l+r;
      }
      switch(node.op){
        case"+":return l+r;case"-":return l-r;case"*":return l*r;
        case"/":if(r===0)throw new Error("Division por cero");return l/r;
        case"%":return l%r;case"^":return Math.pow(l,r);
        case"==":return l===r;case"!=":return l!==r;
        case"<":return l<r;case">":return l>r;case"<=":return l<=r;case">=":return l>=r;
      }
    }
    if(node.type==="Call"){
      const fn=eval_(node.callee,env);
      const args=node.args.map(a=>eval_(a,env));
      if(typeof fn==="function")return fn(...args);
      if(fn&&fn.type==="FuncDecl"){
        const local={};
        fn.params.forEach((p,i)=>local[p]=args[i]);
        const r=exec(fn.body,local);
        return r instanceof ReturnSignal?r.value:null;
      }
      throw new Error(`'${node.callee.name}' no es una funcion`);
    }
    return null;
  }

  try{exec(ast);}catch(e){errors.push({message:e.message});}
  return{output,errors};
}

// ─── TEST CASES ───────────────────────────────────────────────────────────────
const TESTS = [
  // --- VALIDOS ---
  {
    group: "Validos",
    name: "Aritmetica con precedencia",
    code: "-- Expresion con precedencia y potencia\nlet r = (3 + 4 * 2) / (1 - 5)^2\nprint(r)"
  },
  {
    group: "Validos",
    name: "Factorial recursivo",
    code: "def factorial(n) {\n  if n <= 1 {\n    return 1\n  }\n  return n * factorial(n - 1)\n}\nprint(factorial(6))"
  },
  {
    group: "Validos",
    name: "Suma acumulada (while)",
    code: "let suma = 0\nlet i = 1\nwhile i <= 10 {\n  let suma = suma + i\n  let i = i + 1\n}\nprint(suma)"
  },
  {
    group: "Validos",
    name: "Funciones trigonometricas",
    code: "let ang = 0\nlet s = sin(ang)\nlet c = cos(ang)\nlet h = sqrt(s*s + c*c)\nprint(h)"
  },
  {
    group: "Validos",
    name: "Funcion llama a funcion",
    code: "def cuadrado(x) {\n  return x * x\n}\ndef sumaCuadrados(a, b) {\n  return cuadrado(a) + cuadrado(b)\n}\nprint(sumaCuadrados(3, 4))"
  },
  {
    group: "Validos",
    name: "Operaciones logicas",
    code: "let a = true\nlet b = false\nprint(a and not b)\nprint(a or b)\nprint(not a)"
  },
  {
    group: "Validos",
    name: "Cadenas de texto",
    code: "let nombre = \"MathLite\"\nlet version = \"1.0\"\nprint(nombre)"
  },
  {
    group: "Validos",
    name: "Numeros reales y floor/ceil",
    code: "let x = 3.7\nlet f = floor(x)\nlet c = ceil(x)\nprint(f)\nprint(c)"
  },
  {
    group: "Validos",
    name: "Fibonacci iterativo",
    code: "let a = 0\nlet b = 1\nlet i = 0\nwhile i < 8 {\n  let temp = b\n  let b = a + b\n  let a = temp\n  let i = i + 1\n}\nprint(a)"
  },
  {
    group: "Validos",
    name: "Potencias y modulo",
    code: "let base = 2\nlet exp = 10\nlet r = base ^ exp\nlet m = r % 100\nprint(r)\nprint(m)"
  },
  // --- ERRORES LEXICOS ---
  {
    group: "Error Lexico",
    name: "Caracter invalido @",
    code: "let x = 5 @ 2\nprint(x)"
  },
  {
    group: "Error Lexico",
    name: "Caracter invalido #",
    code: "# comentario invalido\nlet y = 10\nprint(y)"
  },
  {
    group: "Error Lexico",
    name: "Cadena sin cerrar",
    code: "let s = \"cadena sin cerrar\nprint(s)"
  },
  // --- ERRORES SINTACTICOS ---
  {
    group: "Error Sintactico",
    name: "Parentesis sin cerrar",
    code: "let x = (3 + 4 * 2\nprint(x)"
  },
  {
    group: "Error Sintactico",
    name: "Funcion sin llaves",
    code: "def suma(a, b)\n  return a + b"
  },
  {
    group: "Error Sintactico",
    name: "if sin condicion",
    code: "let x = 5\nif {\n  print(x)\n}"
  },
  // --- ERRORES SEMANTICOS ---
  {
    group: "Error Semantico",
    name: "Variable no declarada",
    code: "print(variableInexistente)"
  },
  {
    group: "Error Semantico",
    name: "Argumentos incorrectos",
    code: "def suma(a, b) {\n  return a + b\n}\nprint(suma(1))"
  },
  {
    group: "Error Semantico",
    name: "return fuera de funcion",
    code: "return 42"
  },
  {
    group: "Error Semantico",
    name: "Funcion no definida",
    code: "print(funcionQueNoExiste(5))"
  },
  // --- ERRORES EN TIEMPO DE EJECUCION ---
  {
    group: "Error Runtime",
    name: "Division por cero",
    code: "let r = 10 / 0\nprint(r)"
  },
  {
    group: "Error Runtime",
    name: "Bucle infinito (limite)",
    code: "let x = 1\nwhile x > 0 {\n  let x = x + 1\n}\nprint(x)"
  },
];

const GROUP_ORDER = ["Validos","Error Lexico","Error Sintactico","Error Semantico","Error Runtime"];
const GROUP_COLORS = {
  "Validos":           { bg: "#f0fdf4", border: "#bbf7d0", text: "#166534", dot: "#22c55e" },
  "Error Lexico":      { bg: "#fef3c7", border: "#fde68a", text: "#92400e", dot: "#f59e0b" },
  "Error Sintactico":  { bg: "#fff7ed", border: "#fed7aa", text: "#9a3412", dot: "#f97316" },
  "Error Semantico":   { bg: "#eff6ff", border: "#bfdbfe", text: "#1e40af", dot: "#3b82f6" },
  "Error Runtime":     { bg: "#fdf2f8", border: "#f5d0fe", text: "#6b21a8", dot: "#a855f7" },
};

const DEFAULT_CODE = `-- MathLite Interpreter
-- Escribe o selecciona un caso de prueba

def area(base, altura) {
  return (base * altura) / 2
}

let b = 8
let h = 5
let resultado = area(b, h)
print(resultado)

-- Trigonometria
let angulo = 0
print(sin(angulo))
print(cos(angulo))

-- Ciclo cuadrados
let i = 1
while i <= 5 {
  print(i * i)
  let i = i + 1
}`;

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function MathLiteIDE() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [tab, setTab] = useState("output");
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [sidebarGroup, setSidebarGroup] = useState("Validos");
  const textareaRef = useRef(null);

  const run = useCallback(() => {

    setRunning(true);

    setTimeout(() => {

      const { tokens, errors: lexErrors } =
        tokenize(code);

      let ast = null;
      let parseErrors = [];
      let semErrors = [];
      let output = [];
      let runtimeErrors = [];

      if (lexErrors.length === 0) {

        try {

          const p = new Parser(tokens);

          ast = p.parse();

        }
        catch (e) {

          parseErrors.push({
            line: e.token?.line || 0,
            message: e.message
          });

        }

      }

      if (
        ast &&
        parseErrors.length === 0
      ) {

        semErrors =
          semanticAnalyze(ast);

        if (
          semErrors.length === 0
        ) {

          const res =
            interpret(ast);

          output =
            res.output;

          runtimeErrors =
            res.errors;

        }

      }

      const totalCompileErrors =
        lexErrors.length +
        parseErrors.length +
        semErrors.length;

      if (
        totalCompileErrors > 0
      ) {

        ast = null;

      }

      setResult({
        tokens,
        lexErrors,
        ast,
        parseErrors,
        semErrors,
        output,
        runtimeErrors
      });

      setRunning(false);

      const totalE =
        lexErrors.length +
        parseErrors.length +
        semErrors.length +
        runtimeErrors.length;

      setTab(
        totalE > 0
          ? "errors"
          : output.length > 0
            ? "output"
            : "ast"
      );

    }, 50);

  }, [code]);

  useEffect(() => { run(); }, []);

  const totalErrors = result
    ? result.lexErrors.length + result.parseErrors.length + result.semErrors.length + result.runtimeErrors.length
    : 0;

  const handleTabKey = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const s = e.target.selectionStart, en = e.target.selectionEnd;
      setCode(c => c.substring(0, s) + "  " + c.substring(en));
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = s + 2;
        }
      });
    }
  };

  const groupedTests = GROUP_ORDER.map(g => ({
    group: g,
    tests: TESTS.filter(t => t.group === g),
    colors: GROUP_COLORS[g],
  }));

  return (
    <div style={{
      fontFamily: "'JetBrains Mono', monospace",
      background: "#f8fafc",
      minHeight: "100vh",
      padding: 0,
      color: "#1e293b"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600&family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #f1f5f9; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        .ide-tab {
          background: none; border: none; border-bottom: 2px solid transparent;
          color: #64748b; padding: 10px 18px; cursor: pointer;
          font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 500;
          transition: all 0.15s; white-space: nowrap;
        }
        .ide-tab:hover { color: #1e293b; }
        .ide-tab.active { color: #2563eb; border-bottom-color: #2563eb; }
        .test-btn {
          background: #fff; border: 1px solid #e2e8f0; color: #475569;
          padding: 7px 10px; font-family: 'Inter', sans-serif; font-size: 12px;
          cursor: pointer; border-radius: 6px; text-align: left;
          transition: all 0.15s; width: 100%; line-height: 1.4;
        }
        .test-btn:hover { background: #f1f5f9; border-color: #94a3b8; color: #1e293b; }
        .run-btn {
          background: #2563eb; border: 1px solid #1d4ed8; color: #fff;
          padding: 8px 20px; font-family: 'Inter', sans-serif; font-size: 13px;
          font-weight: 600; cursor: pointer; border-radius: 6px;
          display: flex; align-items: center; gap: 8px; transition: all 0.15s;
        }
        .run-btn:hover { background: #1d4ed8; }
        .run-btn:active { transform: scale(0.97); }
        .run-btn:disabled { background: #e2e8f0; color: #94a3b8; border-color: #e2e8f0; cursor: not-allowed; transform: none; }
        .token-row:hover { background: #f8fafc; }
        .err-item {
          padding: 10px 14px; border-radius: 6px; margin-bottom: 6px;
          font-size: 12px; display: flex; gap: 10px; align-items: flex-start;
          font-family: 'JetBrains Mono', monospace;
        }
        .stat-pill {
          background: #fff; border: 1px solid #e2e8f0; color: #64748b;
          padding: 3px 10px; border-radius: 20px; font-size: 11px;
          display: inline-flex; align-items: center; gap: 5px;
          font-family: 'Inter', sans-serif; font-weight: 500;
        }
        .output-line {
          padding: 5px 0; border-bottom: 1px solid #f1f5f9;
          color: #166534; font-size: 13px;
        }
        .output-line:last-child { border-bottom: none; }
        .section-head {
          font-family: 'Inter', sans-serif; font-size: 10px; font-weight: 700;
          text-transform: uppercase; letter-spacing: 1.2px; color: #94a3b8;
          padding: 10px 0 6px; border-bottom: 1px solid #f1f5f9; margin-bottom: 8px;
        }
        .group-pill {
          background: none; border: none; padding: 5px 10px; cursor: pointer;
          font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 600;
          border-radius: 5px; transition: all 0.15s; white-space: nowrap;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* TOP BAR */}
      <div style={{
        background: "#fff", borderBottom: "1px solid #e2e8f0",
        padding: "0 24px", height: 52,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 32, height: 32,
            background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
            borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 15, fontWeight: 800, color: "#fff", fontFamily: "'Inter', sans-serif",
            letterSpacing: "-0.5px"
          }}>M</div>
          <div>
            <span style={{ color: "#1e293b", fontSize: 15, fontWeight: 700, fontFamily: "'Inter', sans-serif" }}>
              MathLite
            </span>
            <span style={{ color: "#94a3b8", fontSize: 13, fontFamily: "'Inter', sans-serif", marginLeft: 6 }}>
              Interprete
            </span>
          </div>
          <div style={{ width: 1, height: 20, background: "#e2e8f0", margin: "0 4px" }} />
          <span style={{ color: "#64748b", fontSize: 12, fontFamily: "'Inter', sans-serif" }}>
            Lenguajes Formales 2026-1
          </span>
        </div>
        {result && (
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span className="stat-pill">
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: result.lexErrors.length > 0 ? "#ef4444" : "#22c55e", display: "inline-block" }} />
              Lexico: {result.lexErrors.length}
            </span>
            <span className="stat-pill">
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: result.parseErrors.length > 0 ? "#f97316" : "#22c55e", display: "inline-block" }} />
              Sintaxis: {result.parseErrors.length}
            </span>
            <span className="stat-pill">
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: result.semErrors.length > 0 ? "#3b82f6" : "#22c55e", display: "inline-block" }} />
              Semantico: {result.semErrors.length}
            </span>
            <span className="stat-pill">
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: result.runtimeErrors.length > 0 ? "#a855f7" : "#22c55e", display: "inline-block" }} />
              Runtime: {result.runtimeErrors.length}
            </span>
          </div>
        )}
      </div>

      <div style={{ display: "flex", height: "calc(100vh - 52px)" }}>

        {/* SIDEBAR */}
        <div style={{
          width: 220, background: "#fff", borderRight: "1px solid #e2e8f0",
          display: "flex", flexDirection: "column", flexShrink: 0, overflow: "hidden"
        }}>
          <div style={{ padding: "12px 12px 8px" }}>
            <div className="section-head">Casos de prueba</div>
            {/* Group tabs */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
              {GROUP_ORDER.map(g => {
                const gc = GROUP_COLORS[g];
                const isActive = sidebarGroup === g;
                return (
                  <button
                    key={g}
                    className="group-pill"
                    onClick={() => setSidebarGroup(g)}
                    style={{
                      background: isActive ? gc.bg : "transparent",
                      color: isActive ? gc.text : "#64748b",
                      border: isActive ? `1px solid ${gc.border}` : "1px solid transparent",
                    }}
                  >
                    <span style={{
                      display: "inline-block", width: 6, height: 6, borderRadius: "50%",
                      background: gc.dot, marginRight: 4, verticalAlign: "middle"
                    }} />
                    {g.replace("Error ", "")}
                  </button>
                );
              })}
            </div>
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: "0 12px 12px" }}>
            {groupedTests
              .filter(g => g.group === sidebarGroup)
              .map(({ tests, colors }) => (
                <div key={sidebarGroup}>
                  {tests.map((t, i) => (
                    <button
                      key={i}
                      className="test-btn"
                      style={{ marginBottom: 5 }}
                      onClick={() => { setCode(t.code); setTimeout(run, 50); }}
                    >
                      <span style={{
                        display: "inline-block", width: 5, height: 5,
                        borderRadius: "50%", background: colors.dot,
                        marginRight: 6, verticalAlign: "middle", flexShrink: 0
                      }} />
                      {t.name}
                    </button>
                  ))}
                </div>
              ))
            }
          </div>
          <div style={{ borderTop: "1px solid #f1f5f9", padding: "10px 12px", display: "flex", flexDirection: "column", gap: 5 }}>
            <button className="test-btn" onClick={() => setCode(DEFAULT_CODE)}>Restaurar ejemplo</button>
            <button className="test-btn" onClick={() => setCode("")}>Limpiar editor</button>
          </div>
        </div>

        {/* EDITOR */}
        <div style={{
          flex: "0 0 44%", display: "flex", flexDirection: "column",
          borderRight: "1px solid #e2e8f0", background: "#fff"
        }}>
          <div style={{
            background: "#f8fafc", borderBottom: "1px solid #e2e8f0",
            padding: "8px 16px", display: "flex", alignItems: "center", justifyContent: "space-between"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ display: "flex", gap: 5 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#fbbf24" }} />
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#34d399" }} />
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#60a5fa" }} />
              </div>
              <span style={{ color: "#64748b", fontSize: 12, fontFamily: "'Inter', sans-serif" }}>
                main.mathlite
              </span>
            </div>
            <button className="run-btn" onClick={run} disabled={running}>
              {running
                ? <span style={{ display: "inline-block", width: 12, height: 12, border: "2px solid #fff", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.6s linear infinite" }} />
                : <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><polygon points="2,1 11,6 2,11"/></svg>
              }
              {running ? "Analizando..." : "Ejecutar"}
            </button>
          </div>
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            {/* Line numbers */}
            <div style={{
              position: "absolute", left: 0, top: 0, bottom: 0, width: 44,
              background: "#f8fafc", borderRight: "1px solid #f1f5f9",
              overflow: "hidden", pointerEvents: "none", paddingTop: 16
            }}>
              {code.split("\n").map((_, i) => (
                <div key={i} style={{
                  height: 22, lineHeight: "22px", textAlign: "right",
                  paddingRight: 10, color: "#94a3b8", fontSize: 12,
                  fontFamily: "'JetBrains Mono', monospace"
                }}>{i + 1}</div>
              ))}
            </div>
            <textarea
              ref={textareaRef}
              value={code}
              onChange={e => setCode(e.target.value)}
              onKeyDown={handleTabKey}
              spellCheck={false}
              style={{
                position: "absolute", left: 44, top: 0, right: 0, bottom: 0,
                background: "transparent", border: "none", outline: "none",
                color: "#1e293b", fontFamily: "'JetBrains Mono', monospace",
                fontSize: 13, lineHeight: "22px",
                padding: "16px 16px 16px 12px", resize: "none", overflowY: "auto"
              }}
            />
          </div>
        </div>

        {/* OUTPUT PANEL */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff", overflow: "hidden" }}>
          {/* Tabs */}
          <div style={{
            background: "#f8fafc", borderBottom: "1px solid #e2e8f0",
            display: "flex", alignItems: "center", padding: "0 4px", gap: 0
          }}>
            {[
              { id: "output", label: "Salida",   badge: result?.output.length },
              { id: "tokens", label: "Tokens",   badge: result?.tokens.filter(t => t.type !== "EOF").length },
              { id: "ast",    label: "AST",      badge: result?.ast ? 1 : 0 },
              { id: "errors", label: "Errores",  badge: totalErrors || 0 },
            ].map(({ id, label, badge }) => (
              <button
                key={id}
                className={`ide-tab${tab === id ? " active" : ""}`}
                onClick={() => setTab(id)}
                style={id === "errors" && totalErrors > 0 ? { color: tab === "errors" ? "#ef4444" : "#f87171" } : {}}
              >
                {label}
                {badge > 0 && (
                  <span style={{
                    marginLeft: 6,
                    background: id === "errors" && totalErrors > 0 ? "#fee2e2" : "#f1f5f9",
                    color: id === "errors" && totalErrors > 0 ? "#ef4444" : "#64748b",
                    borderRadius: 10, padding: "1px 7px", fontSize: 11,
                    fontFamily: "'Inter', sans-serif", fontWeight: 600
                  }}>{badge}</span>
                )}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: 20 }}>

            {/* OUTPUT TAB */}
            {tab === "output" && (
              result?.output.length > 0 ? (
                <div>
                  <div className="section-head">Resultado del programa</div>
                  <div style={{
                    background: "#f0fdf4", border: "1px solid #bbf7d0",
                    borderRadius: 8, padding: "12px 16px"
                  }}>
                    {result.output.map((l, i) => (
                      <div key={i} className="output-line">
                        <span style={{ color: "#94a3b8", marginRight: 14, fontSize: 11, userSelect: "none" }}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {l}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{
                  display: "flex", flexDirection: "column", alignItems: "center",
                  justifyContent: "center", height: "100%", gap: 12, color: "#94a3b8"
                }}>
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <polygon points="5,3 19,12 5,21"/>
                  </svg>
                  <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13 }}>
                    Ejecuta el programa para ver la salida
                  </span>
                </div>
              )
            )}

            {/* TOKENS TAB */}
            {tab === "tokens" && (
              <div>
                <div className="section-head">
                  {result?.tokens.filter(t => t.type !== "EOF").length || 0} tokens generados
                </div>
                <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: "#f8fafc" }}>
                        {["#", "Tipo", "Lexema", "Linea", "Col"].map(h => (
                          <th key={h} style={{
                            padding: "8px 12px", textAlign: "left", color: "#64748b",
                            fontFamily: "'Inter', sans-serif", fontSize: 11, fontWeight: 600,
                            textTransform: "uppercase", letterSpacing: "0.8px",
                            borderBottom: "1px solid #e2e8f0"
                          }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result?.tokens.filter(t => t.type !== "EOF").map((tok, i) => {
                        const isKeyword = ["LET","DEF","IF","ELSE","WHILE","RETURN","PRINT","AND","OR","NOT","TRUE","FALSE"].includes(tok.type);
                        const isLiteral = ["INT","REAL","STRING","BOOL"].includes(tok.type);
                        const isIdent = tok.type === "IDENT";
                        return (
                          <tr key={i} className="token-row" style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "6px 12px", color: "#94a3b8", fontFamily: "'Inter', sans-serif" }}>{i + 1}</td>
                            <td style={{ padding: "6px 12px" }}>
                              <span style={{
                                background: isKeyword ? "#eff6ff" : isLiteral ? "#f0fdf4" : isIdent ? "#fef3c7" : "#f8fafc",
                                color: isKeyword ? "#1d4ed8" : isLiteral ? "#166534" : isIdent ? "#92400e" : "#475569",
                                padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600,
                                fontFamily: "'Inter', sans-serif"
                              }}>{tok.type}</span>
                            </td>
                            <td style={{ padding: "6px 12px", color: "#1e293b" }}>{String(tok.value)}</td>
                            <td style={{ padding: "6px 12px", color: "#94a3b8", fontFamily: "'Inter', sans-serif" }}>{tok.line}</td>
                            <td style={{ padding: "6px 12px", color: "#94a3b8", fontFamily: "'Inter', sans-serif" }}>{tok.col}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* AST TAB */}
            {tab === "ast" && (
              <div style={{ height: "calc(100vh - 52px - 48px - 40px)", display: "flex", flexDirection: "column" }}>
                <div className="section-head">Arbol de Sintaxis Abstracta (AST)</div>
                <div style={{
                  flex: 1, border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden"
                }}>
                  <ASTViewer ast={result?.ast || null} />
                </div>
              </div>
            )}

            {/* ERRORS TAB */}
            {tab === "errors" && (
              <div>
                {[
                  { key: "lexErrors",     label: "Errores Lexicos",       style: { bg: "#fef2f2", border: "#fecaca", tagBg: "#fee2e2", tagColor: "#b91c1c", tagLabel: "Lexico"    } },
                  { key: "parseErrors",   label: "Errores Sintacticos",   style: { bg: "#fff7ed", border: "#fed7aa", tagBg: "#ffedd5", tagColor: "#9a3412", tagLabel: "Sintaxis"  } },
                  { key: "semErrors",     label: "Errores Semanticos",    style: { bg: "#eff6ff", border: "#bfdbfe", tagBg: "#dbeafe", tagColor: "#1e40af", tagLabel: "Semantico" } },
                  { key: "runtimeErrors", label: "Errores de Ejecucion",  style: { bg: "#fdf4ff", border: "#e9d5ff", tagBg: "#f3e8ff", tagColor: "#6b21a8", tagLabel: "Runtime"   } },
                ].map(({ key, label, style }) => {
                  const errs = result?.[key] || [];
                  if (errs.length === 0) return null;
                  return (
                    <div key={key}>
                      <div className="section-head">{label} ({errs.length})</div>
                      {errs.map((e, i) => (
                        <div key={i} className="err-item" style={{ background: style.bg, border: `1px solid ${style.border}` }}>
                          <span style={{
                            background: style.tagBg, color: style.tagColor,
                            padding: "2px 8px", borderRadius: 4, fontSize: 10,
                            fontWeight: 700, flexShrink: 0,
                            fontFamily: "'Inter', sans-serif", letterSpacing: "0.5px",
                            textTransform: "uppercase"
                          }}>{style.tagLabel}</span>
                          <div>
                            {(e.line || e.col) && (
                              <span style={{ color: "#94a3b8", marginRight: 6 }}>
                                Linea {e.line}{e.col ? `:${e.col}` : ""} —
                              </span>
                            )}
                            <span style={{ color: "#1e293b" }}>
                            {typeof e === "string"
                              ? e
                              : e.message}
                          </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
                {totalErrors === 0 && (
                  <div style={{
                    display: "flex", flexDirection: "column", alignItems: "center",
                    justifyContent: "center", height: "100%", gap: 12, color: "#22c55e"
                  }}>
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="7,13 10,16 17,9"/>
                    </svg>
                    <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: "#64748b" }}>
                      Sin errores detectados
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}