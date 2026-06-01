export default class SymbolTable {

    constructor(parent = null) {

        this.parent = parent;

        this.variables = new Map();

        this.functions = new Map();

    }

    defineVariable(name, type) {

        if (
            this.variables.has(name)
        ) {

            throw new Error(
                `Variable '${name}' redeclarada`
            );

        }

        this.variables.set(
            name,
            type
        );

    }

    lookupVariable(name) {

        if (
            this.variables.has(name)
        ) {

            return this.variables.get(name);

        }

        if (this.parent) {

            return this.parent.lookupVariable(
                name
            );

        }

        return null;

    }

    defineFunction(
        name,
        params,
        returnType
    ) {

        this.functions.set(
            name,
            {
                params,
                returnType
            }
        );

    }

    lookupFunction(name) {

        if (
            this.functions.has(name)
        ) {

            return this.functions.get(name);

        }

        if (this.parent) {

            return this.parent.lookupFunction(
                name
            );

        }

        return null;

    }

}