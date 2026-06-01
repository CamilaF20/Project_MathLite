export default class ReturnNode {

    constructor(value) {

        this.type = "Return";

        this.value = value;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}