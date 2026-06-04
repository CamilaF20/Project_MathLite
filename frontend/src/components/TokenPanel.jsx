export default function TokenPanel({
  tokens
}) {

  return (

    <div>

      <h2>Tokens</h2>

      <table>

        <thead>

          <tr>

            <th>Tipo</th>

            <th>Lexema</th>

            <th>Línea</th>

            <th>Columna</th>

          </tr>

        </thead>

        <tbody>

          {
            tokens.map(
              (
                token,
                index
              ) => (

                <tr key={index}>

                  <td>
                    {token.type}
                  </td>

                  <td>
                    {token.value}
                  </td>

                  <td>
                    {token.line}
                  </td>

                  <td>
                    {token.column}
                  </td>

                </tr>

              )
            )
          }

        </tbody>

      </table>

    </div>

  );

}