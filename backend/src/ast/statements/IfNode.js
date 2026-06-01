export default class IfNode {

    constructor(condition, body) {

        this.type = "If";

        this.condition = condition;

        this.body = body;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}