"""
Script to drop and recreate the attendance table with proper foreign key constraint
"""
from app.database import Base, engine
import app.models.user
import app.models.attendance

# Drop existing tables
print("Dropping existing tables...")
Base.metadata.drop_all(bind=engine)

# Create tables with new schema
print("Creating tables with new schema...")
Base.metadata.create_all(bind=engine)

print("✅ Tables recreated successfully!")
print("Tables created with proper foreign key relationships:")
print("- users table")
print("- attendance table (with user_id as foreign key)")
