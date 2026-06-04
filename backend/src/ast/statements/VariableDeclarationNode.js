import IdentifierNode from "../expressions/IdentifierNode.js";

export default class VariableDeclarationNode {

    constructor(name, value) {

        this.type = "VariableDeclaration";

        this.identifier =
            new IdentifierNode(name);

        this.value = value;

        this._id =
            Math.random()
                .toString(36)
                .slice(2, 9);

    }

}