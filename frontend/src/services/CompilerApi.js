import axios from "axios";

const API_URL =
    "http://localhost:3000/api/compiler/execute";

export async function executeCode(code) {

    const response =
        await axios.post(
            API_URL,
            { code }
        );

    return response.data;
}