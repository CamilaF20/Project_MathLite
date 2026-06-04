export default function OutputPanel({
  output
}) {

  return (

    <div className="output-panel">

      <h2>Salida</h2>

      <pre>

        {
          output.join("\n")
        }

      </pre>

    </div>

  );

}