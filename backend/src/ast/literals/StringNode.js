export default class StringNode {

    constructor(value) {

        this.type = "String";
        this.value = value;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}