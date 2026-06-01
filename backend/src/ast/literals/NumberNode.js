export default class NumberNode {

    constructor(value) {

        this.type = "Number";

        this.value = value;
        this._id = Math.random().toString(36).slice(2, 9);
    }

}