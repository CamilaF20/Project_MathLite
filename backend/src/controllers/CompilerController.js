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

        const parser =
            new Parser(tokens);

        const ast =
            parser.parse();

        // SEMÁNTICO

        const semantic =
            new SemanticAnalyzer();

        semantic.analyze(ast);

        const semanticErrors =
            semantic.errors;

        // INTERPRETER

        let output = [];

        const originalLog =
            console.log;

        console.log = (...args) => {

            output.push(
                args.join(" ")
            );

        };

        const interpreter =
            new Interpreter();

        interpreter.execute(ast);

        console.log =
            originalLog;

        // GUARDAR EN MONGO

        await Execution.create({

            code,

            output,

            diagnostics: [

                ...lexicalErrors.map(
                    e => e.message
                ),

                ...semanticErrors
            ]

        });

        res.json({

            success: true,

            output,

            lexicalErrors,

            semanticErrors,

            ast

        });

    } catch(error) {

        res.status(500).json({

            success: false,

            error: error.message

        });

    }

}
