from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    email = Column(
        String(100),
        unique=True,
        nullable=False
    )

    password = Column(String(255), nullable=False)

    role = Column(String(50), nullable=False)

    # Relationship to attendance records
    attendance_records = relationship("Attendance", back_populates="user")

    # Team the user belongs to (e.g., devops, ml, software)
    team = Column(String(50), nullable=True)