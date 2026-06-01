export default class FunctionCallNode {

    constructor(name, argumentsList) {

        this.type = "FunctionCall";

        this.name = name;

        this.arguments = argumentsList;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}