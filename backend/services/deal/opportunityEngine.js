class OpportunityEngine {
    /**
     * Compute AI Opportunity Score (HOT | WARM | COLD) and Next Best Action
     */
    evaluateOpportunity(dealValue = 0, lead = null, stageName = 'New Lead') {
        let scorePoints = 50;

        if (dealValue >= 50000) scorePoints += 25;
        else if (dealValue >= 20000) scorePoints += 15;

        if (lead) {
            if (lead.replied) scorePoints += 20;
            if (lead.status === 'MEETING_BOOKED' || lead.status === 'QUALIFIED') scorePoints += 15;
            if (lead.totalScore && lead.totalScore >= 80) scorePoints += 10;
        }

        if (stageName === 'Negotiation' || stageName === 'Proposal Sent') {
            scorePoints += 15;
        }

        let aiOpportunityScore = 'WARM';
        if (scorePoints >= 80) aiOpportunityScore = 'HOT';
        else if (scorePoints < 50) aiOpportunityScore = 'COLD';

        let aiNextBestAction = 'Follow-up with prospect';
        if (stageName === 'New Lead') {
            aiNextBestAction = 'Schedule discovery call to qualify requirements';
        } else if (stageName === 'Contacted') {
            aiNextBestAction = 'Send website audit & personalized AI proposal';
        } else if (stageName === 'Qualified') {
            aiNextBestAction = 'Schedule 30-min product demo meeting';
        } else if (stageName === 'Meeting Scheduled') {
            aiNextBestAction = 'Prepare customized pitch deck & pricing terms';
        } else if (stageName === 'Proposal Sent') {
            aiNextBestAction = 'Follow up on proposal feedback & address objections';
        } else if (stageName === 'Negotiation') {
            aiNextBestAction = 'Finalize contract terms & request formal signature';
        } else if (stageName === 'Won') {
            aiNextBestAction = 'Initiate customer onboarding flow';
        } else if (stageName === 'Lost') {
            aiNextBestAction = 'Schedule 90-day win-back reminder';
        }

        return {
            aiOpportunityScore,
            aiNextBestAction,
            scorePoints
        };
    }
}

module.exports = new OpportunityEngine();
