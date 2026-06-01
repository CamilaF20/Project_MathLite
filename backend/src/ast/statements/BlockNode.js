export default class BlockNode {

    constructor(statements = []) {

        this.type = "Block";

        this.statements = statements;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}