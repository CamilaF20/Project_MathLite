export default class SemanticError {

    constructor(
        message,
        line = null
    ) {

        this.message = message;

        this.line = line;

    }

}