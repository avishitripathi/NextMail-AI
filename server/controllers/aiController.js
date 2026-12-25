const axios = require('axios');
const EmailHistory = require('../models/EmailHistory');


// ================================
// GENERATE EMAIL
// ================================
exports.generateEmail = async (req, res) => {
    try {
        // Already validated and trimmed by the route
        const { prompt } = req.body;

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

NETWORKING REQUESTS:
- If the user asks for networking, advice, a referral or an introduction rather than a job application,
  write all four fields for that goal instead. Do not turn it into a job application, and do not
  apply the CONTEXT ASSUMPTIONS below.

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
                        content: prompt
                    }
                ],

                temperature: 0.7,
                max_tokens: 2048, // reasoning tokens count towards this limit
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
            console.error('JSON parse error:', parseError.message);

            return res.status(502).json({
                message: 'The AI returned an unreadable response. Please try again.'
            });
        }


        // ================================
        // GET AND VALIDATE GENERATED DATA
        // ================================

        const readField = (name) =>
            typeof parsedResponse?.[name] === 'string' ? parsedResponse[name].trim() : '';

        const emailData = {
            subject: readField('subject'),
            emailBody: readField('emailBody'),
            linkedInDM: readField('linkedInDM'),
            followUpEmail: readField('followUpEmail')
        };

        // The database requires all four parts
        if (Object.values(emailData).some((value) => !value)) {
            return res.status(502).json({
                message: 'AI generated incomplete email data. Please try again.'
            });
        }


        // ================================
        // SAVE EMAIL TO DATABASE
        // ================================

        const historyEntry = await EmailHistory.create({

            // Ownership always comes from the session, never from the request body
            user: req.user._id,

            prompt,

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

        // Log the status and message only: never headers, which hold the API key
        console.error(
            'AI Generation Error:',
            error.response?.status || '',
            error.response?.data?.error?.message || error.message
        );


        // Groq rate limit
        if (error.response?.status === 429) {
            return res.status(429).json({
                message: 'Too many requests. Please wait a moment before trying again.'
            });
        }


        return res.status(502).json({
            message: 'Failed to generate email. Please try again.'
        });
    }
};



// ================================
// GET EMAIL HISTORY
// ================================
exports.getHistory = async (req, res) => {
    // Filtering by the session user is what keeps history private
    const history = await EmailHistory
        .find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(50);

    return res.status(200).json({
        message: 'Email history fetched successfully',
        data: history
    });
};
