import { connectDB } from "../../db/index.js";
import { ErrorModel } from "../../models/error.model.js";

export const config = {
    name: 'errorClassificationEvent',
    type: 'event',
    description: 'Classifying ingested error and prepare for analysis',
    subscribes: ['error.received'],
    emits: ['error.classified'],
}

export const handler = async (input, { logger, emit}) => {
    try {
        await connectDB();
        const { errorId } = input;
        if(!errorId){
            logger.error('No errorId found in input');
            return;
        }
        
        logger.info(`Classifying error with ID: ${errorId}`);

        const errorRecord = await ErrorModel.findOne({ errorId });
        if(!errorRecord){
            logger.error(`No error record found for errorId: ${errorId}`);
            return;
        }

        const stack = errorRecord.stack.toLowerCase();
        // Simple classification logic based on stack trace content for MVP
        let category = 'general';
        if (stack.includes('typeerror')) {
            category = 'type-error';
        } else if (stack.includes('referenceerror')) {
            category = 'reference-error';
        } else if (stack.includes('syntaxerror')) {
            category = 'syntax-error';
        } else if (stack.includes('networkerror') || stack.includes('fetch') || stack.includes('econnrefused')) {
            category = 'network-error';
        } else if (stack.includes('timeout')) {
            category = 'timeout-error';
        }

        errorRecord.status = 'classified';
        errorRecord.classification = category;
        await errorRecord.save();

        logger.info(`Classified error ${errorId} as ${category}`);

        await emit({
            topic: 'error.classified',
            data: {
                errorId,
                classification: category
            }
        });

    } catch (error) {
        logger.error('Error in error classification step:', error);
    }
}