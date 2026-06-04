import Lexer from "../lexer/Lexer.js";
import Parser from "../parser/Parser.js";
import SemanticAnalyzer from "../semantic/SemanticAnalyzer.js";
import Interpreter from "../interpreter/Interpreter.js";

import Execution from "../models/Execution.js";

export async function execute(
    req,
    res
) {

    try {

        const { code } =
            req.body;

        // LEXER

        const lexer =
            new Lexer(code);

        const lexicalResult =
            lexer.tokenize();

        const tokens =
            lexicalResult.tokens;

        const lexicalErrors =
            lexicalResult.errors;

        // PARSER

        let ast = null;

        let syntaxErrors = [];

        try {

            const parser =
                new Parser(tokens);

            ast =
                parser.parse();

        } catch (error) {

            syntaxErrors.push({
                line: error.token?.line || 0,
                message: error.message
            });

        }

        if (syntaxErrors.length > 0) {

            ast = null;

            return res.json({
                success: true,
                output: [],
                lexicalErrors,
                syntaxErrors,
                semanticErrors: [],
                runtimeErrors: [],
                ast: null,
                trace: []
            });

        }

        // SEMÁNTICO

        const semantic = new SemanticAnalyzer();

        semantic.analyze(ast);

        const semanticErrors = semantic.errors;
        
        console.log(
            "SEMANTIC ERRORS:",
            semanticErrors
        );

        
        if (semanticErrors.length > 0) {

            ast = null;

            await Execution.create({
                code,
                output: [],
                lexicalErrors:
                    lexicalErrors.map(e => e.message),
                syntaxErrors:
                    syntaxErrors.map(e => e.message),
                semanticErrors
            });

            return res.json({
                success: true,
                output: [],
                lexicalErrors,
                syntaxErrors,
                semanticErrors,
                runtimeErrors: [],
                ast: null,
                trace: []
            });

        }

        console.log(
            "ENTRANDO AL INTERPRETER"
        );

        // INTERPRETER

        let output = [];

        let runtimeErrors = [];

        const interpreter = new Interpreter();

        try {
            interpreter.execute(ast);
        } catch (error) {
            runtimeErrors.push({
                message: error.message
            });
        }

        console.log = originalLog;

        // GUARDAR EN MONGO

        await Execution.create({

            code,

            output,

            lexicalErrors:

                lexicalErrors.map(
                    e => e.message
                ),

            syntaxErrors:

                syntaxErrors.map(
                    e => e.message
                ),

            semanticErrors

        });

        res.json({

            success: true,

            output,

            lexicalErrors,

            syntaxErrors,

            semanticErrors,

            runtimeErrors,

            ast,

            trace:
                interpreter.getTrace()

        });
    } catch(error) {

        console.error(error.stack || error);

        res.status(500).json({

            success: false,

            error: error.message

        });

    }

}
