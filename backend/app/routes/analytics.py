from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.attendance import Attendance
from app.dependencies import manager_only, leadership_only

router = APIRouter(
    prefix="/analytics",
    tags=["Analytics"]
)

@router.get("/stats")
def get_stats(
    current_user: dict = Depends(manager_only),
    db: Session = Depends(get_db)
):
    from app.models.user import User

    try:
        # If current user is a manager, filter by their team
        if current_user.get("role") == "manager":
            mgr = db.query(User).filter(User.id == current_user["user_id"]).first()
            team = mgr.team if mgr else None
            # Get team members
            team_users = db.query(User.id).filter(User.team == team).all() if team else []
            user_ids = [u[0] for u in team_users]
            
            # Query only team members' attendance
            if user_ids:
                # Get unique dates per user (deduplicate by date)
                all_records = db.query(Attendance).filter(Attendance.user_id.in_(user_ids)).all()
                # Deduplicate by date and user
                by_date_user = {}
                for r in all_records:
                    key = (r.user_id, r.date)
                    if key not in by_date_user:
                        by_date_user[key] = r
                
                deduped = list(by_date_user.values())
                total = len(deduped)
                wfo = sum(1 for r in deduped if r.status == "WFO")
                wfh = sum(1 for r in deduped if r.status == "WFH")
            else:
                total = wfo = wfh = 0
        else:
            # For non-managers, get all unique date records
            all_records = db.query(Attendance).all()
            # Deduplicate by date and user
            by_date_user = {}
            for r in all_records:
                key = (r.user_id, r.date)
                if key not in by_date_user:
                    by_date_user[key] = r
            
            deduped = list(by_date_user.values())
            total = len(deduped)
            wfo = sum(1 for r in deduped if r.status == "WFO")
            wfh = sum(1 for r in deduped if r.status == "WFH")

        return {
            "total": total,
            "wfo": wfo,
            "wfh": wfh
        }
    finally:
        db.commit()  # Ensure transaction is committed

from datetime import datetime

@router.get("/present")
def present_today(
    current_user: dict =
    Depends(manager_only),

    db: Session =
    Depends(get_db)
):
    try:
        today = str(
            datetime.now().date()
        )

        count = db.query(
            Attendance
        ).filter(
            Attendance.date == today
        ).count()

        return {
            "present": count
        }
    finally:
        db.commit()  # Ensure transaction is committed


# Leadership Dashboard Endpoints
@router.get("/leadership/team-comparison")
def team_comparison(
    current_user: dict = Depends(leadership_only),
    db: Session = Depends(get_db)
):
    """Get comparison stats for all teams"""
    from app.models.user import User
    
    try:
        # Get all unique teams
        teams = db.query(User.team).filter(User.team.isnot(None)).distinct().all()
        team_stats = []
        
        for (team,) in teams:
            if team:
                # Get all team members
                team_users = db.query(User.id).filter(User.team == team).all()
                user_ids = [u[0] for u in team_users]
                
                if user_ids:
                    # Get attendance records for this team
                    all_records = db.query(Attendance).filter(Attendance.user_id.in_(user_ids)).all()
                    
                    # Deduplicate by date and user
                    by_date_user = {}
                    for r in all_records:
                        key = (r.user_id, r.date)
                        if key not in by_date_user:
                            by_date_user[key] = r
                    
                    deduped = list(by_date_user.values())
                    total = len(deduped)
                    wfo = sum(1 for r in deduped if r.status == "WFO")
                    wfh = sum(1 for r in deduped if r.status == "WFH")
                    
                    team_stats.append({
                        "team": team,
                        "total": total,
                        "wfo": wfo,
                        "wfh": wfh,
                        "members": len(user_ids),
                        "wfo_percentage": round((wfo / total * 100) if total > 0 else 0, 2)
                    })
        
        return sorted(team_stats, key=lambda x: x["team"])
    finally:
        db.commit()


@router.get("/leadership/team-attendance-rate")
def team_attendance_rate(
    current_user: dict = Depends(leadership_only),
    db: Session = Depends(get_db)
):
    """Get attendance rate per team"""
    from app.models.user import User
    
    try:
        teams = db.query(User.team).filter(User.team.isnot(None)).distinct().all()
        attendance_rates = []
        
        for (team,) in teams:
            if team:
                team_users = db.query(User).filter(User.team == team).all()
                
                if team_users:
                    total_members = len(team_users)
                    present_count = 0
                    
                    for user in team_users:
                        has_record = db.query(Attendance).filter(Attendance.user_id == user.id).first()
                        if has_record:
                            present_count += 1
                    
                    attendance_rate = (present_count / total_members * 100) if total_members > 0 else 0
                    
                    attendance_rates.append({
                        "team": team,
                        "attendance_rate": round(attendance_rate, 2),
                        "present": present_count,
                        "total": total_members
                    })
        
        return sorted(attendance_rates, key=lambda x: x["attendance_rate"], reverse=True)
    finally:
        db.commit()


@router.get("/leadership/team-mode-distribution")
def team_mode_distribution(
    current_user: dict = Depends(leadership_only),
    db: Session = Depends(get_db)
):
    """Get WFO vs WFH distribution per team"""
    from app.models.user import User
    
    try:
        teams = db.query(User.team).filter(User.team.isnot(None)).distinct().all()
        distribution = []
        
        for (team,) in teams:
            if team:
                team_users = db.query(User.id).filter(User.team == team).all()
                user_ids = [u[0] for u in team_users]
                
                if user_ids:
                    all_records = db.query(Attendance).filter(Attendance.user_id.in_(user_ids)).all()
                    
                    by_date_user = {}
                    for r in all_records:
                        key = (r.user_id, r.date)
                        if key not in by_date_user:
                            by_date_user[key] = r
                    
                    deduped = list(by_date_user.values())
                    wfo = sum(1 for r in deduped if r.status == "WFO")
                    wfh = sum(1 for r in deduped if r.status == "WFH")
                    
                    distribution.append({
                        "team": team,
                        "WFO": wfo,
                        "WFH": wfh
                    })
        
        return distribution
    finally:
        db.commit()


@router.get("/leadership/team-employee-count")
def team_employee_count(
    current_user: dict = Depends(leadership_only),
    db: Session = Depends(get_db)
):
    """Get employee count per team"""
    from app.models.user import User
    
    try:
        teams = db.query(User.team).filter(User.team.isnot(None)).distinct().all()
        team_counts = []
        
        for (team,) in teams:
            if team:
                count = db.query(func.count(User.id)).filter(User.team == team).scalar()
                team_counts.append({
                    "team": team,
                    "employees": count
                })
        
        return sorted(team_counts, key=lambda x: x["employees"], reverse=True)
    finally:
        db.commit()