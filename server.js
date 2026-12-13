require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const OpenAI = require('openai');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
const upload = multer({ dest: 'uploads/' });

const openai = new OpenAI({ 
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai'
});

// 1. Image Scan Route
app.post('/scan', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });
    const imageBuffer = fs.readFileSync(req.file.path);
    const base64Image = imageBuffer.toString('base64');

    const response = await openai.chat.completions.create({
      model: "gemini-3.8-flash", 
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Analyze this food image. Estimate the calories, protein, carbs, and fat. Return ONLY a JSON object with keys: food_name, calories, protein, carbs, fat. Do not wrap in markdown." },
            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Image}` } }
          ]
        }
      ]
    });

    let responseText = response.choices[0].message.content.replace(/```json/g, "").replace(/```/g, "").trim();
    res.json(JSON.parse(responseText));
    fs.unlinkSync(req.file.path);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to scan image." });
  }
});

// 2. Text Search Route
app.post('/search', async (req, res) => {
  try {
    const { foodName } = req.body;
    if (!foodName) return res.status(400).json({ error: "No food name provided" });

    const response = await openai.chat.completions.create({
      model: "gemini-3.8-flash",
      messages: [{ role: "user", content: `Provide nutrition facts for "${foodName}". Estimate per standard serving. Return ONLY a JSON object with keys: food_name, calories, protein, carbs, fat. Do not wrap in markdown.` }]
    });

    let responseText = response.choices[0].message.content.replace(/```json/g, "").replace(/```/g, "").trim();
    res.json(JSON.parse(responseText));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to search food." });
  }
});

app.listen(5000, () => console.log('Backend running on port 5000'));