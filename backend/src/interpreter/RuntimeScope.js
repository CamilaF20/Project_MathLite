export default class RuntimeScope {

    constructor(parent = null) {

        this.parent = parent;

        this.variables = new Map();

        this.functions = new Map();

    }

    defineVariable(name, value) {

        if (this.variables.has(name)) {

            throw new Error(
                `Variable '${name}' redeclarada`
            );

        }

        this.variables.set(name, value);

    }

    getVariable(name) {

        if (
            this.variables.has(name)
        ) {

            return this.variables.get(
                name
            );

        }

        if (this.parent) {

            return this.parent.getVariable(
                name
            );

        }

        throw new Error(
            `Variable '${name}' no existe`
        );

    }

    assignVariable(
        name,
        value
    ) {

        if (
            this.variables.has(name)
        ) {

            this.variables.set(
                name,
                value
            );

            return;
        }

        if (this.parent) {

            this.parent.assignVariable(
                name,
                value
            );

            return;
        }

        throw new Error(
            `Variable '${name}' no existe`
        );

    }

    defineFunction(
        name,
        fn
    ) {

        this.functions.set(
            name,
            fn
        );

    }

    getFunction(name) {

        if (
            this.functions.has(name)
        ) {

            return this.functions.get(
                name
            );

        }

        if (this.parent) {

            return this.parent.getFunction(
                name
            );

        }

        throw new Error(
            `Función '${name}' no existe`
        );

    }

}