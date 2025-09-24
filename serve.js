import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import multer from 'multer';
import ffmpegPath from 'ffmpeg-static';
import ffmpeg from 'fluent-ffmpeg';

dotenv.config();
const app = express();
const port = process.env.PORT || 3000;

const __dirname = path.resolve();

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

app.get('/data/projects.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'src', 'data', 'projects.json'));
});

// Initialize OpenAI client if API key is present
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

const uploadDir = path.join(__dirname, 'tmp_uploads');
try { fs.mkdirSync(uploadDir, { recursive: true }); } catch (e) {}
const upload = multer({ dest: uploadDir });
ffmpeg.setFfmpegPath(ffmpegPath || 'ffmpeg');

function loadProjectSummary() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'src', 'data', 'projects.json'), 'utf8');
    const data = JSON.parse(raw);
    const names = data.projects.map(p => p.name).join(', ');
    return { data, names };
  } catch (e) {
    return { data: null, names: '' };
  }
}

app.post('/api/chat', async (req, res) => {
  const { message, history } = req.body || {};

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required' });
  }

  const { data: projectsData, names } = loadProjectSummary();

  // Build a system prompt similar to the CLI assistant
  const systemPrompt = `You are a helpful AI assistant for David's legal tech project management. You have access to information about projects: ${names}. Be concise and helpful.`;

  // If OpenAI is configured, call the API
  if (openai) {
    try {
      const messages = [
        { role: 'system', content: systemPrompt }
      ];

      if (Array.isArray(history)) {
        for (const h of history) {
          messages.push(h);
        }
      }

      messages.push({ role: 'user', content: message });

      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages,
        max_tokens: 500,
        temperature: 0.7
      });

      const aiText = response.choices && response.choices[0] && response.choices[0].message && response.choices[0].message.content;
      return res.json({ reply: aiText || 'Sorry, no reply from model.' });
    } catch (error) {
      console.error('OpenAI error:', error);
      return res.status(500).json({ error: 'OpenAI error', detail: error.message });
    }
  }

  // Fallback responder when no API key is set
  try {
    let reply = '';
    if (projectsData) {
      const found = projectsData.projects.find(p => message.toLowerCase().includes(p.name.toLowerCase()));
      if (found) {
        reply = `Project: ${found.name}\nStatus: ${found.status}\nPriority: ${found.priority}\nDescription: ${found.description}`;
      }
    }
    if (!reply) reply = `Echo: ${message}. (Set OPENAI_API_KEY in environment to enable full chat.)`;
    return res.json({ reply });
  } catch (err) {
    return res.json({ reply: `Echo: ${message}` });
  }
});

// Transcription endpoint
app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No audio file uploaded' });

  if (!openai) {
    // Clean up uploaded file
    try { fs.unlinkSync(req.file.path); } catch (e) {}
    return res.status(400).json({ error: 'OPENAI_API_KEY not set on server' });
  }

  const originalPath = req.file.path;
  const convertedPath = path.join(uploadDir, `${req.file.filename}-converted.wav`);

  try {
    // Transcode to 16k mono WAV for Whisper
    await new Promise((resolve, reject) => {
      ffmpeg(originalPath)
        .outputOptions(['-ar 16000', '-ac 1', '-f wav'])
        .on('end', resolve)
        .on('error', reject)
        .save(convertedPath);
    });

    const stream = fs.createReadStream(convertedPath);
    const transcription = await openai.audio.transcriptions.create({ file: stream, model: 'whisper-1' });

    // Clean up files
    try { fs.unlinkSync(originalPath); } catch (e) {}
    try { fs.unlinkSync(convertedPath); } catch (e) {}

    return res.json({ transcription: transcription.text });
  } catch (error) {
    try { fs.unlinkSync(originalPath); } catch (e) {}
    try { fs.unlinkSync(convertedPath); } catch (e) {}
    console.error('Transcription error:', error);
    return res.status(500).json({ error: 'Transcription failed', detail: error.message });
  }
});

app.listen(port, () => {
  console.log(`Static server and chat API running at http://localhost:${port}`);
});
