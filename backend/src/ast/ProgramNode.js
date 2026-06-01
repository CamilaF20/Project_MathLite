export default class ProgramNode {

    constructor(statements = []) {
        this.type = "Program";
        this.statements = statements;
        this._id = Math.random().toString(36).slice(2, 9);
    }

}