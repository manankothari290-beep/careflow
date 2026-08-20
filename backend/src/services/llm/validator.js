/**
 * Validate LLM responses to ensure they match expected schema.
 * Never blindly trust model output.
 */

function validatePreVisitSummary(data) {
  if (!data || typeof data !== 'object') return null;

  const validUrgencies = ['LOW', 'MEDIUM', 'HIGH'];
  const urgency = validUrgencies.includes(data.urgency) ? data.urgency : 'MEDIUM';

  const chiefComplaint = typeof data.chiefComplaint === 'string' && data.chiefComplaint.length > 0
    ? data.chiefComplaint
    : 'Unable to generate complaint summary.';

  let suggestedQuestions = [];
  if (Array.isArray(data.suggestedQuestions)) {
    suggestedQuestions = data.suggestedQuestions
      .filter(q => typeof q === 'string' && q.length > 0)
      .slice(0, 3);
  }

  // Ensure we always have 3 questions
  while (suggestedQuestions.length < 3) {
    suggestedQuestions.push('Please describe your symptoms in more detail.');
  }

  return { urgency, chiefComplaint, suggestedQuestions };
}

function validatePostVisitSummary(data) {
  if (!data || typeof data !== 'object') return null;

  const discussed = typeof data.discussed === 'string' && data.discussed.length > 0
    ? data.discussed
    : 'Visit summary is being prepared.';

  let medicationSchedule = [];
  if (Array.isArray(data.medicationSchedule)) {
    medicationSchedule = data.medicationSchedule
      .filter(m => m && typeof m.medication === 'string')
      .map(m => ({
        medication: m.medication,
        schedule: typeof m.schedule === 'string' ? m.schedule : 'As directed by your doctor',
      }));
  }

  const followUpInstructions = typeof data.followUpInstructions === 'string'
    ? data.followUpInstructions
    : '';

  let nextSteps = [];
  if (Array.isArray(data.nextSteps)) {
    nextSteps = data.nextSteps
      .filter(s => typeof s === 'string' && s.length > 0);
  }

  return { discussed, medicationSchedule, followUpInstructions, nextSteps };
}

module.exports = { validatePreVisitSummary, validatePostVisitSummary };
