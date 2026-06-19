from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database import Base
from datetime import datetime


class Attendance(Base):

    __tablename__ = "attendance"
    
    __table_args__ = (
        UniqueConstraint('user_id', 'date', name='unique_user_date'),
    )

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationship to user
    user = relationship("User", back_populates="attendance_records")

    latitude = Column(Float)
    longitude = Column(Float)

    status = Column(String(20))

    check_in = Column(DateTime)

    check_out = Column(DateTime, nullable=True)

    working_hours = Column(String(20), nullable=True)

    date = Column(String(20))

    punctuality = Column(String(20), nullable=True)  # on-time, late, absent