"""
Database models and operations for Animal Disease Prediction System
Uses SQLite for storing prediction history with thread-safe connections.
"""

import sqlite3
import threading
from datetime import datetime
from dataclasses import dataclass
from typing import List, Dict, Optional
import logging

logger = logging.getLogger(__name__)


@dataclass
class PredictionRecord:
    """Data class for prediction records"""
    animal_type: str
    breed: str
    age: int
    gender: str
    weight: float
    predicted_disease: str
    confidence: float
    symptoms: str
    timestamp: Optional[datetime] = None
    id: Optional[int] = None

    def __post_init__(self):
        if self.timestamp is None:
            self.timestamp = datetime.now()

    def to_dict(self) -> Dict:
        """Convert record to dictionary for JSON serialization"""
        return {
            'id': self.id,
            'animal_type': self.animal_type,
            'breed': self.breed,
            'age': self.age,
            'gender': self.gender,
            'weight': self.weight,
            'predicted_disease': self.predicted_disease,
            'confidence': self.confidence,
            'symptoms': self.symptoms,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None
        }


class Database:
    """Thread-safe SQLite database wrapper for VetDiagno."""

    def __init__(self, db_path: str = 'vetdiagno.db'):
        """Initialize database with the given path."""
        self.db_path = db_path
        self._lock = threading.Lock()
        self._local = threading.local()

    def _get_connection(self) -> sqlite3.Connection:
        """Get a thread-local database connection."""
        if not hasattr(self._local, 'conn') or self._local.conn is None:
            self._local.conn = sqlite3.connect(self.db_path)
            self._local.conn.row_factory = sqlite3.Row
            self._local.conn.execute('PRAGMA journal_mode=WAL')
            self._local.conn.execute('PRAGMA foreign_keys=ON')
        return self._local.conn

    def create_tables(self):
        """Create necessary database tables."""
        conn = self._get_connection()
        with self._lock:
            conn.execute('''
                CREATE TABLE IF NOT EXISTS predictions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    animal_type TEXT NOT NULL,
                    breed TEXT DEFAULT 'Unknown',
                    age INTEGER,
                    gender TEXT,
                    weight REAL,
                    predicted_disease TEXT NOT NULL,
                    confidence REAL,
                    symptoms TEXT,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            conn.commit()
        logger.info('Database tables created')

    def add_prediction(self, record: PredictionRecord) -> Optional[int]:
        """Add a new prediction record. Returns the inserted row ID."""
        conn = self._get_connection()
        with self._lock:
            cursor = conn.execute('''
                INSERT INTO predictions (
                    animal_type, breed, age, gender, weight,
                    predicted_disease, confidence, symptoms, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                record.animal_type,
                record.breed or 'Unknown',
                record.age,
                record.gender,
                record.weight,
                record.predicted_disease,
                round(record.confidence, 2),
                record.symptoms,
                record.timestamp.isoformat() if record.timestamp else datetime.now().isoformat()
            ))
            conn.commit()
            return cursor.lastrowid

    def get_recent_predictions(self, limit: int = 50) -> List[PredictionRecord]:
        """Get recent predictions, newest first."""
        limit = max(1, min(limit, 500))  # Clamp between 1 and 500
        conn = self._get_connection()
        cursor = conn.execute('''
            SELECT * FROM predictions
            ORDER BY timestamp DESC
            LIMIT ?
        ''', (limit,))

        records = []
        for row in cursor.fetchall():
            try:
                ts = datetime.fromisoformat(row['timestamp'])
            except (ValueError, TypeError):
                ts = datetime.now()

            records.append(PredictionRecord(
                id=row['id'],
                animal_type=row['animal_type'],
                breed=row['breed'] or 'Unknown',
                age=row['age'],
                gender=row['gender'],
                weight=row['weight'],
                predicted_disease=row['predicted_disease'],
                confidence=row['confidence'],
                symptoms=row['symptoms'],
                timestamp=ts
            ))
        return records

    def get_statistics(self) -> Dict:
        """Get prediction statistics."""
        conn = self._get_connection()

        total = conn.execute('SELECT COUNT(*) as count FROM predictions').fetchone()['count']

        disease_dist = [
            dict(row) for row in conn.execute('''
                SELECT predicted_disease, COUNT(*) as count
                FROM predictions
                GROUP BY predicted_disease
                ORDER BY count DESC
                LIMIT 10
            ''').fetchall()
        ]

        animal_dist = [
            dict(row) for row in conn.execute('''
                SELECT animal_type, COUNT(*) as count
                FROM predictions
                GROUP BY animal_type
                ORDER BY count DESC
            ''').fetchall()
        ]

        avg_row = conn.execute('SELECT AVG(confidence) as avg_confidence FROM predictions').fetchone()
        avg_confidence = avg_row['avg_confidence'] if avg_row['avg_confidence'] is not None else 0

        unique_diseases = conn.execute(
            'SELECT COUNT(DISTINCT predicted_disease) as cnt FROM predictions'
        ).fetchone()['cnt']

        return {
            'total_predictions': total,
            'disease_distribution': disease_dist,
            'animal_distribution': animal_dist,
            'average_confidence': round(avg_confidence, 2),
            'unique_diseases': unique_diseases
        }

    def get_admin_overview(self) -> Dict:
        """Get comprehensive statistics for the admin dashboard."""
        from datetime import timedelta
        conn = self._get_connection()

        # ── KPIs ──────────────────────────────────────────────────────────────
        total = conn.execute('SELECT COUNT(*) as cnt FROM predictions').fetchone()['cnt']
        today_str = datetime.now().strftime('%Y-%m-%d')
        today_count = conn.execute(
            "SELECT COUNT(*) as cnt FROM predictions WHERE DATE(timestamp)=?", (today_str,)
        ).fetchone()['cnt']
        avg_row = conn.execute('SELECT AVG(confidence) as avg FROM predictions').fetchone()
        avg_conf = round(avg_row['avg'] or 0, 1)
        unique_diseases = conn.execute(
            'SELECT COUNT(DISTINCT predicted_disease) as cnt FROM predictions'
        ).fetchone()['cnt']

        # ── Disease distribution (top 20) ─────────────────────────────────────
        disease_dist = [dict(row) for row in conn.execute('''
            SELECT predicted_disease AS name, COUNT(*) AS count
            FROM predictions GROUP BY predicted_disease ORDER BY count DESC LIMIT 20
        ''').fetchall()]

        # ── Animal distribution ───────────────────────────────────────────────
        animal_dist = [dict(row) for row in conn.execute('''
            SELECT animal_type AS name, COUNT(*) AS count
            FROM predictions GROUP BY animal_type ORDER BY count DESC
        ''').fetchall()]

        # ── Daily trend: last 14 days, padded with zeros for gaps ─────────────
        raw_trend = {row['date']: row['count'] for row in conn.execute('''
            SELECT DATE(timestamp) AS date, COUNT(*) AS count
            FROM predictions
            WHERE timestamp >= datetime('now', '-13 days')
            GROUP BY DATE(timestamp)
            ORDER BY date ASC
        ''').fetchall()}
        daily_trend = []
        for i in range(14):
            d = (datetime.now() - timedelta(days=13 - i)).strftime('%Y-%m-%d')
            daily_trend.append({'date': d, 'count': raw_trend.get(d, 0)})

        # ── Confidence buckets ────────────────────────────────────────────────
        buckets_def = [
            ('0–40%', 0, 40), ('40–60%', 40, 60),
            ('60–75%', 60, 75), ('75–90%', 75, 90), ('90–100%', 90, 101),
        ]
        conf_buckets = []
        for label, lo, hi in buckets_def:
            cnt = conn.execute(
                'SELECT COUNT(*) as cnt FROM predictions WHERE confidence >= ? AND confidence < ?',
                (lo, hi)
            ).fetchone()['cnt']
            conf_buckets.append({'label': label, 'count': cnt})

        # ── Recent 200 predictions (for admin table) ──────────────────────────
        recent = [dict(row) for row in conn.execute('''
            SELECT id, animal_type, breed, age, gender, weight,
                   predicted_disease, confidence, symptoms, timestamp
            FROM predictions ORDER BY timestamp DESC LIMIT 200
        ''').fetchall()]

        return {
            'total_predictions': total,
            'today_predictions': today_count,
            'average_confidence': avg_conf,
            'unique_diseases': unique_diseases,
            'disease_distribution': disease_dist,
            'animal_distribution': animal_dist,
            'daily_trend': daily_trend,
            'confidence_buckets': conf_buckets,
            'recent_predictions': recent,
        }

    def close(self):
        """Close the thread-local database connection."""
        if hasattr(self._local, 'conn') and self._local.conn:
            self._local.conn.close()
            self._local.conn = None


if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO)
    db = Database()
    db.create_tables()
    print('Database test successful!')
