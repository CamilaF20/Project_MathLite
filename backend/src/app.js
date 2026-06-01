import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import compilerRoutes from "./routes/CompilerRoutes.js";
import { connectDB } from "./database/mongo.js";

dotenv.config();

const app = express();

app.use(cors());

app.use(express.json());

app.use(
    "/api/compiler",
    compilerRoutes
);

// Conectar MongoDB
connectDB();

const PORT =
    process.env.PORT || 3000;

app.listen(PORT, () => {

    console.log(
        `Servidor iniciado en puerto ${PORT}`
    );

});