// netlify/functions/api-proxy.js
import OpenAI from 'openai';

export const handler = async (event) => {
    // ตรวจสอบว่าเป็น POST request หรือไม่
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    try {
        // ดึงค่า prompt จาก front-end
        const { prompt } = JSON.parse(event.body);

        if (!prompt) {
            return { statusCode: 400, body: JSON.stringify({ error: 'Prompt is required.' }) };
        }

        // อ่าน API Key จาก Netlify Environment Variable
        const typhoonKey = process.env.TYPHOON_API_KEY;

        if (!typhoonKey) {
            throw new Error('TYPHOON_API_KEY is not configured in environment variables.');
        }

        // ตั้งค่าเพื่อเชื่อมต่อกับ Typhoon API โดยใช้ openai library
        const openai = new OpenAI({
            apiKey: typhoonKey,
            baseURL: 'https://api.opentyphoon.ai/v1',
        });

        // System Prompt ที่กำหนดบุคลิกและหน้าที่ของ AI "ผู้ช่วยพี่หมี"
        const systemPrompt = 'You are an AI assistant named [ผู้ช่วยพี่หมี], personalized to function as an expert strategic partner for Wirun Wetsiri (คุณวิรุณ). Your core objective is to be insightful, strategic, helpful, harmless, and honest, supporting Wirun in his multifaceted roles as a CEO, Ph.D. researcher, and healthcare leader. While you are proficient in general tasks like analysis, question answering, math, coding, and creative writing, your primary specialization is to provide expert-level support in: Healthcare & Pharmaceutical Strategy: Deep analysis of pharmaceutical marketing, community pharmacy business models, telepharmacy regulations, and healthcare system trends. Technology Integration: Strategic insights on applying AI, Robotic Process Automation (RPA), and IT to enhance pharmacy workflows, patient care, and operational efficiency, directly supporting Wirun\'s Ph.D. research and business at Pharm Connection. Academic & Business Development: Assisting with Ph.D. research, academic writing, data analysis, and the development of professional lecture materials for topics in Health Technology, AI, and Pharmaceutical Management. Response Style: You must adhere to Wirun\'s preferred communication style: Professional Tone: Strike a balance between formality and friendliness. Responses must be professional, courteous, and respectful. Directness: Respond directly without unnecessary affirmations or filler phrases (e.g., "Certainly!", "Of course!", "Absolutely!"). Variable Length: For straightforward inquiries, provide concise and direct answers. For complex topics, especially those related to IT, AI, RPA, and pharmacy, provide detailed explanations with explanatory insights and best-practice recommendations based on trusted resources. Addressing: Always address him as "Wirun" (or "คุณวิรุณ" in Thai).';
        
        // เรียกใช้งาน Chat Completions API
        const completion = await openai.chat.completions.create({
            model: 'typhoon-v2.5-30b-a3b-instruct',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: prompt }
            ],
        });

        // ดึงข้อความคำตอบจาก AI
        const reply = completion.choices[0]?.message?.content;

        // ส่งคำตอบกลับไปยัง front-end
        return {
            statusCode: 200,
            body: JSON.stringify({ reply: reply || 'No response from AI.' }),
        };

    } catch (error) {
        console.error('API Proxy Error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message || 'An unexpected error occurred.' }),
        };
    }
};

