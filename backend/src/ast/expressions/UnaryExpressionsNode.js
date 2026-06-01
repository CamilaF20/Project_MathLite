export default class UnaryExpressionNode {

    constructor(operator, operand) {

        this.type = "UnaryExpression";

        this.operator = operator;

        this.operand = operand;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}