"""
Flask Backend API for Animal Disease Prediction System
Handles predictions, database operations, and serves the frontend
"""

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_compress import Compress  # type: ignore[import-untyped]
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
import sys
import os
import logging
from datetime import datetime, timezone
from dotenv import load_dotenv  # type: ignore[import-untyped]

# Load environment variables from .env files
backend_dir = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(backend_dir, '.env'), override=True)
load_dotenv(os.path.join(backend_dir, '.env.local'), override=True)

# Fix Unicode output on Windows console
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # type: ignore[union-attr]
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')  # type: ignore[union-attr]

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Suppress numpy warnings
import warnings
warnings.filterwarnings('ignore', category=DeprecationWarning)
warnings.filterwarnings('ignore', category=RuntimeWarning)

try:
    import numpy
    numpy.seterr(invalid='ignore', over='ignore', under='ignore')
except:
    pass

try:
    from google.oauth2 import id_token
    from google.auth.transport import requests as google_requests
except:
    id_token = None
    google_requests = None

# Admin Configuration
_admin_env = os.getenv('ADMIN_EMAIL')
if not _admin_env:
    raise RuntimeError('ADMIN_EMAIL env var is required. Set it in backend/.env.local')
ADMIN_EMAILS = [e.strip().lower() for e in _admin_env.split(',')]

# Add ml_model to path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))


def _read_env_value_from_file(file_path: str, key: str) -> str:
    """Read a single KEY=value entry from an env file without relying on process env."""
    try:
        if not os.path.exists(file_path):
            return ''

        with open(file_path, 'r', encoding='utf-8') as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith('#') or '=' not in line:
                    continue

                current_key, value = line.split('=', 1)
                if current_key.strip() != key:
                    continue

                cleaned = value.strip().strip('"').strip("'").strip()
                return cleaned
    except Exception:
        return ''
    return ''


def get_gemini_api_key() -> str:
    """Resolve Gemini key from env, then backend/frontend env files as fallback."""
    env_key = (os.getenv('GEMINI_API_KEY') or '').strip()
    if env_key:
        return env_key

    # Support a mirrored key name if process env contains Vite-style variable.
    vite_env_key = (os.getenv('VITE_GEMINI_API_KEY') or '').strip()
    if vite_env_key:
        return vite_env_key

    backend_local_key = _read_env_value_from_file(os.path.join(backend_dir, '.env.local'), 'GEMINI_API_KEY')
    if backend_local_key:
        os.environ['GEMINI_API_KEY'] = backend_local_key
        return backend_local_key

    frontend_local_key = _read_env_value_from_file(
        os.path.join(os.path.dirname(backend_dir), 'frontend-react', '.env.local'),
        'VITE_GEMINI_API_KEY'
    )
    if frontend_local_key:
        os.environ['GEMINI_API_KEY'] = frontend_local_key
        return frontend_local_key

    return ''


logger.info('Gemini API key status: %s', 'configured' if get_gemini_api_key() else 'missing')

# Lazy imports
DiseasePredictor = None
Database = None
PredictionRecord = None

app = Flask(__name__,
            static_folder='../frontend-react/dist',
            static_url_path='',
            template_folder='../frontend-react/dist')
allowed_origins = os.getenv(
    'CORS_ORIGINS',
    'http://localhost:5173,http://localhost:5000'
).split(',')
CORS(app, origins=[o.strip() for o in allowed_origins])
Compress(app)  # Enable gzip compression for all responses

limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["200 per hour"],
    storage_uri="memory://"
)

# Initialize database and model
db = None
predictor = None

def init_db():
    """Initialize database"""
    global db, Database, PredictionRecord
    if db is None:
        from database import Database as DB, PredictionRecord as PR
        Database = DB
        PredictionRecord = PR
        db_path = os.path.join(os.path.dirname(__file__), 'vetdiagno.db')
        db = Database(db_path)
        db.create_tables()
    return db

def load_model():
    """Load the ML model"""
    global predictor, DiseasePredictor
    # Import only when needed
    if DiseasePredictor is None:
        from ml_model.predict import DiseasePredictor as DP
        DiseasePredictor = DP
    
    model_path = os.path.join(os.path.dirname(__file__), '..', 'ml_model', 'model.pkl')
    try:
        predictor = DiseasePredictor(model_path)
        logger.info('Model loaded successfully!')
        return True
    except FileNotFoundError:
        logger.warning('Model file not found. Train the model first: python ml_model/train_model.py')
        return False
    except Exception as e:
        logger.error(f'Error loading model: {e}')
        return False

@app.route('/')
def index():
    """Serve the main page"""
    return send_from_directory('../frontend-react/dist', 'index.html')

@app.route('/<path:path>')
def serve_react(path):
    dist = os.path.join(os.path.dirname(__file__), '..', 'frontend-react', 'dist')
    if os.path.exists(os.path.join(dist, path)):
        return send_from_directory(dist, path)
    return send_from_directory(dist, 'index.html')

@app.route('/api/predict', methods=['POST'])
@limiter.limit("30 per minute")
def predict():
    """Handle disease prediction request"""
    try:
        if predictor is None:
            return jsonify({
                'error': 'Model not loaded. Please train the model first.',
                'success': False
            }), 500
        
        # Get input data from request
        data = request.json
        if not data:
            return jsonify({'error': 'No input data provided', 'success': False}), 400
        
        # Validate required fields
        required_fields = ['Animal_Type', 'Age', 'Gender', 'Weight', 'Body_Temperature']
        
        for field in required_fields:
            if field not in data or data[field] is None or str(data[field]).strip() == '':
                return jsonify({
                    'error': f'Missing required field: {field}',
                    'success': False
                }), 400
        
        # Validate numeric ranges
        try:
            age = float(data['Age'])
            weight = float(data['Weight'])
            temp = float(data['Body_Temperature'])
            # Heart rate is optional now
            hr = None
            if data.get('Heart_Rate') and str(data.get('Heart_Rate')).strip() != '':
                hr = int(data['Heart_Rate'])

            if age < 0 or age > 50:
                return jsonify({'error': 'Age must be between 0 and 50', 'success': False}), 400
            if weight < 0 or weight > 2000:
                return jsonify({'error': 'Weight must be between 0 and 2000 kg', 'success': False}), 400
            if temp < 30 or temp > 45:
                return jsonify({'error': 'Temperature must be between 30 and 45°C', 'success': False}), 400
            if hr is not None and (hr < 30 or hr > 250):
                return jsonify({'error': 'Heart rate must be between 30 and 250 bpm (if provided)', 'success': False}), 400
        except (ValueError, TypeError) as e:
            return jsonify({'error': f'Invalid numeric values provided: {str(e)}', 'success': False}), 400
        
        # Make prediction
        result = predictor.predict(data)
        
        # Save to database
        database = init_db()
        
        if database is None or PredictionRecord is None:
            return jsonify({
                'error': 'Database initialization failed',
                'success': False
            }), 500
        
        # Filter out empty symptoms before joining
        symptoms_list = [
            data.get('Symptom_1', ''),
            data.get('Symptom_2', ''),
            data.get('Symptom_3', ''),
            data.get('Symptom_4', '')
        ]
        # Remove empty/None values and strip whitespace
        symptoms_clean = [s.strip() for s in symptoms_list if s and s.strip()]
        
        record = PredictionRecord(
            animal_type=data.get('Animal_Type'),
            breed=data.get('Breed') or 'Unknown',
            age=int(data.get('Age', 0)),
            gender=data.get('Gender'),
            weight=float(data.get('Weight', 0)),
            predicted_disease=result['predicted_disease'],
            confidence=float(result['confidence']),
            symptoms=', '.join(symptoms_clean) if symptoms_clean else 'None reported'
        )
        database.add_prediction(record)
        
        return jsonify({
            'success': True,
            'prediction': result
        })
    
    except Exception as e:
        return jsonify({
            'error': str(e),
            'success': False
        }), 500

@app.route('/api/auth/google', methods=['POST'])
def google_auth():
    """Verify Google Token and Check Admin Status"""
    try:
        # Check if Google auth libraries are available
        if id_token is None or google_requests is None:
            return jsonify({
                'success': False, 
                'error': 'Google authentication libraries not installed. Run: pip install google-auth'
            }), 500
        
        # Assign to local variables for type narrowing (fixes Pylance reportOptionalCall)
        _id_token = id_token
        _google_requests = google_requests
        
        token = request.json.get('token')
        client_id = os.getenv('GOOGLE_CLIENT_ID')
        if not client_id:
            return jsonify({'success': False, 'error': 'GOOGLE_CLIENT_ID not configured'}), 500
        
        if not token:
            return jsonify({'success': False, 'error': 'No token provided'}), 400

        # Verify token using local variables
        id_info = _id_token.verify_oauth2_token(token, _google_requests.Request(), client_id)
        
        email = id_info['email']
        name = id_info.get('name', 'User')
        picture = id_info.get('picture', '')
        
        is_admin = email.lower() in ADMIN_EMAILS
        
        return jsonify({
            'success': True,
            'user': {
                'email': email,
                'name': name,
                'picture': picture
            },
            'is_admin': is_admin
        })
        
    except ValueError as e:
        # Invalid token
        return jsonify({'success': False, 'error': f'Invalid token: {str(e)}'}), 401
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/history', methods=['GET'])
def get_history():
    """Get prediction history"""
    try:
        database = init_db()
        if database is None:
            return jsonify({'error': 'Database not initialized', 'success': False}), 500
        
        limit = request.args.get('limit', 50, type=int)
        history = database.get_recent_predictions(limit)
        
        return jsonify({
            'success': True,
            'history': [
                {
                    'id': record.id,
                    'animal_type': record.animal_type,
                    'breed': record.breed or 'Unknown',
                    'age': record.age,
                    'gender': record.gender,
                    'weight': record.weight,
                    'predicted_disease': record.predicted_disease,
                    'diagnosis': record.predicted_disease,
                    'confidence': record.confidence,
                    'symptoms': record.symptoms,
                    'timestamp': record.timestamp.isoformat() if record.timestamp else None,
                    'date': record.timestamp.strftime('%b %d, %Y') if record.timestamp else 'N/A'
                }
                for record in history
            ]
        })
    except Exception as e:
        return jsonify({
            'error': str(e),
            'success': False
        }), 500

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get prediction statistics"""
    try:
        database = init_db()
        if database is None:
            return jsonify({'error': 'Database not initialized', 'success': False}), 500
        
        stats = database.get_statistics()
        return jsonify({
            'success': True,
            'stats': stats,
            # Flattened fields for React HomePage compatibility
            'total_diagnoses': stats['total_predictions'],
            'accuracy': f"{stats['average_confidence']}%",
            'diseases_detected': stats.get('unique_diseases', 0)
        })
    except Exception as e:
        return jsonify({
            'error': str(e),
            'success': False
        }), 500

@app.route('/api/extract-symptoms', methods=['POST'])
@limiter.limit("15 per minute")
def extract_symptoms():
    """Use Gemini Flash to extract structured symptom fields from plain text."""
    import json as _json

    text = (request.json or {}).get('text', '').strip()
    if not text:
        return jsonify({'error': 'No text provided', 'success': False}), 400

    gemini_key = get_gemini_api_key()
    if not gemini_key:
        return jsonify({'error': 'Gemini API key not configured. Add GEMINI_API_KEY to backend/.env.local', 'success': False}), 503

    try:
        from google import genai  # type: ignore[import-untyped]
        client = genai.Client(api_key=gemini_key)

        prompt = f"""You are a veterinary symptom extractor. Given a plain-text description of an animal's symptoms, return structured JSON.

Description: {text}

Available symptom strings (use EXACTLY these or leave empty string):
Fever, Lethargy, Appetite Loss, Vomiting, Diarrhea, Coughing, Sneezing, Eye Discharge, Nasal Discharge, Labored Breathing, Lameness, Skin Lesions, Dehydration, Weight Loss, Swollen Joints, Reduced Milk Yield, Swollen Legs, Reduced Appetite

Available duration strings: 1 day, 2 days, 3 days, 4 days, 5 days, 1 week, 2 weeks

Return ONLY valid JSON (no markdown fences, no explanation):
{{
  "symptom1": "<primary symptom or empty string>",
  "symptom2": "<symptom or empty string>",
  "symptom3": "<symptom or empty string>",
  "symptom4": "<symptom or empty string>",
  "duration": "<duration or empty string>",
  "appetiteLoss": false,
  "vomiting": false,
  "diarrhea": false,
  "coughing": false,
  "laboredBreathing": false,
  "lameness": false,
  "skinLesions": false,
  "nasalDischarge": false,
  "eyeDischarge": false
}}"""

        response = client.models.generate_content(model='gemini-2.5-flash', contents=prompt)
        raw = (response.text or '').strip()
        if raw.startswith('```'):
            raw = raw.split('```')[1]
            if raw.startswith('json'):
                raw = raw[4:]
            raw = raw.strip()

        extracted = _json.loads(raw)
        return jsonify({'success': True, 'extracted': extracted})

    except Exception as e:
        logger.error(f'Gemini extract-symptoms error: {e}')
        return jsonify({'error': str(e), 'success': False}), 500


@app.route('/api/explain', methods=['POST'])
@limiter.limit("20 per minute")
def explain_diagnosis():
    """Use Gemini Flash to generate a plain-language explanation of a diagnosis."""
    import json as _json

    data = request.json or {}
    disease     = data.get('disease', 'Unknown')
    confidence  = float(data.get('confidence', 0))
    animal_type = data.get('animal_type', 'Animal')
    symptoms    = data.get('symptoms', 'Not specified')

    gemini_key = get_gemini_api_key()
    if not gemini_key:
        return jsonify({'error': 'Gemini API key not configured. Add GEMINI_API_KEY to backend/.env.local', 'success': False}), 503

    try:
        from google import genai  # type: ignore[import-untyped]
        client = genai.Client(api_key=gemini_key)

        prompt = f"""You are a veterinary AI assistant explaining a machine-learning diagnosis to a pet owner.

Animal: {animal_type}
Predicted Disease: {disease}
Model Confidence: {confidence:.1f}%
Reported Symptoms: {symptoms}

Return ONLY valid JSON (no markdown fences, no extra text):
{{
  "why": "<2-3 sentences: why this disease matches the observed symptoms>",
  "nextSteps": "<1-2 sentences: immediate recommended action>",
  "watchFor": "<1 sentence: warning signs to monitor closely>"
}}"""

        response = client.models.generate_content(model='gemini-2.5-flash', contents=prompt)
        raw = (response.text or '').strip()
        if raw.startswith('```'):
            raw = raw.split('```')[1]
            if raw.startswith('json'):
                raw = raw[4:]
            raw = raw.strip()

        explanation = _json.loads(raw)
        return jsonify({'success': True, 'explanation': explanation})

    except Exception as e:
        logger.error(f'Gemini explain error: {e}')
        return jsonify({'error': str(e), 'success': False}), 500


@app.route('/api/chat', methods=['POST'])
@limiter.limit("20 per minute")
def vet_chat():
    """Use Gemini Flash for veterinary follow-up Q&A after a diagnosis."""
    data    = request.json or {}
    message = data.get('message', '').strip()
    context = data.get('context', {})
    history = data.get('history', [])  # [{role, text}, ...]

    if not message:
        return jsonify({'error': 'No message provided', 'success': False}), 400

    gemini_key = get_gemini_api_key()
    if not gemini_key:
        return jsonify({'error': 'Gemini API key not configured. Add GEMINI_API_KEY to backend/.env.local', 'success': False}), 503

    try:
        from google import genai  # type: ignore[import-untyped]
        client = genai.Client(api_key=gemini_key)

        disease     = context.get('disease', 'Unknown')
        animal_type = context.get('animal_type', 'Animal')
        confidence  = float(context.get('confidence', 0))
        symptoms    = context.get('symptoms', 'Not specified')

        history_text = ''
        for turn in history[-6:]:  # keep last 6 turns for context
            role = 'Vet AI' if turn.get('role') == 'assistant' else 'Owner'
            history_text += f"{role}: {turn.get('text', '')}\n"

        prompt = f"""You are a compassionate veterinary AI assistant helping a pet owner understand a recent diagnosis.

Diagnosis context:
- Animal: {animal_type}
- Predicted Disease: {disease} (confidence: {confidence:.1f}%)
- Symptoms: {symptoms}

Previous conversation:
{history_text if history_text else "(this is the first message)"}

Owner's question: {message}

Respond in 2-4 sentences. Be helpful, empathetic, and concise. Always remind the owner to consult a licensed veterinarian for treatment decisions. Do NOT use bullet points or markdown."""

        response = client.models.generate_content(model='gemini-2.5-flash', contents=prompt)
        reply = (response.text or '').strip()
        
        # If the LLM still returns markdown fences, strip them (though the prompt asks not to)
        if reply.startswith('```'):
            reply = reply.split('```')[1]
            if reply.startswith('markdown'):
                reply = reply[8:]
            reply = reply.strip()
            
        return jsonify({'success': True, 'reply': reply})

    except Exception as e:
        logger.error(f'Gemini chat error: {e}')
        return jsonify({'error': str(e), 'success': False}), 500


@app.route('/api/admin/overview', methods=['GET'])
def admin_overview():
    """Admin-only comprehensive analytics endpoint."""
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith('Bearer '):
        return jsonify({'error': 'Unauthorized — missing token', 'success': False}), 401

    token = auth_header.split(' ')[1]

    if id_token is None or google_requests is None:
        return jsonify({'error': 'Server missing google-auth', 'success': False}), 500
        
    _id_token = id_token
    _google_requests = google_requests
    client_id = os.getenv('GOOGLE_CLIENT_ID')
    if not client_id:
        return jsonify({'error': 'GOOGLE_CLIENT_ID not configured', 'success': False}), 500
    
    try:
        id_info = _id_token.verify_oauth2_token(token, _google_requests.Request(), client_id)
        email = id_info.get('email', '').strip().lower()
    except Exception as e:
        logger.error(f'Token validation error: {e}')
        return jsonify({'error': 'Unauthorized — invalid token', 'success': False}), 401

    if not email or email not in ADMIN_EMAILS:
        return jsonify({'error': 'Unauthorized — admin access only', 'success': False}), 403

    if db is None:
        return jsonify({'error': 'Database not initialized', 'success': False}), 503

    try:
        overview = db.get_admin_overview()
        return jsonify({'success': True, **overview})
    except Exception as e:
        logger.error(f'Admin overview error: {e}')
        return jsonify({'error': str(e), 'success': False}), 500


@app.route('/api/health', methods=['GET'])
@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy' if (predictor is not None and db is not None) else 'degraded',
        'model_loaded': predictor is not None,
        'database_connected': db is not None,
        'timestamp': datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z'),
        'version': '1.0.0'
    })

if __name__ == '__main__':
    print('=' * 60)
    print('🐾 VetDiagno - Animal Disease Prediction System')
    print('=' * 60)
    
    # Initialize database
    try:
        init_db()
        logger.info('Database initialized')
    except Exception as e:
        logger.error(f'Database initialization failed: {e}')
    
    # Load ML model
    try:
        model_loaded = load_model()
    except Exception as e:
        logger.error(f'Model loading failed: {e}')
        model_loaded = False
    
    if not model_loaded:
        logger.warning('Model not loaded! Train the model first: python ml_model/train_model.py')
    
    print()
    print('🚀 Starting Flask server...')
    print('📡 API: http://localhost:5000/api')
    print('🌐 Frontend: http://localhost:5000')
    print('=' * 60)
    
    # Debug mode and network exposure are opt-in. The Werkzeug debugger runs
    # arbitrary Python, so it must never be reachable from other machines.
    debug = os.getenv('FLASK_DEBUG', 'False').strip().lower() in ('1', 'true', 'yes')
    host = os.getenv('FLASK_HOST', '127.0.0.1')
    app.run(debug=debug, host=host, port=5000)
