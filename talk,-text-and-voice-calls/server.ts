import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { decryptText, encryptText, getContactSessionKey } from './src/cryptoUtils';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini safely
let ai: GoogleGenAI | null = null;
const API_KEY = process.env.GEMINI_API_KEY;

if (API_KEY && API_KEY !== 'MY_GEMINI_API_KEY') {
  try {
    ai = new GoogleGenAI({
      apiKey: API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    console.log('Gemini initialized successfully.');
  } catch (error) {
    console.error('Error initializing Gemini:', error);
  }
} else {
  console.warn('GEMINI_API_KEY not found or holds placeholder value. Running in local simulation mode.');
}

// Simulated backup responses if Gemini is not configured
const SIMULATED_RESPONSES: Record<string, string[]> = {
  samantha: [
    "Hey! That's super interesting! Let's talk about it more.",
    "Oh, I was just reading an article about tech aesthetics. What're your thoughts?",
    "Haha, totally! Let's catch up on a quick voice call if you're free!",
    "That makes total sense. Have you worked on anything cool lately?",
  ],
  david: [
    "Thank you for reaching out. Let us examine that suggestion point by point.",
    "An excellent point. From an analytical perspective, we must consider high efficiency.",
    "Indeed. Let me know if you would like to initiate a formal briefing via call.",
    "A pleasure discussing this. I am at your service.",
  ],
  luna: [
    "Oh wow! A butterfly just flew past my window, and it made me think of your message! 🦋",
    "Let's make something creative today! What sparks your imagination?",
    "Hehehe, that sounds celestial! Ring me anytime, I'd love to sing you a tiny song!",
    "Ah, the stars must be aligned because this is exactly what I needed to hear today!",
  ],
  default: [
    "Hello! This is an automated virtual receptionist. Let me know how I can guide your call.",
    "Connecting with systems... Your signal is strong and clear.",
    "Your message has been received. Please let us know if you wish to talk live.",
    "Routing in progress...",
  ],
};

function getRandomSimulated(contactId: string): string {
  const list = SIMULATED_RESPONSES[contactId] || SIMULATED_RESPONSES.default;
  return list[Math.floor(Math.random() * list.length)];
}

// Endpoint: Generate a response for TEXT or CALL
app.post('/api/communicate', async (req, res) => {
  const { contactId, name, messageHistory, isVoiceCall, userMessage } = req.body;

  try {
    const sessionKey = getContactSessionKey(contactId);

    // Decrypt incoming message content just-in-time on the recipient's "device" (modeled here)
    const decUserMessage = userMessage ? decryptText(userMessage, sessionKey) : '';
    const decMessageHistory = (messageHistory || []).map((msg: any) => ({
      sender: msg.sender,
      text: decryptText(msg.text, sessionKey)
    }));

    if (!ai) {
      // Fallback in simulation mode
      const plainText = getRandomSimulated(contactId);
      const encText = encryptText(plainText, sessionKey);
      return res.json({ encryptedText: encText, isSimulated: true });
    }

    // Build system instructions based on who we are speaking with
    let systemInstruction = "You are a professional assistant.";
    if (contactId === 'samantha') {
      systemInstruction = `You are Samantha, a high-tech enthusiast, warm, energetic, and highly articulate. You love talking about web design, future tech, gadgets, and general culture. Use casual friendly English. Keep your responses concise (1-3 sentences max) to match a phone call conversation or instant messaging cadence.`;
    } else if (contactId === 'david') {
      systemInstruction = `You are David, a sophisticated, highly educated AI advisor. Your tone is polite, refined, poised, and slightly formal. You offer precise, analytical, and thoughtful recommendations. Speak like a professional butler or high-level counsel. Keep your responses concise (1-3 sentences max) for instant messaging or voice formatting.`;
    } else if (contactId === 'luna') {
      systemInstruction = `You are Luna, an artistic, dreamy, and highly whimsical friend. You love painting, stargazing, cozy lo-fi music, and magical realism. Your replies are cheerful, containing a touch of wonder or lighthearted poetry. Use gentle, bright language and include 1 or 2 matching floral or stellar emojis. Keep replies short (1-3 sentences).`;
    } else if (contactId === 'concierge' || contactId === 'default') {
      systemInstruction = `You are the Automated Concierge Service for this high-fidelity talk/text app. You are helpful, polite, and speak with standard IVR dial-service tone ("For assistance, press..."). Welcome the user to our dial-service. Keep replies short and highly structured.`;
    }

    // Format chat contents using decrypted history
    // Let's take the last 8 messages for history to keep tokens responsive
    const queryHistory = (decMessageHistory || []).slice(-8);
    const contents = queryHistory.map((msg: any) => {
      return {
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }],
      };
    });

    // If query history is empty, initialize with userMessage or just default prompt
    if (contents.length === 0) {
      contents.push({
        role: 'user',
        parts: [{ text: decUserMessage || "Hello!" }],
      });
    } else if (decUserMessage) {
      contents.push({
        role: 'user',
        parts: [{ text: decUserMessage }],
      });
    }

    // Call Gemini 3.5 Flash (preferred for fast responses)
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contents as any,
      config: {
        systemInstruction: systemInstruction + (isVoiceCall ? " You are speaking during an active VOICE CALL. Respond in spoken conversation format, don't write markdown lists or links. Just say whatever you'd say out loud over a phone speaker!" : " Keep formatting clean and simple, suitable for a text bubble."),
        temperature: 0.8,
      },
    });

    const replyText = response.text || "I'm sorry, I didn't quite catch that. Could you repeat?";
    const encReplyText = encryptText(replyText, sessionKey);
    return res.json({ encryptedText: encReplyText, isSimulated: false });

  } catch (error: any) {
    console.error('Gemini communication endpoint error:', error);
    // Graceful fallback to simulated audio/text
    const sessionKey = getContactSessionKey(contactId);
    const plainFallback = getRandomSimulated(contactId) + " (Network Simulation)";
    const encFallback = encryptText(plainFallback, sessionKey);
    return res.json({
      encryptedText: encFallback,
      isSimulated: true,
      error: error.message,
    });
  }
});

// Vite Middleware for Development VS Static Serve for Production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express server routing active at http://localhost:${PORT}`);
  });
}

startServer();
