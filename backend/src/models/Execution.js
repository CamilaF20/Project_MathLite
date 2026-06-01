import mongoose from "mongoose";

const ExecutionSchema =
    new mongoose.Schema({

        code: String,

        output: [String],

        diagnostics: [String],

        createdAt: {

            type: Date,

            default: Date.now

        }

    });

export default mongoose.model(
    "Execution",
    ExecutionSchema
);