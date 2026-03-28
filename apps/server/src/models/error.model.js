import mongoose, { Schema } from "mongoose";

const errorSchema = new Schema({
    errorId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    stack: {
        type: String,
        required: true
    },
    service: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: [
            "ingested",
            "classified",
            "ai_pending",
            "ai_failed_quota",
            "ai_failed_internal",
            "root_cause_identified",
            "fix_generated",
            "validated",
            "resolved",
            "failed"
        ],
        default: "ingested"
    },
    classification: {
        type: String,
        enum: ['type-error', 'reference-error', 'syntax-error', 'network-error', 'timeout-error', 'general'],
        default: 'general'
    },
    aiResult: {
        analysis: {
            type: String
        },
        rootCause: {
            type: String
        },
        analysisEvidence: {
            type: [String]
        },
        analysisAssumptions: {
            type: [String]
        },
        fixSummary: {
            type: String
        },
        patch: {
            type: [String],
            default: []
        },
        codeExample: {
            type: String
        },
        risks: {
            type: [String]
        },
        edgeCases: {
            type: [String]
        },
        mitigations: {
            type: [String]
        },
        confidence: {
            type: Number
        }
    }
}, { timestamps: true });

export const ErrorModel = mongoose.model('ErrorModel', errorSchema);