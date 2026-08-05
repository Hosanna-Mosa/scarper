const ALLOWED_STATUSES = [
    'New', 'Interested', 'Follow-up', 'Not Interested', 'Call Back', 'Rejected', 'Remind Me', 'Already has Website',
    'NEW', 'QUALIFIED', 'CONTACTED', 'INTERESTED', 'NOT_INTERESTED', 'FOLLOW_UP', 'MEETING_BOOKED', 'PROPOSAL_SENT', 'CLIENT', 'LOST',
    'NO_EMAIL', 'PROCESSED', 'PENDING', 'PROCESSING', 'no_email', 'processed', 'pending', 'processing', 'new_unprocessed'
];

const ALLOWED_TAGS = [
    'High Priority', 'Restaurant', 'Gym', 'Needs Website', 'SEO', 'Automation', 'Returning Lead', 'Duplicate', 'VIP'
];

const validateLeadUpdate = (data) => {
    const errors = [];
    
    if (data.status && !ALLOWED_STATUSES.includes(data.status)) {
        errors.push(`Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}`);
    }

    if (data.tags) {
        if (!Array.isArray(data.tags)) {
            errors.push('Tags must be an array of strings.');
        } else {
            const invalidTags = data.tags.filter(tag => !ALLOWED_TAGS.includes(tag));
            if (invalidTags.length > 0) {
                errors.push(`Invalid tags: ${invalidTags.join(', ')}. Must be one of: ${ALLOWED_TAGS.join(', ')}`);
            }
        }
    }

    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        errors.push('Invalid email format.');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};

const validateNote = (data) => {
    const errors = [];

    if (!data.message || typeof data.message !== 'string' || data.message.trim() === '') {
        errors.push('Note message is required and cannot be empty.');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};

module.exports = {
    validateLeadUpdate,
    validateNote,
    ALLOWED_STATUSES,
    ALLOWED_TAGS
};
