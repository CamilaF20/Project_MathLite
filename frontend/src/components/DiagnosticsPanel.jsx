export default function DiagnosticsPanel({

  lexicalErrors,

  syntaxErrors,

  semanticErrors

}) {

  return (

    <div>

      <h2>Diagnósticos</h2>

      <h3>
        Léxicos
      </h3>

      <ul>

        {
          lexicalErrors.map(
            (
              error,
              index
            ) => (

              <li key={index}>
                {error}
              </li>

            )
          )
        }

      </ul>

      <h3>
        Sintácticos
      </h3>

      <ul>

        {
          syntaxErrors.map(
            (
              error,
              index
            ) => (

              <li key={index}>
                {error}
              </li>

            )
          )
        }

      </ul>

      <h3>
        Semánticos
      </h3>

      <ul>

        {
          semanticErrors.map(
            (
              error,
              index
            ) => (

              <li key={index}>
                {error}
              </li>

            )
          )
        }

      </ul>

    </div>

  );

}