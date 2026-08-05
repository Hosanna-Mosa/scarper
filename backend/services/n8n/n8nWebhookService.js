const crypto = require('crypto');
const axios = require('axios');
const WorkflowSettings = require('../../models/WorkflowSettings');
const WorkflowExecution = require('../../models/WorkflowExecution');
const encryptionUtils = require('../../utils/encryptionUtils');

class N8nWebhookService {
    // Generate HMAC SHA-256 signature for outgoing webhook payload
    generateSignature(payloadString, secret) {
        if (!secret) return '';
        try {
            const rawSecret = encryptionUtils.decrypt(secret);
            return crypto
                .createHmac('sha256', rawSecret)
                .update(payloadString)
                .digest('hex');
        } catch {
            return crypto
                .createHmac('sha256', secret)
                .update(payloadString)
                .digest('hex');
        }
    }

    // Validate incoming signature
    validateSignature(payloadString, signature, secret) {
        if (!signature || !secret) return true;
        const expected = this.generateSignature(payloadString, secret);
        try {
            return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
        } catch {
            return false;
        }
    }

    // Helper for error message classification
    classifyError(error) {
        if (error.response) {
            const status = error.response.status;
            if (status === 401) return 'HTTP 401 Unauthorized: Invalid Webhook Credentials';
            if (status === 403) return 'HTTP 403 Forbidden: Webhook Endpoint Rejected Token';
            if (status === 404) return 'HTTP 404 Not Found: Invalid Webhook URL Path';
            if (status === 408) return 'HTTP 408 Request Timeout';
            if (status >= 500) return `HTTP ${status} Internal Server Error from Webhook Listener`;
            return `HTTP ${status} Error: ${error.response.data?.message || error.message}`;
        }
        if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
            return 'Connection Refused / DNS Failure: Webhook host is unreachable';
        }
        if (error.code === 'ECONNABORTED') {
            return 'Connection Timeout: Webhook request exceeded configured timeout limit';
        }
        return error.message || 'Unknown Network Error';
    }

    // Send Webhook Event to n8n Endpoint with Retry Loop
    async sendWebhookEvent(targetUrl, eventName, dataPayload = {}) {
        const startTime = Date.now();
        let settings = await WorkflowSettings.findOne().catch(() => null);

        const secret = process.env.N8N_WEBHOOK_SECRET || settings?.webhookSecret || 'whsec_scarper_n8n_secret_key';
        const maxRetries = settings?.retryAttempts || 3;
        const timeoutMs = settings?.timeoutMs || 30000;

        const bodyString = JSON.stringify(dataPayload);
        const signature = this.generateSignature(bodyString, secret);

        let attempt = 0;
        let lastError = null;
        let lastStatus = 0;

        while (attempt < maxRetries) {
            attempt++;
            try {
                const response = await axios.post(targetUrl, dataPayload, {
                    headers: {
                        'Content-Type': 'application/json',
                        'X-N8n-Signature': signature
                    },
                    timeout: timeoutMs
                });

                const durationMs = Date.now() - startTime;
                lastStatus = response.status || 200;

                // Log execution to MongoDB
                await WorkflowExecution.create({
                    executionId: `n8n_wh_${Date.now()}_${attempt}`,
                    workflowId: dataPayload.leadId || eventName,
                    event: eventName,
                    status: 'success',
                    durationMs,
                    targetUrl,
                    retryCount: attempt - 1,
                    timestamp: new Date()
                }).catch(() => {});

                return {
                    success: true,
                    statusCode: lastStatus,
                    durationMs,
                    attempts: attempt,
                    responseData: response.data
                };
            } catch (error) {
                lastError = error;
                lastStatus = error.response?.status || 0;

                // Exponential delay before retry (e.g. 300ms, 600ms)
                if (attempt < maxRetries) {
                    await new Promise((res) => setTimeout(res, attempt * 300));
                }
            }
        }

        const durationMs = Date.now() - startTime;
        const reason = this.classifyError(lastError);

        // Log failed execution to MongoDB
        await WorkflowExecution.create({
            executionId: `n8n_wh_fail_${Date.now()}`,
            workflowId: dataPayload.leadId || eventName,
            event: eventName,
            status: 'failed',
            errorDetails: reason,
            durationMs,
            targetUrl,
            retryCount: attempt,
            timestamp: new Date()
        }).catch(() => {});

        return {
            success: false,
            statusCode: lastStatus,
            durationMs,
            attempts: attempt,
            errorReason: reason
        };
    }
}

module.exports = new N8nWebhookService();
