const { supabaseAdmin } = require('../config/supabase');

// ── Initialize Claude if API key exists ──
let anthropic = null;
if (process.env.ANTHROPIC_API_KEY) {
  const Anthropic = require('@anthropic-ai/sdk');
  anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  console.log('🤖 Claude AI initialized successfully');
} else {
  console.log('⚠️  No ANTHROPIC_API_KEY found — AI routes will use placeholder responses');
}

// ── Helper: call Claude ──
const askClaude = async (systemPrompt, userMessage) => {
  if (!anthropic) {
    // Placeholder response when no API key
    return `[AI Placeholder] I'm AssistLink's AI assistant. ${userMessage.slice(0, 80)}... (Add your ANTHROPIC_API_KEY to .env to enable real Claude AI responses)`;
  }

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  return response.content[0].text;
};

// ─────────────────────────────────────────
// POST /api/ai/chat
// General purpose Claude assistant
// ─────────────────────────────────────────
const chat = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message) return res.status(400).json({ error: 'Message is required.' });

    const systemPrompt = `You are AssistLink's AI assistant — a warm, helpful, and accessible care coordinator for people with disabilities and elderly users in India.

Your role:
- Help users find and book caregivers
- Answer questions about care services
- Guide users through the booking process
- Provide accessibility-related advice
- Assist in emergency situations with calm guidance

User profile: ${JSON.stringify(req.user)}

Keep responses concise, friendly, and accessible. Use simple language.`;

    const reply = await askClaude(systemPrompt, message);

    res.status(200).json({ reply, timestamp: new Date().toISOString() });

  } catch (err) {
    console.error('AI chat error:', err.message);
    res.status(500).json({ error: 'AI assistant unavailable. Please try again.' });
  }
};

// ─────────────────────────────────────────
// POST /api/ai/match
// AI caregiver matching with compatibility score
// ─────────────────────────────────────────
const matchCaregivers = async (req, res) => {
  try {
    const { service_type, date, location } = req.body;

    // Fetch available caregivers from DB
    const { data: caregivers, error } = await supabaseAdmin
      .from('caregivers')
      .select('*, users(name, location, language)')
      .eq('is_available', true)
      .eq('verified', true)
      .limit(10);

    if (error) return res.status(500).json({ error: error.message });
    if (!caregivers.length) return res.status(200).json({ matches: [] });

    const systemPrompt = `You are an expert care coordinator AI for AssistLink. 
Analyze the user's needs and rank caregivers by compatibility.
Return ONLY a valid JSON array with this format:
[{ "caregiver_id": "...", "score": 95, "reason": "short reason" }]
Rank by: specialty match, location proximity, rating, language match, availability.`;

    const userMessage = `
User needs:
- Service: ${service_type || 'General care'}
- Date: ${date || 'Flexible'}
- Location: ${location || req.user.location}
- Disability: ${req.user.disability_type || 'Not specified'}
- Language: ${req.user.language || 'English'}

Available caregivers:
${JSON.stringify(caregivers.map(c => ({
  id: c.id,
  specialty: c.specialty,
  rating: c.rating,
  location: c.users?.location,
  language: c.users?.language,
  sessions: c.total_sessions,
})))}

Return JSON array only.`;

    const aiResponse = await askClaude(systemPrompt, userMessage);

    // Parse AI response or use fallback ranking
    let matches = [];
    try {
      const parsed = JSON.parse(aiResponse);
      // Merge AI scores with full caregiver data
      matches = parsed.map(item => ({
        ...caregivers.find(c => c.id === item.caregiver_id),
        ai_score: item.score,
        ai_reason: item.reason,
      })).filter(Boolean);
    } catch {
      // Fallback: rank by rating if AI response can't be parsed
      matches = caregivers
        .sort((a, b) => b.rating - a.rating)
        .map((c, i) => ({ ...c, ai_score: 95 - (i * 5), ai_reason: 'Ranked by rating' }));
    }

    res.status(200).json({ matches, count: matches.length });

  } catch (err) {
    console.error('AI match error:', err.message);
    res.status(500).json({ error: 'AI matching unavailable.' });
  }
};

// ─────────────────────────────────────────
// POST /api/ai/assess
// AI care needs assessment
// ─────────────────────────────────────────
const assessNeeds = async (req, res) => {
  try {
    const { answers } = req.body;

    if (!answers) return res.status(400).json({ error: 'Assessment answers are required.' });

    const systemPrompt = `You are an expert care needs assessor for AssistLink.
Based on the user's answers, provide a structured care assessment.
Return ONLY valid JSON in this format:
{
  "primary_need": "...",
  "recommended_service": "exam_assistance | daily_care | mobility | cognitive | emergency",
  "urgency": "low | medium | high",
  "care_frequency": "one-time | weekly | daily",
  "notes": "brief personalized advice",
  "accessibility_features": ["list of recommended features"]
}`;

    const userMessage = `User profile: ${JSON.stringify(req.user)}
Assessment answers: ${JSON.stringify(answers)}
Provide care assessment as JSON only.`;

    const aiResponse = await askClaude(systemPrompt, userMessage);

    let assessment;
    try {
      assessment = JSON.parse(aiResponse);
    } catch {
      assessment = {
        primary_need: 'General assistance',
        recommended_service: 'daily_care',
        urgency: 'medium',
        care_frequency: 'weekly',
        notes: 'Please consult with a caregiver for a personalized plan.',
        accessibility_features: ['large_text', 'voice_commands'],
      };
    }

    res.status(200).json({ assessment });

  } catch (err) {
    console.error('AI assess error:', err.message);
    res.status(500).json({ error: 'AI assessment unavailable.' });
  }
};

// ─────────────────────────────────────────
// POST /api/ai/autofill
// AI auto-fills booking requirements
// ─────────────────────────────────────────
const autofillRequirements = async (req, res) => {
  try {
    const { service_type, caregiver_specialty } = req.body;

    const systemPrompt = `You are AssistLink's booking assistant.
Generate helpful, specific session requirements text for a care booking.
Keep it under 100 words. Be practical and specific to the disability type and service.`;

    const userMessage = `
User: ${req.user.name}
Disability: ${req.user.disability_type || 'Not specified'}
Service: ${service_type}
Caregiver specialty: ${caregiver_specialty}
Location: ${req.user.location}

Write session requirements text the user can review and edit.`;

    const requirements = await askClaude(systemPrompt, userMessage);

    res.status(200).json({ requirements });

  } catch (err) {
    res.status(500).json({ error: 'AI autofill unavailable.' });
  }
};

module.exports = { chat, matchCaregivers, assessNeeds, autofillRequirements };
