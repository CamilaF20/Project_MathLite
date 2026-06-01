export default function ASTViewer({
    ast
}) {

    return (

        <div>

            <h3>AST</h3>

            <pre>

                {
                    JSON.stringify(
                        ast,
                        null,
                        2
                    )
                }

            </pre>

        </div>

    );

}