const OpenAI = require('openai');
const env = require('../../config/env');
const { PRE_VISIT_SYSTEM_PROMPT, PRE_VISIT_USER_PROMPT, POST_VISIT_SYSTEM_PROMPT, POST_VISIT_USER_PROMPT } = require('./prompts');
const { validatePreVisitSummary, validatePostVisitSummary } = require('./validator');
const { PreVisitSummary, PostVisitSummary, Symptom, ConsultationNote, Prescription } = require('../../models');

class LLMService {
  constructor() {
    this.client = null;
    if (env.LLM_API_KEY) {
      this.client = new OpenAI({ apiKey: env.LLM_API_KEY });
    }
  }

  /**
   * Generate a pre-visit summary from patient symptoms.
   * Never blocks appointment creation on failure.
   */
  async generatePreVisitSummary(appointmentId) {
    // Create or get pending summary
    let summary = await PreVisitSummary.findOne({ appointmentId });
    if (!summary) {
      summary = await PreVisitSummary.create({ appointmentId, status: 'PENDING' });
    }

    try {
      const symptom = await Symptom.findOne({ appointmentId });
      if (!symptom) {
        summary.status = 'FAILED';
        summary.error = 'No symptoms submitted';
        await summary.save();
        return summary;
      }

      if (!this.client) {
        // LLM not configured — create a basic summary from symptoms
        summary.urgency = 'MEDIUM';
        summary.chiefComplaint = symptom.description;
        summary.suggestedQuestions = [
          'When did the symptoms begin?',
          'How frequently do they occur?',
          'Are there specific triggers or alleviating factors?',
        ];
        summary.status = 'COMPLETED';
        await summary.save();
        return summary;
      }

      const symptomsText = [
        symptom.description,
        symptom.duration ? `Duration: ${symptom.duration}` : '',
        symptom.severity ? `Severity: ${symptom.severity}` : '',
        symptom.additionalContext ? `Additional context: ${symptom.additionalContext}` : '',
      ].filter(Boolean).join('\n');

      const response = await this.client.chat.completions.create({
        model: env.LLM_MODEL,
        messages: [
          { role: 'system', content: PRE_VISIT_SYSTEM_PROMPT },
          { role: 'user', content: PRE_VISIT_USER_PROMPT(symptomsText) },
        ],
        temperature: 0.3,
        max_tokens: 500,
        response_format: { type: 'json_object' },
      });

      const rawContent = response.choices[0]?.message?.content;
      summary.rawResponse = rawContent;

      const parsed = JSON.parse(rawContent);
      const validated = validatePreVisitSummary(parsed);

      if (validated) {
        summary.urgency = validated.urgency;
        summary.chiefComplaint = validated.chiefComplaint;
        summary.suggestedQuestions = validated.suggestedQuestions;
        summary.status = 'COMPLETED';
      } else {
        summary.status = 'FAILED';
        summary.error = 'Invalid response format';
      }
    } catch (err) {
      console.error('Pre-visit summary generation failed:', err.message);
      summary.status = 'FAILED';
      summary.error = err.message;
    }

    await summary.save();
    return summary;
  }

  /**
   * Generate a post-visit summary from consultation notes and prescription.
   * Never blocks the consultation submission flow.
   */
  async generatePostVisitSummary(appointmentId) {
    let summary = await PostVisitSummary.findOne({ appointmentId });
    if (!summary) {
      summary = await PostVisitSummary.create({ appointmentId, status: 'PENDING' });
    }

    try {
      const [consultationNote, prescription] = await Promise.all([
        ConsultationNote.findOne({ appointmentId }),
        Prescription.findOne({ appointmentId }),
      ]);

      if (!consultationNote) {
        summary.status = 'FAILED';
        summary.error = 'No consultation notes found';
        await summary.save();
        return summary;
      }

      const prescriptionText = prescription
        ? prescription.medications.map(m =>
            `${m.name} ${m.dosage} - ${m.frequency} for ${m.duration}${m.instructions ? ` (${m.instructions})` : ''}`
          ).join('\n')
        : 'No medications prescribed';

      if (!this.client) {
        // LLM not configured — create basic summary
        summary.discussed = consultationNote.notes;
        summary.medicationSchedule = prescription
          ? prescription.medications.map(m => ({
              medication: `${m.name} ${m.dosage}`,
              schedule: `${m.frequency} for ${m.duration}`,
            }))
          : [];
        summary.followUpInstructions = 'Please follow your doctor\'s instructions.';
        summary.nextSteps = [
          'Take your medications as prescribed.',
          'Contact your doctor if symptoms persist.',
          'Schedule a follow-up appointment if recommended.',
        ];
        summary.status = 'COMPLETED';
        await summary.save();
        return summary;
      }

      const response = await this.client.chat.completions.create({
        model: env.LLM_MODEL,
        messages: [
          { role: 'system', content: POST_VISIT_SYSTEM_PROMPT },
          { role: 'user', content: POST_VISIT_USER_PROMPT(consultationNote.notes, prescriptionText) },
        ],
        temperature: 0.3,
        max_tokens: 800,
        response_format: { type: 'json_object' },
      });

      const rawContent = response.choices[0]?.message?.content;
      summary.rawResponse = rawContent;

      const parsed = JSON.parse(rawContent);
      const validated = validatePostVisitSummary(parsed);

      if (validated) {
        summary.discussed = validated.discussed;
        summary.medicationSchedule = validated.medicationSchedule;
        summary.followUpInstructions = validated.followUpInstructions;
        summary.nextSteps = validated.nextSteps;
        summary.status = 'COMPLETED';
      } else {
        summary.status = 'FAILED';
        summary.error = 'Invalid response format';
      }
    } catch (err) {
      console.error('Post-visit summary generation failed:', err.message);
      summary.status = 'FAILED';
      summary.error = err.message;
    }

    await summary.save();
    return summary;
  }
}

module.exports = new LLMService();
