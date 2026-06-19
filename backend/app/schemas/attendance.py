from pydantic import BaseModel


class AttendanceCreate(BaseModel):
    latitude: float
    longitude: float