export default class BinaryExpressionsNode {

    constructor(left, operator, right) {

        this.type = "BinaryExpression";

        this.left = left;
        this.operator = operator;
        this.right = right;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}