export default function Editor({
  code,
  setCode,
  executeCode
}) {

  return (

    <div className="editor-panel">

      <h2>Editor</h2>

      <textarea
        value={code}
        onChange={(e) =>
          setCode(e.target.value)
        }
      />

      <button
        onClick={executeCode}
      >
        Ejecutar
      </button>

    </div>

  );

}