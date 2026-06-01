import { useState } from "react";
import "./App.css";

function formatAST(node, indent = 0) {
  if (!node) return "";

  let result =
    " ".repeat(indent) + node.type + "\n";

  for (const key in node) {
    if (key === "type") continue;

    const value = node[key];

    if (Array.isArray(value)) {
      result +=
        " ".repeat(indent + 2) +
        key +
        ":\n";

      value.forEach((item) => {
        result += formatAST(
          item,
          indent + 4
        );
      });
    }

    else if (
      typeof value === "object" &&
      value !== null
    ) {
      result +=
        " ".repeat(indent + 2) +
        key +
        ":\n";

      result += formatAST(
        value,
        indent + 4
      );
    }

    else {
      result +=
        " ".repeat(indent + 2) +
        `${key}: ${value}\n`;
    }
  }

  return result;
}

function App() {

  const [code, setCode] = useState(
`let x = 10;
print(x);`
  );

  const [output, setOutput] =
    useState([]);

  const [lexicalErrors,
    setLexicalErrors] =
    useState([]);

  const [semanticErrors,
    setSemanticErrors] =
    useState([]);

  const [ast, setAst] =
    useState(null);

  const API_URL =
    import.meta.env.VITE_API_URL ||
    "http://localhost:3000/api/compiler/execute";

  async function executeCode() {

    try {

      const response =
        await fetch(
          API_URL,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json"
            },

            body: JSON.stringify({
              code
            })
          }
        );

      const data =
        await response.json();

      setOutput(
        data.output || []
      );

      setLexicalErrors(
        data.lexicalErrors || []
      );

      setSemanticErrors(
        data.semanticErrors || []
      );

      setAst(
        data.ast || null
      );

    } catch (error) {

      console.error(error);

    }
  }

  return (

    <div className="container">

      <h1>
        MathLite Compiler
      </h1>

      <div className="editor-card">

        <h2>Editor</h2>

        <textarea

          value={code}

          onChange={(e) =>
            setCode(e.target.value)
          }

          placeholder="Escriba su programa aquí..."
        />

        <button
          onClick={executeCode}
        >
          Ejecutar
        </button>

      </div>

      <div className="results">

        <div className="card">

          <h2>Salida</h2>

          <pre>
            {output.join("\n")}
          </pre>

        </div>

        <div className="card">

          <h2>
            Diagnósticos
          </h2>

          <h3>
            Léxicos
          </h3>

          <ul>

            {
              lexicalErrors.map(
                (error, index) => (

                  <li key={index}>
                    Línea {error.line}: {error.message}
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
                (error, index) => (

                  <li key={index}>
                    {error}
                  </li>

                )
              )
            }

          </ul>

        </div>

      </div>

      <div className="card ast-card">

        <h2>
          AST
        </h2>

        <pre>
          {ast
            ? formatAST(ast)
            : ""}
        </pre>

      </div>

    </div>
  );
}

export default App;