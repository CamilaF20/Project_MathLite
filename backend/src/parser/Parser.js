import { TokenType } from "../lexer/TokenType.js";
import ProgramNode from "../ast/ProgramNode.js";
import VariableDeclarationNode from "../ast/statements/VariableDeclarationNode.js";
import IdentifierNode from "../ast/expressions/IdentifierNode.js";
import BinaryExpressionsNode from "../ast/expressions/BinaryExpressionsNode.js";
import StringNode from "../ast/literals/StringNode.js";
import NumberNode from "../ast/literals/NumberNode.js";
import BooleanNode from "../ast/literals/BooleanNode.js";
import PrintNode from "../ast/statements/PrintNode.js";
import AssignmentNode from "../ast/statements/AssignmentNode.js";
import ComparisonExpressionNode from "../ast/expressions/ComparisonExpressionNode.js";
import IfNode from "../ast/statements/IfNode.js";
import WhileNode from "../ast/statements/WhileNode.js";
import FunctionDeclarationNode from "../ast/functions/FunctionDeclarationNode.js";
import FunctionCallNode from "../ast/functions/FunctionCallNode.js";
import ReturnNode from "../ast/statements/ReturnNode.js";
import BlockNode from "../ast/statements/BlockNode.js";
import UnaryExpressionNode from "../ast/expressions/UnaryExpressionsNode.js";

export default class Parser {

    constructor(tokens) {

        this.tokens = tokens;

        this.position = 0;

    }

    currentToken() {

        return this.tokens[this.position];

    }


    createSyntaxError(message, token = this.currentToken()) {

        const error = new Error(message);

        error.token = token;

        return error;

    }

    eat(type) {

        const token = this.currentToken();

        if (token.type === type) {

            this.position++;

            return token;
        }

        throw this.createSyntaxError(
            `Se esperaba ${type} pero se encontró ${token.type}`,
            token
        );

    }

    parse() {

        const statements = [];

        while (
            this.currentToken().type !== TokenType.EOF
        ) {

            statements.push(
                this.statement()
            );

        }

        return new ProgramNode(
            statements
        );

    }

    statement() {

        if (
            this.currentToken().type === TokenType.LET
        ) {

            return this.variableDeclaration();
        }

        if (
            this.currentToken().type === TokenType.PRINT
        ) {

            return this.printStatement();
        }

        if (
            this.currentToken().type ===
            TokenType.IF
        ) {

            return this.ifStatement();

        }

        if (
            this.currentToken().type ===
            TokenType.WHILE
        ) {

            return this.whileStatement();

        }

        
        if (

            this.currentToken().type ===
            TokenType.DEF

        ) {

            return this.functionDeclaration();

        }

        if (
            this.currentToken().type ===
            TokenType.IDENTIFIER
        ) {

            const nextToken =
                this.tokens[
                    this.position + 1
                ];

            // x = 10;

            if (
                nextToken &&
                nextToken.type ===
                TokenType.ASSIGN
            ) {

                return this.assignment();

            }

            // suma(10,20);

            if (
                nextToken &&
                nextToken.type ===
                TokenType.LPAREN
            ) {

                const call =
                    this.factor();

                this.eat(
                    TokenType.SEMICOLON
                );

                return call;

            }

        }
        if (
            this.currentToken().type ===
            TokenType.RETURN
        ) {

            return this.returnStatement();

        }

        throw this.createSyntaxError(
            `Sentencia no reconocida: ${this.currentToken().type}`,
            this.currentToken()
        );

    }

    variableDeclaration() {

        this.eat(TokenType.LET);

        const identifier =
            this.eat(TokenType.IDENTIFIER);

        this.eat(TokenType.ASSIGN);

        const value =
            this.expression();

        this.eat(TokenType.SEMICOLON);

        return new VariableDeclarationNode(
            identifier.value,
            value
        );

    }
    printStatement() {

        this.eat(TokenType.PRINT);

        this.eat(TokenType.LPAREN);

        const expression =
            this.expression();

        this.eat(TokenType.RPAREN);

        this.eat(TokenType.SEMICOLON);

        return new PrintNode(
            expression
        );

    }

    assignment() {

        const identifier =
            this.eat(
                TokenType.IDENTIFIER
            );

        this.eat(
            TokenType.ASSIGN
        );

        const value =
            this.expression();

        this.eat(
            TokenType.SEMICOLON
        );

        return new AssignmentNode(
            identifier.value,
            value
        );

    }

    arithmeticExpression() {

        let left =
            this.term();

        while (

            this.currentToken().type === TokenType.PLUS ||

            this.currentToken().type === TokenType.MINUS

        ) {

            const operator =
                this.currentToken();

            this.eat(operator.type);

            const right =
                this.term();

            left =
                new BinaryExpressionsNode(
                    left,
                    operator.type,
                    right
                );

        }

        return left;

    }
    expression() {

        let left =
            this.arithmeticExpression();

        const comparisonOperators = [

            TokenType.EQUAL,
            TokenType.NOT_EQUAL,
            TokenType.LESS,
            TokenType.LESS_EQUAL,
            TokenType.GREATER,
            TokenType.GREATER_EQUAL

        ];

        while (

            comparisonOperators.includes(
                this.currentToken().type
            )

        ) {

            const operator =
                this.currentToken();

            this.eat(operator.type);

            const right =
                this.arithmeticExpression();

            left =
                new ComparisonExpressionNode(
                    left,
                    operator.type,
                    right
                );

        }

        // AND / OR

        while (

            this.currentToken().type === TokenType.AND ||

            this.currentToken().type === TokenType.OR

        ) {

            const operator =
                this.currentToken();

            this.eat(operator.type);

            const right =
                this.arithmeticExpression();

            left =
                new BinaryExpressionsNode(
                    left,
                    operator.type,
                    right
                );

        }

        return left;

    }
    
    ifStatement() {

        this.eat(TokenType.IF);

        const condition =
            this.expression();

        const body =
            this.block();

        let elseBody = null;

        if (
            this.currentToken().type === TokenType.ELSE
        ) {

            this.eat(TokenType.ELSE);

            elseBody =
                this.block();

        }

        return new IfNode(
            condition,
            body,
            elseBody
        );

    }

    whileStatement() {

        this.eat(TokenType.WHILE);

        const condition =
            this.expression();

        const body =
            this.block();

        return new WhileNode(
            condition,
            body
        );

    }

    functionDeclaration() {

        this.eat(
            TokenType.DEF
        );

        const name =
            this.eat(
                TokenType.IDENTIFIER
            );

        this.eat(
            TokenType.LPAREN
        );

        const parameters = [];

        if (

            this.currentToken().type !==
            TokenType.RPAREN

        ) {

            parameters.push(

                this.eat(
                    TokenType.IDENTIFIER
                ).value

            );

            while (

                this.currentToken().type ===
                TokenType.COMMA

            ) {

                this.eat(
                    TokenType.COMMA
                );

                parameters.push(

                    this.eat(
                        TokenType.IDENTIFIER
                    ).value

                );

            }

        }

        this.eat(
            TokenType.RPAREN
        );

        const body =
            this.block();

        return new FunctionDeclarationNode(

            name.value,

            parameters,

            body

        );

    }
    returnStatement() {

        this.eat(
            TokenType.RETURN
        );

        const value =
            this.expression();

        this.eat(
            TokenType.SEMICOLON
        );

        return new ReturnNode(
            value
        );

    }
    
    block() {

        this.eat(TokenType.LBRACE);

        const statements = [];

        while (

            this.currentToken().type !==
            TokenType.RBRACE

        ) {

            statements.push(
                this.statement()
            );

        }

        this.eat(TokenType.RBRACE);

        return new BlockNode(
            statements
        );

    }

    term() {

        let left =
            this.factor();

        while (

            this.currentToken().type === TokenType.MULTIPLY ||

            this.currentToken().type === TokenType.DIVIDE

        ) {

            const operator =
                this.currentToken();

            this.eat(operator.type);

            const right =
                this.factor();

            left =
                new BinaryExpressionsNode(
                    left,
                    operator.type,
                    right
                );

        }

        return left;

    }

    factor() {

        const token =
            this.currentToken();

        // Operador unario -

        if (
            token.type === TokenType.MINUS
        ) {

            this.eat(
                TokenType.MINUS
            );

            return new UnaryExpressionNode(
                TokenType.MINUS,
                this.factor()
            );

        }
        // Operador lógico NOT

        if (
            token.type === TokenType.NOT
        ) {

            this.eat(
                TokenType.NOT
            );

            return new UnaryExpressionNode(
                TokenType.NOT,
                this.factor()
            );

        }

        // Enteros

        if (
            token.type === TokenType.INTEGER
        ) {

            this.eat(TokenType.INTEGER);

            return new NumberNode(
                token.value
            );

        }

        // Reales

        if (
            token.type === TokenType.REAL
        ) {

            this.eat(TokenType.REAL);

            return new NumberNode(
                token.value
            );

        }

        // Strings

        if (
            token.type === TokenType.STRING
        ) {

            this.eat(TokenType.STRING);

            return new StringNode(
                token.value
            );

        }

        // Boolean true

        if (
            token.type === TokenType.TRUE
        ) {

            this.eat(TokenType.TRUE);

            return new BooleanNode(
                true
            );

        }

        // Boolean false

        if (
            token.type === TokenType.FALSE
        ) {

            this.eat(TokenType.FALSE);

            return new BooleanNode(
                false
            );

        }

        // Identificadores

        if (
            token.type === TokenType.IDENTIFIER
        ) {

            const identifier =
                this.eat(
                    TokenType.IDENTIFIER
                );

            // ¿es llamada a función?

            if (

                this.currentToken().type ===
                TokenType.LPAREN

            ) {

                this.eat(
                    TokenType.LPAREN
                );

                const argumentsList = [];

                if (

                    this.currentToken().type !==
                    TokenType.RPAREN

                ) {

                    argumentsList.push(
                        this.expression()
                    );

                    while (

                        this.currentToken().type ===
                        TokenType.COMMA

                    ) {

                        this.eat(
                            TokenType.COMMA
                        );

                        argumentsList.push(
                            this.expression()
                        );

                    }

                }

                this.eat(
                    TokenType.RPAREN
                );

                return new FunctionCallNode(

                    identifier.value,

                    argumentsList

                );

            }

            return new IdentifierNode(
                identifier.value
            );

        }

        // Expresiones entre paréntesis

        if (
            token.type === TokenType.LPAREN
        ) {

            this.eat(TokenType.LPAREN);

            const expr =
                this.expression();

            this.eat(TokenType.RPAREN);

            return expr;

        }

        throw this.createSyntaxError(
            `Factor inválido: ${token.type}`,
            token
        );

    }
      

}