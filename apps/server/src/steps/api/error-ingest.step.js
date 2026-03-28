import { connectDB } from '../../db/index.js'
import { ErrorModel } from '../../models/error.model.js'
import crypto from 'crypto';

export const config = {
    name: 'errorIngestAPI',
    type: 'api',
    description: 'Ingest error reports from clients',
    path: '/api/v1/errors/ingest',
    method: 'POST',
    emits: ['error.received'],
}

export const handler = async (req, { logger, emit }) => {
    try {
        // const apiKey = req.headers['x-api-key'];
        // if (apiKey !== process.env.FIXR_API_KEY) { // Use FIXR_TEST_API_KEY for testing(MVP)
        //     return {
        //         status: 401,
        //         body: {
        //             success: false,
        //             message: 'Invalid or missing API key'
        //         }
        //     };
        // }
        await connectDB();
        const { stack, service } = req.body;

        if (!stack || !service) {
            return {
                status: 400,
                body: {
                    success: false,
                    message: 'Missing required fields: stack and service'
                }
            };
        };

        const errorId = `ERR_${crypto.randomUUID()}`;

        const errorReport = {
            errorId,
            stack,
            service,
            status: 'ingested'
        };

        await ErrorModel.create(errorReport);

        logger.info(`Ingested error report: ${errorId} from service: ${service}`);

        await emit({
            topic: 'error.received',
            data: {
                errorId
            }
        });

        return {
            status: 201,
            body: {
                success: true,
                message: "Error received. Analysis started.",   
                errorId
            }
        };
    } catch (error) {
        logger.error('Error ingesting error report:', error);
        return {
            status: 500,
            body: { message: 'Internal server error' }
        }
    }

}