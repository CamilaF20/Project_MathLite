export default class WhileNode {

    constructor(condition, body) {

        this.type = "While";

        this.condition = condition;

        this.body = body;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}