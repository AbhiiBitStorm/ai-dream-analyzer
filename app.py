import os
import json
import requests  # Nayi library import ki
from flask import Flask, request, jsonify
import google.generativeai as genai
from dotenv import load_dotenv
from flask_cors import CORS

load_dotenv()
app = Flask(__name__)
CORS(app)

# Text Generation Model
try:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY not found in .env file.")
    
    genai.configure(api_key=api_key)
    text_model = genai.GenerativeModel('gemini-1.5-flash')
    print("✅ Gemini text model loaded successfully.")
except Exception as e:
    print(f"❌ Error initializing Gemini: {e}")
    text_model = None

@app.route('/')
def index():
    return "<h1>Dream Analyzer Backend is running!</h1>"

@app.route('/generate-analysis', methods=['POST'])
def generate_analysis_route():
    # ... (Ye function bilkul same rahega, koi change nahi)
    print("🚀 Request received at '/generate-analysis'")
    if not text_model:
        return jsonify({"error": "AI text model is not available."}), 500
    try:
        data = request.get_json()
        dream_description = data.get('dream')
        style = data.get('style', 'Cinematic')
        if not dream_description or not dream_description.strip():
            return jsonify({"error": "Dream description cannot be empty."}), 400
        
        prompt = f"""
        Analyze the following dream description. Based on the dream, generate a JSON object with the following four keys: "title", "summary", "analysis", and "image_prompt".
        Instructions:
        1.  "title": Create a single, creative title in a "{style}" style. Add a relevant emoji.
        2.  "summary": Provide a very short, one-sentence summary of the dream.
        3.  "analysis": Provide a brief, one or two-sentence psychological analysis. Start with "This dream might suggest...".
        4.  "image_prompt": Create a detailed, descriptive prompt for an AI image generator (like Midjourney or DALL-E) to visually represent the dream. Make it rich with keywords like "photorealistic, 4k, epic, cinematic".
        The user's dream is: "{dream_description}"
        Return nothing but a single, valid JSON object.
        """
        print(f"...Generating analysis for style: {style}")
        response = text_model.generate_content(prompt)
        cleaned_response_text = response.text.strip().replace("```json", "").replace("```", "")
        analysis_data = json.loads(cleaned_response_text)
        print(f"✅ Analysis generated successfully.")
        return jsonify(analysis_data)
    except Exception as e:
        print(f"❌ SERVER ERROR in /generate-analysis: {e}")
        return jsonify({"error": "Failed to generate analysis."}), 500

# NAYA: Image Generation Endpoint
@app.route('/generate-image', methods=['POST'])
def generate_image_route():
    print("🎨 Request received at '/generate-image'")
    try:
        data = request.get_json()
        prompt = data.get('prompt')
        if not prompt:
            return jsonify({'error': 'Image prompt is missing'}), 400

        # Google Imagen API ko call karna
        api_url = f"https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key={api_key}"
        payload = {
            "instances": [{"prompt": prompt}],
            "parameters": {"sampleCount": 1}
        }
        
        print("...Calling Imagen API to generate image...")
        response = requests.post(api_url, json=payload)
        response.raise_for_status()  # Agar API se error aaye to exception throw karega

        result = response.json()

        # Image data ko base64 format me nikalna
        image_base64 = result['predictions'][0]['bytesBase64Encoded']
        print("✅ Image generated successfully.")
        
        return jsonify({'image_base64': image_base64})

    except requests.exceptions.HTTPError as http_err:
        print(f"❌ HTTP error occurred: {http_err} - {response.text}")
        return jsonify({'error': f'Image generation failed: {response.json().get("error", {}).get("message", "Unknown API error")}'}), 500
    except Exception as e:
        print(f"❌ SERVER ERROR in /generate-image: {e}")
        return jsonify({'error': 'An internal server error occurred while generating the image.'}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)

