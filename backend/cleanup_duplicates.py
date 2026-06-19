"""
Script to clean up duplicate attendance records (keeping the most complete one per day)
Run this before restarting the server after updating the models
"""
import sys
from pathlib import Path

# Add app directory to path
sys.path.insert(0, str(Path(__file__).parent))

from app.database import SessionLocal
from sqlalchemy import text

def cleanup_duplicates():
    db = SessionLocal()
    try:
        # Find all duplicates using raw SQL
        result = db.execute(text("""
        SELECT user_id, date, 
               GROUP_CONCAT(id ORDER BY check_out DESC, working_hours IS NOT NULL DESC, check_in DESC) as ids,
               COUNT(*) as count
        FROM attendance
        GROUP BY user_id, date
        HAVING count > 1
        """))
        
        duplicates = result.fetchall()
        print(f"Found {len(duplicates)} date(s) with duplicate records")
        
        total_deleted = 0
        for user_id, date, ids, count in duplicates:
            id_list = ids.split(',')
            print(f"\nCleaning up {count} records for user {user_id} on {date}")
            print(f"  Keeping: {id_list[0]}, Deleting: {', '.join(id_list[1:])}")
            
            # Delete all but the first (most complete) record
            for record_id in id_list[1:]:
                db.execute(text(f"DELETE FROM attendance WHERE id = {record_id}"))
                total_deleted += 1
        
        db.commit()
        print(f"\n✓ Cleanup complete! Deleted {total_deleted} duplicate records.")
        
    except Exception as e:
        db.rollback()
        print(f"✗ Error during cleanup: {str(e)}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    cleanup_duplicates()
