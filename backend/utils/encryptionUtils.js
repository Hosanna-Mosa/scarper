const crypto = require('crypto');

// Secret key derived from environment or fallback key (32 bytes)
const ENCRYPTION_KEY = crypto
    .createHash('sha256')
    .update(process.env.N8N_ENCRYPTION_SECRET || 'scarper_n8n_master_encryption_key_2026')
    .digest();

const ALGORITHM = 'aes-256-gcm';

const encryptionUtils = {
    // Encrypt string to iv:authTag:encrypted
    encrypt: (text) => {
        if (!text) return '';
        if (text.startsWith('enc:')) return text; // Already encrypted
        try {
            const iv = crypto.randomBytes(12);
            const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
            let encrypted = cipher.update(text, 'utf8', 'hex');
            encrypted += cipher.final('hex');
            const tag = cipher.getAuthTag().toString('hex');
            return `enc:${iv.toString('hex')}:${tag}:${encrypted}`;
        } catch (err) {
            console.error('[encryptionUtils] Encrypt error:', err.message);
            return text;
        }
    },

    // Decrypt enc:iv:authTag:encrypted back to plain text
    decrypt: (cipherText) => {
        if (!cipherText || !cipherText.startsWith('enc:')) return cipherText || '';
        try {
            const parts = cipherText.split(':');
            if (parts.length !== 4) return cipherText;
            const iv = Buffer.from(parts[1], 'hex');
            const tag = Buffer.from(parts[2], 'hex');
            const encryptedText = parts[3];

            const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
            decipher.setAuthTag(tag);
            let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
            decrypted += decipher.final('utf8');
            return decrypted;
        } catch (err) {
            console.error('[encryptionUtils] Decrypt error:', err.message);
            return cipherText;
        }
    },

    // Mask secret for safe API responses
    maskSecret: (secret, visibleChars = 8) => {
        if (!secret) return 'Not Set';
        const plain = secret.startsWith('enc:') ? encryptionUtils.decrypt(secret) : secret;
        if (plain.length <= visibleChars) return '********';
        return `${plain.substring(0, visibleChars)}****************`;
    }
};

module.exports = encryptionUtils;
