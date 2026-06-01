export default class IdentifierNode {

    constructor(name) {

        this.type = "Identifier";
        this.name = name;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}