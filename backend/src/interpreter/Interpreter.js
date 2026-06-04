import RuntimeScope from "./RuntimeScope.js";
import ReturnSignal from "./ReturnSignal.js";

export default class Interpreter {

    constructor() {

        this.globalScope =
            new RuntimeScope();

        this.currentScope =
            this.globalScope;

        this.trace = [];

    }

    execute(node) {

        if (!node) return null;

        const method = this[node.type];

        if (method) {

            const nodeId = node._id || null;

            this.trace.push({ event: "enter", id: nodeId, type: node.type });

            try {
                const result = method.call(this, node);

                this.trace.push({ event: "exit", id: nodeId, type: node.type, value: result });

                return result;
            } catch (err) {
                this.trace.push({ event: "error", id: nodeId, type: node.type, error: err.message });
                throw err;
            }

        }

        throw new Error(
            `Nodo no soportado: ${node.type}`
        );

    }

    getTrace() {
        return this.trace;
    }

    Program(node) {

        let result = null;

        for (
            const statement
            of node.statements
        ) {

            result =
                this.execute(
                    statement
                );

        }

        return result;

    }

    Number(node) {

        return node.value;

    }

    String(node) {

        return node.value;

    }

    Boolean(node) {

        return node.value;

    }

    Identifier(node) {

        return this.currentScope
            .getVariable(
                node.name ?? node.identifier?.name
            );

    }

    VariableDeclaration(node) {

        const name =
            node.name ??
            node.identifier?.name;

        const value =
            this.execute(
                node.value
            );

        try {

            this.currentScope
                .defineVariable(
                    name,
                    value
                );

        } catch {

            this.currentScope
                .assignVariable(
                    name,
                    value
                );

        }

    }

    Assignment(node) {

        const value =
            this.execute(
                node.value
            );

        this.currentScope
            .assignVariable(
                node.name ?? node.identifier?.name,
                value
            );

    }

    BinaryExpression(node) {

        const left =
            this.execute(
                node.left
            );

        const right =
            this.execute(
                node.right
            );

        switch (
            node.operator
        ) {

            case "MODULO":

                if (right === 0) {
                    throw new Error(
                        "Error de ejecución: módulo por cero"
                    );
                }

                return left % right;

            case "POWER":
                return left ** right;

            case "PLUS":
                return left + right;

            case "MINUS":
                return left - right;

            case "MULTIPLY":
                return left * right;

            case "DIVIDE":

                if (right === 0) {
                    throw new Error(
                        "Error de ejecución: división por cero"
                    );
                }

                return left / right;

            case "AND":
                return left && right;

            case "OR":
                return left || right;

        }

    }

    ComparisonExpression(node) {

        const left =
            this.execute(
                node.left
            );

        const right =
            this.execute(
                node.right
            );

        switch (
            node.operator
        ) {

            case "GREATER":
                return left > right;

            case "LESS":
                return left < right;

            case "EQUAL":
                return left === right;

            case "NOT_EQUAL":
                return left !== right;

            case "GREATER_EQUAL":
                return left >= right;

            case "LESS_EQUAL":
                return left <= right;
        }

    }

    Print(node) {

        console.log(
            this.execute(
                node.expression
            )
        );

    }

    If(node) {

        const condition =
            this.execute(
                node.condition
            );

        if (condition) {

            this.execute(
                node.body
            );

        } else if (node.elseBody) {

            this.execute(
                node.elseBody
            );

        }

    }
    Block(node) {

        for (
            const statement
            of node.statements
        ) {

            this.execute(
                statement
            );

        }

    }

    While(node) {

        while (

            this.execute(
                node.condition
            )

        ) {

            this.execute(
                node.body
            );

        }

    }

    FunctionDeclaration(node) {

        this.currentScope
            .defineFunction(
                node.name ?? node.identifier?.name,
                node
            );

    }

    Return(node) {

        const value =
            this.execute(
                node.value
            );

        throw new ReturnSignal(
            value
        );

    }
    FunctionCall(node) {

        const builtin = {
            sin: Math.sin,
            cos: Math.cos,
            tan: Math.tan,
            sqrt: Math.sqrt,
            log: Math.log,
            abs: Math.abs,
            floor: Math.floor,
            ceil: Math.ceil
        };

        const name =
            node.name ?? node.identifier?.name;

        if (builtin[name]) {

            const args =
                node.arguments.map(
                    arg => this.execute(arg)
                );

            return builtin[name](...args);
        }

        const fn =
            this.currentScope.getFunction(name);

        if (!fn) {

            throw new Error(
                `La función '${name}' no existe`
            );
        }

        if (
            node.arguments.length !==
            fn.parameters.length
        ) {

            throw new Error(
                `La función '${name}' esperaba ${fn.parameters.length} argumentos y recibió ${node.arguments.length}`
            );
        }

        const localScope =
            new RuntimeScope(
                this.currentScope
            );

        for (

            let i = 0;

            i < fn.parameters.length;

            i++

        ) {

            const parameter =
                fn.parameters[i];

            const argument =
                this.execute(
                    node.arguments[i]
                );

            localScope
                .defineVariable(
                    parameter,
                    argument
                );

        }

        const previousScope =
            this.currentScope;

        this.currentScope =
            localScope;

        try {

            this.execute(
                fn.body
            );

        } catch(error) {

            this.currentScope =
                previousScope;

            if (
                error instanceof
                ReturnSignal
            ) {

                return error.value;

            }

            throw error;

        }

        this.currentScope =
            previousScope;

        return null;

    }

    UnaryExpression(node) {

        const value =
            this.execute(
                node.operand
            );

        switch (
            node.operator
        ) {

            case "MINUS":
                return -value;

            case "NOT":
                return !value;

        }

    }

    

}