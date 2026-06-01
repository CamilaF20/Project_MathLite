export default class BooleanNode {

    constructor(value) {

        this.type = "Boolean";

        this.value = value;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}