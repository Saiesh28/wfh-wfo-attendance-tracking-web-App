from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.attendance import Attendance
from app.dependencies import manager_only
from app.models.user import User
import pandas as pd
from fastapi.responses import FileResponse
from datetime import datetime, timedelta



router = APIRouter(
    prefix="/manager",
    tags=["Manager"]
)


def has_consecutive_wfh(attendance_records, days=3):
    """
    Check if an employee has 3+ consecutive WFH days
    Returns: (has_outlier: bool, consecutive_count: int, last_wfh_date: str)
    """
    if not attendance_records:
        return False, 0, None
    
    # Sort by date descending
    sorted_records = sorted(
        attendance_records,
        key=lambda x: x.date,
        reverse=True
    )
    
    consecutive_wfh_count = 0
    
    for record in sorted_records:
        if record.status == "WFH":
            consecutive_wfh_count += 1
            if consecutive_wfh_count >= days:
                return True, consecutive_wfh_count, record.date
        else:
            break  # Stop counting when we hit a non-WFH day
    
    return False, consecutive_wfh_count, None


@router.get("/employees")
def get_all_employees(
    current_user: dict =
    Depends(manager_only),

    db: Session =
    Depends(get_db)
):
    """Get all employees with their latest attendance info and outlier detection"""
    try:
        # If current user is a manager, restrict to their team members only
        if current_user.get("role") == "manager":
            mgr = db.query(User).filter(User.id == current_user["user_id"]).first()
            users = db.query(User).filter(User.team == mgr.team).all() if mgr else []
        else:
            users = db.query(User).all()
        
        result = []
        for user in users:
            # Get all attendance records for this user
            attendance_records = db.query(
                Attendance
            ).filter(
                Attendance.user_id == user.id
            ).order_by(
                Attendance.date.desc()
            ).all()
            
            # Get latest attendance
            latest_attendance = attendance_records[0] if attendance_records else None
            
            # Check for outliers (3+ consecutive WFH)
            is_outlier, consecutive_wfh, last_wfh_date = has_consecutive_wfh(attendance_records, days=3)
            
            result.append({
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role,
                "status": latest_attendance.status if latest_attendance else "N/A",
                "checkIn": latest_attendance.check_in.strftime("%H:%M") if latest_attendance and latest_attendance.check_in else "N/A",
                "location": f"({latest_attendance.latitude}, {latest_attendance.longitude})" if latest_attendance else "N/A",
                "is_outlier": is_outlier,
                "consecutive_wfh_days": consecutive_wfh,
                "last_wfh_date": last_wfh_date,
                "latest_punctuality": latest_attendance.punctuality if latest_attendance else None,
                "team": user.team
            })
        
        return result
    finally:
        db.commit()  # Ensure transaction is committed


@router.get("/outliers")
def get_outlier_employees(
    current_user: dict =
    Depends(manager_only),

    db: Session =
    Depends(get_db)
):
    """Get only employees with 3+ consecutive WFH days (outliers)"""
    try:
        # Restrict to manager's team if requester is a manager
        if current_user.get("role") == "manager":
            mgr = db.query(User).filter(User.id == current_user["user_id"]).first()
            users = db.query(User).filter(User.team == mgr.team).all() if mgr else []
        else:
            users = db.query(User).all()
        
        outliers = []
        for user in users:
            # Get all attendance records for this user
            attendance_records = db.query(
                Attendance
            ).filter(
                Attendance.user_id == user.id
            ).order_by(
                Attendance.date.desc()
            ).all()
            
            # Check for outliers
            is_outlier, consecutive_wfh, last_wfh_date = has_consecutive_wfh(attendance_records, days=3)
            
            if is_outlier:
                latest_attendance = attendance_records[0] if attendance_records else None
                outliers.append({
                    "id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                    "consecutive_wfh_days": consecutive_wfh,
                    "last_wfh_date": last_wfh_date,
                    "latest_status": latest_attendance.status if latest_attendance else "N/A",
                    "flag_reason": f"🚩 Flagged: {consecutive_wfh} consecutive WFH days"
                })
        
        return outliers
    finally:
        db.commit()  # Ensure transaction is committed


@router.get("/late-arrivals")
def get_late_arrivals(
    current_user: dict =
    Depends(manager_only),

    db: Session =
    Depends(get_db)
):
    """Get employees with 3+ late arrivals in the current week (Mon-Fri)"""
    try:
        # Restrict to manager's team if requester is a manager
        if current_user.get("role") == "manager":
            mgr = db.query(User).filter(User.id == current_user["user_id"]).first()
            users = db.query(User).filter(User.team == mgr.team).all() if mgr else []
        else:
            users = db.query(User).all()
        
        # Get current week (Monday to Friday)
        today = datetime.now().date()
        monday = today - timedelta(days=today.weekday())
        friday = monday + timedelta(days=4)
        
        late_arrivals = []
        for user in users:
            # Get attendance records for this week
            week_records = db.query(
                Attendance
            ).filter(
                Attendance.user_id == user.id,
                Attendance.date >= str(monday),
                Attendance.date <= str(friday)
            ).all()
            
            # Count late arrivals
            late_count = sum(1 for r in week_records if r.punctuality == "late")
            
            # Flag if 3 or more late arrivals
            if late_count >= 3:
                latest_attendance = db.query(
                    Attendance
                ).filter(
                    Attendance.user_id == user.id
                ).order_by(
                    Attendance.date.desc()
                ).first()
                
                late_arrivals.append({
                    "id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                    "late_count_this_week": late_count,
                    "latest_status": latest_attendance.status if latest_attendance else "N/A",
                    "latest_punctuality": latest_attendance.punctuality if latest_attendance else None,
                    "flag_reason": f"🚩 Flagged: {late_count} late arrivals this week"
                })
        
        return late_arrivals
    finally:
        db.commit()  # Ensure transaction is committed


@router.get("/employee/{user_id}/attendance")
def get_employee_attendance(
    user_id: int,
    current_user: dict = Depends(manager_only),
    db: Session = Depends(get_db)
):
    """Get attendance records and summary for a specific employee (team-restricted for managers)"""
    try:
        target = db.query(User).filter(User.id == user_id).first()
        if not target:
            return {"error": "User not found"}

        # If requester is manager, ensure they belong to same team
        if current_user.get("role") == "manager":
            mgr = db.query(User).filter(User.id == current_user["user_id"]).first()
            if not mgr or mgr.team != target.team:
                raise HTTPException(status_code=403, detail="Access denied")

        records = db.query(Attendance).filter(Attendance.user_id == user_id).order_by(Attendance.date.desc()).all()

        # Build summary
        total_days = len(records)
        wfo = sum(1 for r in records if r.status == "WFO")
        wfh = sum(1 for r in records if r.status == "WFH")

        # last 7 days trend
        last_7 = []
        from datetime import datetime, timedelta
        today = datetime.now().date()
        for i in range(6, -1, -1):
            d = (today - timedelta(days=i)).isoformat()
            rec = [r for r in records if r.date == d]
            last_7.append({"date": d, "WFO": sum(1 for r in rec if r.status == "WFO"), "WFH": sum(1 for r in rec if r.status == "WFH")})

        result_records = []
        for r in records:
            result_records.append({
                "id": r.id,
                "date": r.date,
                "status": r.status,
                "check_in": r.check_in.isoformat() if r.check_in else None,
                "check_out": r.check_out.isoformat() if r.check_out else None,
                "working_hours": r.working_hours
            })

        return {
            "user": {"id": target.id, "name": target.name, "team": target.team},
            "summary": {"total_days": total_days, "WFO": wfo, "WFH": wfh, "last_7": last_7},
            "records": result_records
        }
    finally:
        db.commit()  # Ensure transaction is committed


@router.get("/team-attendance-summary")
def get_team_attendance_summary(
    current_user: dict = Depends(manager_only),
    db: Session = Depends(get_db)
):
    """Get attendance summary (WFO/WFH days count) for all team employees (deduplicated by date)"""
    try:
        # If current user is a manager, get only their team members
        if current_user.get("role") == "manager":
            mgr = db.query(User).filter(User.id == current_user["user_id"]).first()
            users = db.query(User).filter(User.team == mgr.team).all() if mgr else []
        else:
            users = db.query(User).all()
        
        result = []
        for user in users:
            # Get all attendance records for this user
            records = db.query(Attendance).filter(Attendance.user_id == user.id).all()
            
            # Deduplicate by date: keep only one record per date
            by_date = {}
            for r in records:
                if r.date not in by_date:
                    by_date[r.date] = r
                else:
                    # Prefer records with more complete info
                    existing = by_date[r.date]
                    if r.check_out and not existing.check_out:
                        by_date[r.date] = r
                    elif r.working_hours and not existing.working_hours:
                        by_date[r.date] = r
            
            deduped_records = list(by_date.values())
            
            # Count WFO and WFH days
            wfo_days = sum(1 for r in deduped_records if r.status == "WFO")
            wfh_days = sum(1 for r in deduped_records if r.status == "WFH")
            
            result.append({
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "team": user.team,
                "wfo_days": wfo_days,
                "wfh_days": wfh_days,
                "total_days": len(deduped_records)
            })
        
        return result
    finally:
        db.commit()  # Ensure transaction is committed


@router.get("/attendance")
def view_all_attendance(
    current_user: dict =
    Depends(manager_only),

    db: Session =
    Depends(get_db)
):
    try:
        records = db.query(
            Attendance
        ).all()

        return records
    finally:
        db.commit()  # Ensure transaction is committed


@router.get("/search")

def search_employee(
    name: str,

    current_user: dict =
    Depends(manager_only),

    db: Session =
    Depends(get_db)
):
    try:
        users = db.query(
            User
        ).filter(
            User.name.like(
                f"%{name}%"
            )
        ).all()

        return users
    finally:
        db.commit()  # Ensure transaction is committed


@router.get("/date")

def filter_date(
    date: str,

    current_user: dict =
    Depends(manager_only),

    db: Session =
    Depends(get_db)
):
    try:
        records = db.query(
            Attendance
        ).filter(
            Attendance.date == date
        ).all()

        return records
    finally:
        db.commit()  # Ensure transaction is committed


@router.get("/export")

def export_csv(
    current_user: dict =
    Depends(manager_only),

    db: Session =
    Depends(get_db)
):
    # Restrict to manager's team members when requester is a manager
    if current_user.get("role") == "manager":
        mgr = db.query(User).filter(User.id == current_user["user_id"]).first()
        user_q = db.query(User).filter(User.team == mgr.team) if mgr else db.query(User).filter(False)
    else:
        user_q = db.query(User)

    user_ids = [u.id for u in user_q.all()]

    # Only include attendance records with complete info (check_in, check_out, working_hours)
    records = db.query(Attendance).filter(
        Attendance.user_id.in_(user_ids),
        Attendance.check_in != None,
        Attendance.check_out != None,
        Attendance.working_hours != None
    ).all()

    data = []
    for r in records:
        user = db.query(User).filter(User.id == r.user_id).first()
        data.append({
            "user_id": r.user_id,
            "name": user.name if user else None,
            "email": user.email if user else None,
            "team": user.team if user else None,
            "date": r.date,
            "status": r.status,
            "check_in": r.check_in.isoformat() if r.check_in else None,
            "check_out": r.check_out.isoformat() if r.check_out else None,
            "working_hours": r.working_hours
        })

    df = pd.DataFrame(data)

    file = "attendance.csv"
    df.to_csv(file, index=False)

    return FileResponse(
        file,
        media_type="text/csv",
        filename="attendance.csv"
    )