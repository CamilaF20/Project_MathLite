export default function DiagnosticsPanel({

    lexicalErrors,

    semanticErrors

}) {

    return (

        <div>

            <h3>Diagnósticos</h3>

            <ul>

                {
                    lexicalErrors.map(
                        (e, i) => (

                            <li key={i}>
                                {e.message}
                            </li>

                        )
                    )
                }

                {
                    semanticErrors.map(
                        (e, i) => (

                            <li key={i}>
                                {e}
                            </li>

                        )
                    )
                }

            </ul>

        </div>

    );

}