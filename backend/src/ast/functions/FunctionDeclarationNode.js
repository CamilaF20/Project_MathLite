export default class FunctionDeclarationNode {

    constructor(name, parameters, body) {

        this.type = "FunctionDeclaration";

        this.name = name;

        this.parameters = parameters;

        this.body = body;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}