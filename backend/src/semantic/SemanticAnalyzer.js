import SymbolTable from "./SymbolTable.js";

export default class SemanticAnalyzer {

    constructor() {

        this.globalScope = new SymbolTable();

        this.currentScope = this.globalScope;

        this.errors = [];

        this.insideFunction = false;

    }

    analyze(node) {

        if (!node) return;

        const method = this[node.type];

        if (method) {

            return method.call(this, node);

        }

    }

    Program(node) {

        for (const stmt of node.statements) {

            if (stmt.type === "FunctionDeclaration") {

                this.registerFunction(stmt);

            }

        }

        for (const stmt of node.statements) {

            this.analyze(stmt);

        }

    }

    VariableDeclaration(node) {
        const existing =
            this.currentScope.lookupVariable(
                variableName
            );

        if (existing) {

            return valueType;

        }
    }
    Identifier(node) {

        const variableType =
            this.currentScope.lookupVariable(
                node.name ?? node.identifier?.name
            );

        if (!variableType) {

            this.errors.push(
                `Variable '${node.name ?? node.identifier?.name}' no declarada`
            );

            return "ERROR";

        }

        return variableType;

    }

    Number(node) {

        return Number.isInteger(node.value)
            ? "INT"
            : "REAL";

    }

    String(node) {

        return "STRING";

    }

    Boolean(node) {

        return "BOOL";

    }

    BinaryExpression(node) {

        const leftType =
            this.analyze(node.left);

        const rightType =
            this.analyze(node.right);

        const arithmeticOperators = [
            "PLUS",
            "MINUS",
            "MULTIPLY",
            "DIVIDE",
            "MODULO",
            "POWER"
        ];

        if (
            arithmeticOperators.includes(
                node.operator
            )
        ) {

            if (
                leftType === "STRING" ||
                rightType === "STRING"
            ) {

                this.errors.push(
                    "Operación inválida entre String y número"
                );

                return "ERROR";

            }

            if (
                leftType === "REAL" ||
                rightType === "REAL"
            ) {

                return "REAL";

            }

            return "INT";

        }

        if (
            node.operator === "AND" ||
            node.operator === "OR"
        ) {

            if (
                leftType !== "BOOL" ||
                rightType !== "BOOL"
            ) {

                this.errors.push(
                    "Operación lógica requiere booleanos"
                );

            }

            return "BOOL";

        }

        return "BOOL";

    }

    FunctionDeclaration(node) {

        const previousScope =
            this.currentScope;

        this.currentScope =
            new SymbolTable(previousScope);

        this.insideFunction = true;

        for (const parameter of node.parameters) {

            this.currentScope.defineVariable(
                parameter,
                "UNKNOWN"
            );

        }

        this.analyze(node.body);

        this.currentScope =
            previousScope;

        this.insideFunction = false;

    }

    FunctionCall(node) {

        const builtinFunctions = [
            "sin",
            "cos",
            "tan",
            "sqrt",
            "log",
            "abs",
            "floor",
            "ceil"
        ];

        if (
            builtinFunctions.includes(
                node.name ?? node.identifier?.name
            )
        ) {

            for (const arg of node.arguments) {

                this.analyze(arg);

            }

            return "REAL";

        }

        const fn =
            this.currentScope.lookupFunction(
                node.name ?? node.identifier?.name
            );

        if (!fn) {

            this.errors.push(
                `La función '${node.name ?? node.identifier?.name}' no existe`
            );

            return "ERROR";

        }

        if (
            node.arguments.length !==
            fn.params.length
        ) {

            this.errors.push(
                `Cantidad incorrecta de argumentos en '${node.name ?? node.identifier?.name}'`
            );

        }

        for (const arg of node.arguments) {

            this.analyze(arg);

        }

        return fn.returnType;

    }

    Return(node) {

        if (!this.insideFunction) {

            this.errors.push(
                "return fuera de una función"
            );

        }

        if (node.value) {

            return this.analyze(
                node.value
            );

        }

    }

    Block(node) {

        const previousScope =
            this.currentScope;

        this.currentScope =
            new SymbolTable(previousScope);

        for (const statement of node.statements) {

            this.analyze(statement);

        }

        this.currentScope =
            previousScope;

    }

    Print(node) {

        this.analyze(
            node.expression
        );

    }

    Assignment(node) {

        const variableType =
            this.currentScope.lookupVariable(
                node.name ?? node.identifier?.name
            );

        if (!variableType) {

            this.errors.push(
                `Variable '${node.name ?? node.identifier?.name}' no declarada`
            );

            return;

        }

        const valueType =
            this.analyze(node.value);

        if (
            variableType !== "UNKNOWN" &&
            valueType !== "UNKNOWN" &&
            variableType !== valueType
        ) {

            this.errors.push(
                "Tipos incompatibles en asignación"
            );

        }

    }

    ComparisonExpression(node) {

        this.analyze(node.left);

        this.analyze(node.right);

        return "BOOL";

    }

    UnaryExpression(node) {

        return this.analyze(
            node.operand
        );

    }

    If(node) {

        const conditionType =
            this.analyze(node.condition);

        if (
            conditionType !== "BOOL"
        ) {

            this.errors.push(
                "La condición del if debe ser booleana"
            );

        }

        this.analyze(node.body);

        if (node.elseBody) {

            this.analyze(
                node.elseBody
            );

        }

    }

    While(node) {

        const conditionType =
            this.analyze(node.condition);

        if (
            conditionType !== "BOOL"
        ) {

            this.errors.push(
                "La condición del while debe ser booleana"
            );

        }

        this.analyze(
            node.body
        );

    }

}