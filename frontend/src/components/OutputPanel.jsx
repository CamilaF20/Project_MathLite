export default function OutputPanel({
    output
}) {

    return (

        <div>

            <h3>Salida</h3>

            <pre>
                {output.join("\n")}
            </pre>

        </div>

    );

}