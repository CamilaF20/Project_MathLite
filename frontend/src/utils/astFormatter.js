export function formatAST(
    node,
    indent = 0
) {

    if (!node)
        return "";

    let result =
        " ".repeat(indent) +
        node.type +
        "\n";

    for (const key in node) {

        if (
            typeof node[key] === "object"
        ) {

            result +=
                formatAST(
                    node[key],
                    indent + 2
                );

        }

    }

    return result;

}