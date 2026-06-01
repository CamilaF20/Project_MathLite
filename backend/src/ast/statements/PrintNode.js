export default class PrintNode {

    constructor(expression) {

        this.type = "Print";

        this.expression = expression;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}