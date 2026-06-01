export default function CodeEditor({
    code,
    setCode
}) {

    return (

        <textarea

            rows="20"

            cols="80"

            value={code}

            onChange={(e) =>
                setCode(
                    e.target.value
                )
            }

        />

    );

}