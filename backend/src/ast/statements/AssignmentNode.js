export default class AssignmentNode {

    constructor(name, value) {

        this.type = "Assignment";

        this.name = name;

        this.value = value;
        this._id = Math.random().toString(36).slice(2, 9);

    }

}