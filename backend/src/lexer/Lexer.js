import Token from "./Token.js";
import { TokenType } from "./TokenType.js";

export default class Lexer {

    constructor(source) {

        this.source = source;
        this.position = 0;

        this.line = 1;
        this.column = 1;

        this.errors = [];
    }

    currentChar() {
        return this.source[this.position];
    }

    peek() {
        return this.source[this.position + 1];
    }

    advance() {

        if (this.currentChar() === "\n") {
            this.line++;
            this.column = 1;
        } else {
            this.column++;
        }

        this.position++;
    }

    skipWhitespace() {

        while (
            this.currentChar() &&
            /\s/.test(this.currentChar())
        ) {
            this.advance();
        }

    }

    skipComment() {

        while (
            this.currentChar() &&
            this.currentChar() !== "\n"
        ) {
            this.advance();
        }

    }

    readNumber() {

        const startColumn = this.column;

        let value = "";
        let hasDecimal = false;

        while (this.currentChar()) {

            const char = this.currentChar();

            if (char === ".") {

                if (hasDecimal) break;

                hasDecimal = true;
                value += char;
                this.advance();
                continue;
            }

            if (!/[0-9]/.test(char)) {
                break;
            }

            value += char;
            this.advance();
        }

        if (hasDecimal) {

            return new Token(
                TokenType.REAL,
                parseFloat(value),
                this.line,
                startColumn
            );
        }

        return new Token(
            TokenType.INTEGER,
            parseInt(value),
            this.line,
            startColumn
        );
    }

    readString() {

        const startColumn = this.column;

        this.advance();

        let value = "";

        while (
            this.currentChar() &&
            this.currentChar() !== '"'
        ) {

            value += this.currentChar();

            this.advance();
        }

        if (!this.currentChar()) {

            this.errors.push({
                line: this.line,
                column: startColumn,
                message: "Cadena sin cierre de comillas"
            });

            return null;
        }

        this.advance();

        return new Token(
            TokenType.STRING,
            value,
            this.line,
            startColumn
        );
    }

    readIdentifier() {

        const startColumn = this.column;

        let value = "";

        while (
            this.currentChar() &&
            /[a-zA-Z0-9_]/.test(this.currentChar())
        ) {

            value += this.currentChar();
            this.advance();
        }

        const keywords = {

            let: TokenType.LET,
            def: TokenType.DEF,
            if: TokenType.IF,
            else: TokenType.ELSE,
            while: TokenType.WHILE,
            return: TokenType.RETURN,
            print: TokenType.PRINT,

            true: TokenType.TRUE,
            false: TokenType.FALSE,

            and: TokenType.AND,
            or: TokenType.OR,
            not: TokenType.NOT
        };

        if (keywords[value]) {

            return new Token(
                keywords[value],
                value,
                this.line,
                startColumn
            );
        }

        return new Token(
            TokenType.IDENTIFIER,
            value,
            this.line,
            startColumn
        );
    }

    tokenize() {

        const tokens = [];

        while (this.currentChar()) {

            this.skipWhitespace();

            const char = this.currentChar();

            if (!char) break;

            // Comentarios --
            if (
                char === "-" &&
                this.peek() === "-"
            ) {

                this.skipComment();
                continue;
            }

            // Números
            if (/[0-9]/.test(char)) {

                tokens.push(
                    this.readNumber()
                );

                continue;
            }

            // Strings
            if (char === '"') {

                const token =
                    this.readString();

                if (token) {
                    tokens.push(token);
                }

                continue;
            }

            // Identificadores
            if (/[a-zA-Z_]/.test(char)) {

                tokens.push(
                    this.readIdentifier()
                );

                continue;
            }

            // Operadores dobles

            if (
                char === "=" &&
                this.peek() === "="
            ) {

                tokens.push(
                    new Token(
                        TokenType.EQUAL,
                        "==",
                        this.line,
                        this.column
                    )
                );

                this.advance();
                this.advance();

                continue;
            }

            if (
                char === "!" &&
                this.peek() === "="
            ) {

                tokens.push(
                    new Token(
                        TokenType.NOT_EQUAL,
                        "!=",
                        this.line,
                        this.column
                    )
                );

                this.advance();
                this.advance();

                continue;
            }

            if (char === "!") {

                tokens.push(
                    new Token(
                        TokenType.NOT,
                        "!",
                        this.line,
                        this.column
                    )
                );

                this.advance();

                continue;
            }

            if (
                char === "<" &&
                this.peek() === "="
            ) {

                tokens.push(
                    new Token(
                        TokenType.LESS_EQUAL,
                        "<=",
                        this.line,
                        this.column
                    )
                );

                this.advance();
                this.advance();

                continue;
            }

            if (
                char === ">" &&
                this.peek() === "="
            ) {

                tokens.push(
                    new Token(
                        TokenType.GREATER_EQUAL,
                        ">=",
                        this.line,
                        this.column
                    )
                );

                this.advance();
                this.advance();

                continue;
            }

            // Operadores simples

            const simpleTokens = {

                "+": TokenType.PLUS,
                "-": TokenType.MINUS,
                "*": TokenType.MULTIPLY,
                "/": TokenType.DIVIDE,
                "%": TokenType.MODULO,
                "^": TokenType.POWER,

                "=": TokenType.ASSIGN,

                "<": TokenType.LESS,
                ">": TokenType.GREATER,

                "(": TokenType.LPAREN,
                ")": TokenType.RPAREN,

                "{": TokenType.LBRACE,
                "}": TokenType.RBRACE,

                ",": TokenType.COMMA,
                ";": TokenType.SEMICOLON
            };

            if (simpleTokens[char]) {

                tokens.push(
                    new Token(
                        simpleTokens[char],
                        char,
                        this.line,
                        this.column
                    )
                );

                this.advance();

                continue;
            }

            // Error léxico

            this.errors.push({
                line: this.line,
                column: this.column,
                message: `Carácter inválido: '${char}'`
            });

            this.advance();
        }

        tokens.push(
            new Token(
                TokenType.EOF,
                null,
                this.line,
                this.column
            )
        );

        return {
            tokens,
            errors: this.errors
        };
    }
}