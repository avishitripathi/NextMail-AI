const axios = require('axios');
const EmailHistory = require('../models/EmailHistory');


// ================================
// GENERATE EMAIL
// ================================
exports.generateEmail = async (req, res) => {
    try {
        const { prompt } = req.body;

        // Check prompt
        if (!prompt) {
            return res.status(400).json({
                message: 'Prompt is required'
            });
        }

        // Check prompt type
        if (typeof prompt !== 'string') {
            return res.status(400).json({
                message: 'Prompt must be a string'
            });
        }

        // Check empty prompt
        if (prompt.trim().length === 0) {
            return res.status(400).json({
                message: 'Prompt cannot be empty'
            });
        }

        // Check prompt length
        if (prompt.length > 2000) {
            return res.status(400).json({
                message: 'Prompt cannot exceed 2000 characters'
            });
        }

        // Check Groq API key
        const groqApiKey = process.env.GROQ_API_KEY;

        if (!groqApiKey) {
            return res.status(500).json({
                message: 'AI service is not configured'
            });
        }


        // ================================
        // AI PROMPT
        // ================================

        const systemPrompt = `
You are an expert job outreach strategist.

Your task is to generate a HIGH-CONVERTING cold email to a recruiter for a job opportunity.

IMPORTANT:
- Even if the user gives only 2–4 words, assume realistic context.
- Do NOT ask for clarification.
- Make professional assumptions.
- Avoid generic phrases.
- Keep it concise and structured.

OUTPUT FORMAT:

Return ONLY valid JSON in exactly this structure:

{
    "subject": "",
    "emailBody": "",
    "linkedInDM": "",
    "followUpEmail": ""
}

Do not include markdown.
Do not include explanations.
Return only JSON.

CONTEXT ASSUMPTIONS:

Assume:
- Candidate has 2+ years of experience
- Strong in DSA and system design
- Has worked on backend APIs or scalable systems
- Has contributed to production-level features
- Actively seeking Software Engineer roles

If the prompt is short, such as:
"SDE role"
"Backend engineer"
"Startup job"
"Product company"

make intelligent professional assumptions.

SUBJECT LINE RULES:
- 6–9 words
- Confident and professional
- No generic phrases such as:
  "Quick question"
  "Looking for opportunity"
  "Job application"
- Highlight value or experience

EMAIL BODY:
- 60–90 words
- Personalized observation
- Mention a hiring/scaling challenge
- Mention candidate experience and strengths
- Mention specific impact/contribution
- Include a clear CTA
- End with a professional sign-off

LINKEDIN DM:
- 30–50 words
- Short and conversational
- Observation + value + soft ask

FOLLOW-UP EMAIL:
- 50–80 words
- New angle
- Emphasize long-term value
- Professional urgency
- Clear CTA
`;


        // ================================
        // CALL GROQ API
        // ================================

        const aiResponse = await axios.post(
            'https://api.groq.com/openai/v1/chat/completions',
            {
                model: 'openai/gpt-oss-120b',

                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: prompt.trim()
                    }
                ],

                temperature: 0.7,
                max_tokens: 1024,
            },
            {
                headers: {
                    'Authorization': `Bearer ${groqApiKey}`,
                    'Content-Type': 'application/json'
                },

                timeout: 30000
            }
        );


        // ================================
        // CHECK GROQ RESPONSE
        // ================================

        if (
            !aiResponse.data ||
            !aiResponse.data.choices ||
            !aiResponse.data.choices[0] ||
            !aiResponse.data.choices[0].message
        ) {
            throw new Error('Invalid response from Groq API');
        }


        // Get AI generated content
        const generatedText =
            aiResponse.data.choices[0].message.content;


        // Convert JSON string into JavaScript object
        let parsedResponse;

        try {
            parsedResponse = JSON.parse(generatedText);
        } catch (parseError) {

            console.error(
                'JSON parse error:',
                parseError.message
            );

            console.error(
                'Generated text:',
                generatedText
            );

            return res.status(500).json({
                message: 'Failed to parse AI response',
                error: 'The AI generated invalid JSON. Please try again.'
            });
        }


        // ================================
        // GET GENERATED DATA
        // ================================

        const emailData = {
            subject: parsedResponse.subject || '',
            emailBody: parsedResponse.emailBody || '',
            linkedInDM: parsedResponse.linkedInDM || '',
            followUpEmail: parsedResponse.followUpEmail || ''
        };


        // ================================
        // VALIDATE AI RESPONSE
        // ================================

        if (!emailData.subject || !emailData.emailBody) {
            return res.status(500).json({
                message: 'AI generated incomplete email data. Please try again.'
            });
        }


        // ================================
        // SAVE EMAIL TO DATABASE
        // ================================

        const historyEntry = await EmailHistory.create({

            // IMPORTANT:
            // Your EmailHistory model uses "user"
            user: req.user._id,

            prompt: prompt.trim(),

            subject: emailData.subject,

            emailBody: emailData.emailBody,

            linkedInDM: emailData.linkedInDM,

            followUpEmail: emailData.followUpEmail
        });


        // ================================
        // SEND RESPONSE
        // ================================

        return res.status(200).json({
            message: 'Email generated successfully',

            data: {
                id: historyEntry._id,
                subject: emailData.subject,
                emailBody: emailData.emailBody,
                linkedInDM: emailData.linkedInDM,
                followUpEmail: emailData.followUpEmail
            }
        });


    } catch (error) {

        console.error(
            'AI Generation Error:',
            error.response?.data || error.message
        );


        // Groq rate limit
        if (error.response?.status === 429) {
            return res.status(429).json({
                message: 'Too many requests. Please wait a moment before trying again.',
                error: 'Rate limit exceeded'
            });
        }


        // Groq API error
        if (error.response?.data) {
            return res.status(500).json({
                message: 'Failed to generate email',
                error: error.response.data
            });
        }


        return res.status(500).json({
            message: 'Failed to generate email',
            error: error.message
        });
    }
};



// ================================
// GET EMAIL HISTORY
// ================================
exports.getHistory = async (req, res) => {
    try {

        const history = await EmailHistory
            .find({ user: req.user._id })
            .sort({ createdAt: -1 });


        return res.status(200).json({
            message: 'Email history fetched successfully',
            data: history
        });


    } catch (error) {

        console.error(
            'Get history error:',
            error.message
        );

        return res.status(500).json({
            message: 'Failed to fetch history',
            error: error.message
        });
    }
};