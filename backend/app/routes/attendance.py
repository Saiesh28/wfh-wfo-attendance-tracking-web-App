from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import logging

from app.database import get_db
from app.models.attendance import Attendance
from app.models.user import User
from sqlalchemy.exc import IntegrityError
from app.schemas.attendance import AttendanceCreate
from app.dependencies import get_current_user

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)

from app.utils.geofence import (
    get_work_mode
)

from datetime import datetime, timedelta

# Set up logging
logger = logging.getLogger(__name__)

OFFICE_START_TIME = 9  # 9:00 AM

def format_duration(seconds):
    """Format seconds to HH:MM:SS format"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}"


def get_punctuality_status(check_in_time):
    """
    Determine if check-in is on-time or late
    On-time: at or before 9:00 AM
    Late: after 9:00 AM
    """
    if not check_in_time:
        return None
    
    check_in_hour = check_in_time.hour
    check_in_minute = check_in_time.minute
    
    # Check if check-in is at or before 9:00 AM
    if check_in_hour < OFFICE_START_TIME or (check_in_hour == OFFICE_START_TIME and check_in_minute == 0):
        return "on-time"
    elif check_in_hour == OFFICE_START_TIME:
        return "late"  # After 9:00 AM but same hour
    else:
        return "late"  # After 9:00 AM


def get_week_late_count(user_id, reference_date, db):
    """
    Get count of late arrivals in the week (Monday-Friday)
    """
    # Find Monday of the current week
    current_date = datetime.strptime(reference_date, "%Y-%m-%d").date()
    monday = current_date - timedelta(days=current_date.weekday())
    friday = monday + timedelta(days=4)
    
    late_records = db.query(Attendance).filter(
        Attendance.user_id == user_id,
        Attendance.date >= str(monday),
        Attendance.date <= str(friday),
        Attendance.punctuality == "late"
    ).all()
    
    return len(late_records)


def is_outlier(user_id, reference_date, db):
    """
    Check if user is marked as outlier (3 or more late arrivals in a week)
    """
    late_count = get_week_late_count(user_id, reference_date, db)
    return late_count >= 3



@router.post("/checkin")
def checkin(
    attendance: AttendanceCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        if not current_user or "user_id" not in current_user:
            raise HTTPException(
                status_code=401,
                detail="User not authenticated"
            )

        # Ensure user exists in DB (foreign key constraint will otherwise fail)
        user = db.query(User).filter(User.id == current_user["user_id"]).first()
        if not user:
            raise HTTPException(
                status_code=401,
                detail="Authenticated user not found in database. Please login again."
            )

        today = datetime.now().date()

        existing = db.query(
            Attendance
        ).filter(
            Attendance.user_id ==
            current_user["user_id"],

            Attendance.date ==
            str(today)
        ).first()

        if existing:
            raise HTTPException(
                status_code=400,
                detail="Already checked in today"
            )

        status = get_work_mode(
            attendance.latitude,
            attendance.longitude
        )

        check_in_time = datetime.now()
        punctuality = get_punctuality_status(check_in_time)

        new_record = Attendance(
            user_id=current_user["user_id"],

            latitude=attendance.latitude,
            longitude=attendance.longitude,

            status=status,

            check_in=check_in_time,

            date=str(today),
            
            punctuality=punctuality
        )

        db.add(new_record)
        try:
            db.commit()
            db.refresh(new_record)
        except IntegrityError as ie:
            db.rollback()
            logger.error(f"IntegrityError on insert: {ie}", exc_info=True)
            raise HTTPException(status_code=400, detail="Invalid attendance data or user does not exist")

        is_outlier_flag = is_outlier(current_user["user_id"], str(today), db)

        return {
            "message":
            "Check-in successful",

            "work_mode":
            status,
            
            "punctuality": punctuality,
            
            "is_outlier": is_outlier_flag
        }
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Check-in error: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Check-in failed: {str(e)}"
        )


@router.post("/track")
def track_location(
    attendance: AttendanceCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Automatic tracking endpoint that handles auto check-in/check-out based on location
    """
    try:
        if not current_user or "user_id" not in current_user:
            raise HTTPException(
                status_code=401,
                detail="User not authenticated"
            )

        # Ensure user exists in DB
        user = db.query(User).filter(User.id == current_user["user_id"]).first()
        if not user:
            raise HTTPException(
                status_code=401,
                detail="Authenticated user not found in database. Please login again."
            )

        today = datetime.now().date()
        today_str = str(today)

        # Get current work mode based on location
        current_work_mode = get_work_mode(
            attendance.latitude,
            attendance.longitude
        )

        # Get existing record for today - ONE record per user per day
        existing = db.query(
            Attendance
        ).filter(
            Attendance.user_id == current_user["user_id"],
            Attendance.date == today_str
        ).first()

        # CASE 1: User is inside office radius (WFO)
        if current_work_mode == "WFO":
            # If no record exists, create auto check-in
            if not existing:
                check_in_time = datetime.now()
                punctuality = get_punctuality_status(check_in_time)
                
                new_record = Attendance(
                    user_id=current_user["user_id"],
                    latitude=attendance.latitude,
                    longitude=attendance.longitude,
                    status="WFO",
                    check_in=check_in_time,
                    date=today_str,
                    punctuality=punctuality
                )
                db.add(new_record)
                try:
                    db.commit()
                    db.refresh(new_record)
                except IntegrityError as ie:
                    db.rollback()
                    logger.error(f"IntegrityError on insert: {ie}", exc_info=True)
                    # If unique constraint failed, re-fetch the record
                    existing = db.query(
                        Attendance
                    ).filter(
                        Attendance.user_id == current_user["user_id"],
                        Attendance.date == today_str
                    ).first()
                    if existing and existing.check_in and not existing.check_out:
                        duration = (datetime.now() - existing.check_in).total_seconds()
                        formatted_duration = format_duration(duration)
                        is_outlier_flag = is_outlier(current_user["user_id"], today_str, db)
                        return {
                            "status": "checked_in",
                            "work_mode": "WFO",
                            "check_in": existing.check_in.isoformat(),
                            "check_out": None,
                            "working_hours": formatted_duration,
                            "punctuality": existing.punctuality,
                            "is_outlier": is_outlier_flag
                        }
                    raise HTTPException(status_code=400, detail="Failed to create attendance record")

                is_outlier_flag = is_outlier(current_user["user_id"], today_str, db)
                
                # Calculate duration from check-in to now
                duration = (datetime.now() - new_record.check_in).total_seconds()
                formatted_duration = format_duration(duration)

                return {
                    "status": "checked_in",
                    "work_mode": "WFO",
                    "check_in": new_record.check_in.isoformat(),
                    "check_out": None,
                    "working_hours": formatted_duration,
                    "punctuality": punctuality,
                    "is_outlier": is_outlier_flag
                }
            
            # If record exists - just update location and status (don't create new record)
            if existing:
                existing.status = "WFO"
                existing.latitude = attendance.latitude
                existing.longitude = attendance.longitude
                db.commit()
                
                # If checked in but not checked out, calculate duration
                if existing.check_in and not existing.check_out:
                    duration = (datetime.now() - existing.check_in).total_seconds()
                    formatted_duration = format_duration(duration)
                else:
                    formatted_duration = existing.working_hours
                
                is_outlier_flag = is_outlier(current_user["user_id"], today_str, db)
                
                return {
                    "status": "checked_in" if existing.check_in and not existing.check_out else "checked_out",
                    "work_mode": "WFO",
                    "check_in": existing.check_in.isoformat() if existing.check_in else None,
                    "check_out": existing.check_out.isoformat() if existing.check_out else None,
                    "working_hours": formatted_duration,
                    "punctuality": existing.punctuality,
                    "is_outlier": is_outlier_flag
                }

        # CASE 2: User is outside office radius (WFH)
        else:
            # If no record exists, create with status WFH and check_in/check_out as null
            if not existing:
                new_record = Attendance(
                    user_id=current_user["user_id"],
                    latitude=attendance.latitude,
                    longitude=attendance.longitude,
                    status="WFH",
                    check_in=None,
                    date=today_str
                )
                db.add(new_record)
                try:
                    db.commit()
                    db.refresh(new_record)
                except IntegrityError as ie:
                    db.rollback()
                    logger.error(f"IntegrityError on insert: {ie}", exc_info=True)
                    # If unique constraint failed, re-fetch the record
                    existing = db.query(
                        Attendance
                    ).filter(
                        Attendance.user_id == current_user["user_id"],
                        Attendance.date == today_str
                    ).first()
                    if existing:
                        return {
                            "status": "not_checked_in" if not existing.check_in else "checked_out",
                            "work_mode": "WFH",
                            "check_in": existing.check_in.isoformat() if existing.check_in else None,
                            "check_out": existing.check_out.isoformat() if existing.check_out else None,
                            "working_hours": existing.working_hours,
                            "punctuality": existing.punctuality,
                            "is_outlier": False
                        }
                    raise HTTPException(status_code=400, detail="Failed to create attendance record")

                return {
                    "status": "not_checked_in",
                    "work_mode": "WFH",
                    "check_in": None,
                    "check_out": None,
                    "working_hours": None,
                    "punctuality": None,
                    "is_outlier": False
                }
            
            # If record exists
            if existing:
                # If user was checked in (WFO) and now moved outside (WFH) - auto check-out
                if existing.check_in and not existing.check_out:
                    existing.check_out = datetime.now()
                    existing.status = "WFH"
                    
                    duration = (existing.check_out - existing.check_in).total_seconds()
                    formatted_duration = format_duration(duration)
                    existing.working_hours = formatted_duration
                    
                    db.commit()
                else:
                    # Just update location
                    existing.latitude = attendance.latitude
                    existing.longitude = attendance.longitude
                    existing.status = "WFH"
                    db.commit()
                
                is_outlier_flag = is_outlier(current_user["user_id"], today_str, db)
                
                return {
                    "status": "checked_out" if existing.check_out else "not_checked_in",
                    "work_mode": "WFH",
                    "check_in": existing.check_in.isoformat() if existing.check_in else None,
                    "check_out": existing.check_out.isoformat() if existing.check_out else None,
                    "working_hours": existing.working_hours,
                    "punctuality": existing.punctuality,
                    "is_outlier": is_outlier_flag
                }

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Location tracking error: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Location tracking failed: {str(e)}"
        )


@router.post("/checkout")
def checkout(
    current_user: dict = Depends(
        get_current_user
    ),
    db: Session = Depends(get_db)
):
    try:
        if not current_user or "user_id" not in current_user:
            raise HTTPException(
                status_code=401,
                detail="User not authenticated"
            )

        # Ensure user exists in DB before checkout
        user = db.query(User).filter(User.id == current_user["user_id"]).first()
        if not user:
            raise HTTPException(
                status_code=401,
                detail="Authenticated user not found in database. Please login again."
            )

        today = str(
            datetime.now().date()
        )

        attendance = db.query(
            Attendance
        ).filter(
            Attendance.user_id ==
            current_user["user_id"],

            Attendance.date == today
        ).first()

        if not attendance:
            raise HTTPException(
                status_code=400,
                detail="No check-in found for today"
            )

        if attendance.check_out:
            raise HTTPException(
                status_code=400,
                detail="Already checked out"
            )

        attendance.check_out = datetime.now()

        duration = (
            attendance.check_out
            -
            attendance.check_in
        )

        duration_seconds = duration.total_seconds()
        formatted_duration = format_duration(duration_seconds)

        attendance.working_hours = formatted_duration

        db.commit()

        return {
            "message":
            "Check-out successful",

            "working_hours":
            formatted_duration
        }
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Check-out error: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Check-out failed: {str(e)}"
        )


@router.get("/test")
def test_auth(current_user: dict = Depends(get_current_user)):
    """Debug endpoint to test authentication"""
    return {
        "message": "Authentication working!",
        "user": current_user
    }


@router.get("/history")
def attendance_history(
    current_user: dict =
    Depends(get_current_user),

    db: Session =
    Depends(get_db)
):
    try:
        records = db.query(
            Attendance
        ).filter(
            Attendance.user_id ==
            current_user["user_id"]
        ).all()

        result = []
        for r in records:
            result.append({
                "id": r.id,
                "user_id": r.user_id,
                "latitude": r.latitude,
                "longitude": r.longitude,
                "status": r.status,
                "check_in": r.check_in.isoformat() if r.check_in else None,
                "check_out": r.check_out.isoformat() if r.check_out else None,
                "working_hours": r.working_hours,
                "date": r.date,
                "punctuality": r.punctuality
            })

        return result
    finally:
        db.commit()  # Ensure transaction is committed (explicit even for reads)