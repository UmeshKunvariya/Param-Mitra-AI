import sqlite3
import os

db_path = "o:/fpp/backend/param_mitra.db"

if not os.path.exists(db_path):
    print(f"Database not found at {db_path}")
    exit(1)

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

columns_to_add = [
    ("chat_messages", "mood_severity", "INTEGER DEFAULT 0"),
    ("chat_messages", "intervention_triggered", "INTEGER DEFAULT 0"),
    ("chat_messages", "response_style_used", "VARCHAR(50) DEFAULT ''"),
]

for table, col, col_type in columns_to_add:
    try:
        cursor.execute(f"ALTER TABLE {table} ADD COLUMN {col} {col_type}")
        print(f"Added column {col} to {table}")
    except sqlite3.OperationalError:
        print(f"Column {col} already exists in {table}")

conn.commit()
conn.close()
print("Database schema updated successfully.")
